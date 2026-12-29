const https = require('https');
// Ultima istruzione letta dal modello, subito dopo i brani: qui "in modo preciso" lo portava a riportare le dosi degli studi (collagene, 25/12/2026)
const SENZA_DOSI = " Se un testo qui sopra riporta la dose di un integratore che non è nel piano dell'utente, non scriverla: di' solo quale effetto è stato trovato.";

// La risposta arriva a pezzi e una lettera accentata occupa due byte: si uniscono i byte e poi si legge il testo (29/12/2026, "pu\uFFFD\uFFFD" al posto di "può")
function testoDaPezzi(pezzi) { return Buffer.concat(pezzi).toString('utf8'); }

// Funzione per fare fetch HTTPS senza dipendenze esterne
function httpsPost(url, data, headers) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const body = JSON.stringify(data);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        ...headers
      }
    };
    const req = https.request(options, (res) => {
      const pezzi = [];
      res.on('data', chunk => pezzi.push(Buffer.from(chunk)));
      res.on('end', () => {
        const data = testoDaPezzi(pezzi);
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function httpsGet(url, headers) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      headers: headers || {}
    };
    const req = https.request(options, (res) => {
      const pezzi = [];
      res.on('data', chunk => pezzi.push(Buffer.from(chunk)));
      res.on('end', () => {
        const data = testoDaPezzi(pezzi);
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

// Crea embedding con OpenAI
async function creaEmbedding(testo) {
  const res = await httpsPost(
    'https://api.openai.com/v1/embeddings',
    { input: testo, model: 'text-embedding-3-small' },
    { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` }
  );
  if (res.body.data && res.body.data[0]) {
    return res.body.data[0].embedding;
  }
  throw new Error('Embedding fallito: ' + JSON.stringify(res.body));
}

// Embedding di più frasi in una sola chiamata (ricerche dei piani, 20/12/2026); l'ordine segue quello delle frasi
async function creaEmbeddings(testi) {
  const res = await httpsPost(
    'https://api.openai.com/v1/embeddings',
    { input: testi, model: 'text-embedding-3-small' },
    { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` }
  );
  if (res.body.data && res.body.data.length === testi.length) {
    return res.body.data.slice().sort((a, b) => a.index - b.index).map(d => d.embedding);
  }
  throw new Error('Embedding fallito: ' + JSON.stringify(res.body).slice(0, 200));
}

// RICERCHE DEI PIANI (20/12/2026): l'app manda 2-4 frasi brevi in inglese, una per tema.
// Misura in Colab: con il prompt intero arrivava solo un manuale; con le frasi brevi arrivano gli studi pertinenti.
const RICERCHE_MAX = 4, RICERCA_MAX_CARATTERI = 300, RICERCA_TOPK = 20, RICERCHE_MAX_BRANI = 6, RICERCHE_PER_FONTE = 2;
function ricercheValide(x) {
  if (!Array.isArray(x)) return null;
  const v = x.filter(r => typeof r === 'string').map(r => r.trim()).filter(r => r.length >= 10 && r.length <= RICERCA_MAX_CARATTERI);
  if (!v.length) return null;
  return [...new Set(v)].slice(0, RICERCHE_MAX);
}
// Unione dei risultati di più ricerche: un brano a turno per ricerca, senza doppioni,
// al massimo 2 brani per fonte sul totale e 6 brani in tutto, soglia come la chat.
function unisciRicerche(liste, ricerche, sogliaMinima = 0.4) {
  const scelti = [], visti = new Set(), perFonte = {};
  const code = liste.map(l => (l || []).filter(m => m && m.score >= sogliaMinima));
  const perRicerca = ricerche.map((r, i) => ({ ricerca: r, fonti: [], max: code[i].length ? Math.round(code[i][0].score * 1000) / 1000 : null }));
  const pos = code.map(() => 0);
  let avanzato = true;
  while (scelti.length < RICERCHE_MAX_BRANI && avanzato) {
    avanzato = false;
    for (let i = 0; i < code.length && scelti.length < RICERCHE_MAX_BRANI; i++) {
      while (pos[i] < code[i].length) {
        const m = code[i][pos[i]++];
        const id = m.id || ((m.metadata?.fonte || '') + '|' + (m.metadata?.testo || '').slice(0, 80));
        const fonte = m.metadata?.fonte || 'knowledge base';
        if (visti.has(id) || (perFonte[fonte] || 0) >= RICERCHE_PER_FONTE) continue;
        visti.add(id); perFonte[fonte] = (perFonte[fonte] || 0) + 1;
        scelti.push(m);
        if (!eFonteInterna(fonte) && perRicerca[i].fonti.indexOf(fonte) < 0) perRicerca[i].fonti.push(fonte);
        avanzato = true;
        break;
      }
    }
  }
  return { matches: scelti, perRicerca };
}

// Cerca in Pinecone
async function cercaPinecone(embedding, topK = 5) {
  const indexHost = process.env.PINECONE_INDEX_HOST; // es. https://coach-app-knowledge-xxxx.svc.xxx.pinecone.io
  const res = await httpsPost(
    `${indexHost}/query`,
    { vector: embedding, topK, includeMetadata: true },
    { 'Api-Key': process.env.PINECONE_API_KEY }
  );
  return res.body.matches || [];
}

// Cerca su Tavily (fallback web): solo siti attendibili, con titolo e indirizzo di ogni risultato
// Lista approvata dall'utente il 19/12/2026: studi e revisioni, enti pubblici, enti dello sport, riviste di riferimento, nutrizione italiana.
const DOMINI_ATTENDIBILI = [
  'pubmed.ncbi.nlm.nih.gov', 'pmc.ncbi.nlm.nih.gov', 'cochranelibrary.com',
  'ods.od.nih.gov', 'nccih.nih.gov', 'efsa.europa.eu', 'salute.gov.it', 'iss.it', 'eur-lex.europa.eu', 'who.int',
  'ausport.gov.au', 'ais.gov.au', 'acsm.org',
  'jissn.biomedcentral.com', 'tandfonline.com', 'bjsm.bmj.com', 'link.springer.com',
  'sinu.it'
];
function corpoTavily(domanda, chiave) {
  return { api_key: chiave, query: domanda, search_depth: 'basic', max_results: 3, include_domains: DOMINI_ATTENDIBILI };
}
// Tiene solo i risultati dei domini ammessi (doppia protezione) e mette titolo e indirizzo davanti al testo
function dominioAmmesso(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return DOMINI_ATTENDIBILI.some(d => host === d || host.endsWith('.' + d));
  } catch (e) { return false; }
}
function formattaRisultatiTavily(results) {
  return (results || [])
    .filter(r => r && r.url && dominioAmmesso(r.url) && r.content)
    .map(r => `[Fonte web: ${r.title || 'senza titolo'} — ${r.url}]\n${r.content}`)
    .join('\n\n---\n\n');
}
function fontiTavily(results) {
  return (results || [])
    .filter(r => r && r.url && dominioAmmesso(r.url) && r.content)
    .map(r => ({ titolo: String(r.title || 'senza titolo').slice(0, 200), sito: new URL(r.url).hostname.replace(/^www\./, ''), url: r.url, voto: votoWeb(r) }));
}
// Pertinenza (24/12/2026): la lista dei siti controlla da dove viene la pagina, non di cosa parla (per "stacco da terra" l'ISS dava una pagina sui fulmini).
// Tavily dà a ogni risultato un voto da 0 a 1: sotto la soglia la pagina non arriva al modello. Soglia iniziale prudente, da tarare con i voti scritti in console.
const SOGLIA_WEB = 0.4;
function votoWeb(r) { const v = r && r.score; return typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : null; }
function filtraPertinenza(results, soglia = SOGLIA_WEB) {
  const tenuti = [], scartati = [];
  (results || []).forEach(r => { const v = r && r.score; (typeof v === 'number' && v < soglia ? scartati : tenuti).push(r); });   // senza voto si tiene: il filtro non deve spegnere la ricerca
  return { tenuti, scartati };
}
async function cercaTavily(domanda) {
  const res = await httpsPost('https://api.tavily.com/search', corpoTavily(domanda, process.env.TAVILY_API_KEY), {});
  const { tenuti, scartati } = filtraPertinenza(res.body && res.body.results);
  return { testo: formattaRisultatiTavily(tenuti), fonti: fontiTavily(tenuti), scartate: fontiTavily(scartati) };
}

function filtraFontiInterne(matches, escludi) {
  return escludi ? (matches || []).filter(m => !eFonteInterna(m && m.metadata && m.metadata.fonte)) : (matches || []);
}

function variabiliRagMancanti(env) {
  return ['PINECONE_API_KEY', 'PINECONE_INDEX_HOST', 'OPENAI_API_KEY'].filter(k => !env[k]);
}

// Documenti interni della Coach App (regole e scelte dell'app): l'utente non deve vederli né sentirli nominare
function eFonteInterna(fonte) { return /regole interne/i.test(String(fonte || '')); }
const FONTE_INTERNA_ETICHETTA = 'sintesi delle fonti scientifiche (non nominarla: cita le fonti indicate tra parentesi nel testo)';

// Costruisce il contesto dalla knowledge base con diversità forzata
function costruisciContesto(matches, sogliaMinima = 0.4, etichette = null) {
  const rilevanti = matches.filter(m => m.score >= sogliaMinima);
  if (rilevanti.length === 0) return null;

  // Diversità: max 2 chunk per fonte
  const perFonte = {};
  const diversi = [];
  for (const m of rilevanti) {
    const fonte = m.metadata?.fonte || 'unknown';
    if (!perFonte[fonte]) perFonte[fonte] = 0;
    if (perFonte[fonte] < 2) {
      diversi.push(m);
      perFonte[fonte]++;
    }
    if (diversi.length >= 5) break; // max 5 chunk totali
  }

  return formattaContesto(diversi, etichette);
}
// ETICHETTE DELLE FONTI (24/12/2026): l'app manda [parte del nome file, citazione]; il brano arriva al modello come "[Fonte: ACSM 2016]".
// Stesso confronto di classificaFonte nell'app: minuscole, spazi normalizzati, vale la prima riga che corrisponde.
const ETICHETTA_GENERICA = 'documento della knowledge';
function etichetteValide(x) {
  if (!Array.isArray(x)) return null;
  const v = x.slice(0, 200).filter(r => Array.isArray(r) && typeof r[0] === 'string' && typeof r[1] === 'string' && r[0].trim() && r[0].length <= 150)
    .map(r => [r[0], r[1].replace(/[\[\]\r\n]/g, ' ').trim().slice(0, 60)]);
  return v.length ? v : null;
}
function normFonte(t) { return String(t || '').toLowerCase().replace(/[\s_]+/g, ' ').trim(); }
function etichettaFonte(file, etichette) {
  const n = normFonte(file);
  const r = etichette.find(e => n.indexOf(normFonte(e[0])) >= 0);
  return (r && r[1]) || ETICHETTA_GENERICA;
}
function formattaContesto(diversi, etichette) {
  if (!diversi || !diversi.length) return null;
  const testo = diversi.map(m => {
    const fonte = eFonteInterna(m.metadata?.fonte) ? FONTE_INTERNA_ETICHETTA
      : etichette ? etichettaFonte(m.metadata?.fonte, etichette) : (m.metadata?.fonte || 'knowledge base');
    const testo = m.metadata?.testo || '';
    return `[Fonte: ${fonte}]\n${testo}`;
  }).join('\n\n---\n\n');
  // Il documento interno dell'app non va mostrato all'utente: resta nel contesto del modello ma non nell'elenco delle fonti
  const fonti = [...new Set(diversi.map(m => m.metadata?.fonte || 'knowledge base').filter(f => !eFonteInterna(f)))];
  // Brani per il controllo delle citazioni nell'app (decisione B): mai le regole interne, che non devono uscire dal server
  const brani = diversi.filter(m => !eFonteInterna(m.metadata?.fonte)).map(m => ({ fonte: m.metadata?.fonte || 'knowledge base',
    etichetta: etichette ? etichettaFonte(m.metadata?.fonte, etichette) : (m.metadata?.fonte || 'knowledge base'), testo: m.metadata?.testo || '' }));
  return { testo, fonti, brani };
}

exports.handler = async (event) => {
  // Gestione CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: ''
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json'
  };

  try {
    const body = JSON.parse(event.body);
    const messages = body.messages || [];
    const useRAG = body.useRAG !== false; // default true

    let contextoPrepend = '';
    // Fonti realmente passate al modello: l'app le mostra in fondo alla risposta della chat
    const fontiCoach = { knowledge: [], web: [] };

    // RAG — solo se richiesto e se Pinecone è configurato
    // Se manca una variabile la ricerca non parte: lo scriviamo nel log e nella risposta, perché non resti un problema invisibile
    const mancanti = variabiliRagMancanti(process.env);
    if (useRAG && mancanti.length) {
      console.error('RAG disattivato, variabili mancanti: ' + mancanti.join(', '));
      fontiCoach.errore = 'variabili mancanti: ' + mancanti.join(', ');
    }
    if (useRAG && process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX_HOST && process.env.OPENAI_API_KEY) {
      try {
        const ricerche = ricercheValide(body.ricercheRAG);
        if (ricerche) {
          // Piani e assessment: più ricerche brevi in parallelo, nessuna ricerca web (solo knowledge)
          const embeddings = await creaEmbeddings(ricerche);
          const liste = await Promise.all(embeddings.map(e => cercaPinecone(e, RICERCA_TOPK)
            .then(t => filtraFontiInterne(t, body.escludiFontiInterne === true))));
          const unione = unisciRicerche(liste, ricerche, 0.4);
          const contesto = formattaContesto(unione.matches, etichetteValide(body.etichetteFonti));
          fontiCoach.ricerche = unione.perRicerca;
          if (contesto) {
            contextoPrepend = `KNOWLEDGE BASE RILEVANTE:\n${contesto.testo}\n\nUSA queste informazioni per rispondere in modo preciso e scientifico.\n\n`;
            fontiCoach.knowledge = contesto.fonti;
            if (etichetteValide(body.etichetteFonti)) fontiCoach.brani = contesto.brani;
          }
        } else {
        // Estrai l'ultima domanda dell'utente
        const ultimoMessaggio = messages.filter(m => m.role === 'user').pop();
        const domanda = typeof ultimoMessaggio?.content === 'string'
          ? ultimoMessaggio.content
          : ultimoMessaggio?.content?.find(c => c.type === 'text')?.text || '';

        if (domanda && domanda.length > 10) {
          // Chat in due lingue (24/12/2026): domanda dell'utente e sua traduzione in inglese, un brano a turno per ricerca. Senza traduzione si cerca come prima.
          const inglese = (ricercheValide([body.ricercaChat]) || [])[0];
          let contesto;
          if (inglese) {
            const embeddings = await creaEmbeddings([domanda, inglese]);
            const liste = await Promise.all(embeddings.map(e => cercaPinecone(e, 10).then(t => filtraFontiInterne(t, body.escludiFontiInterne === true))));
            const unione = unisciRicerche(liste, [domanda.slice(0, 120), inglese], 0.4);
            fontiCoach.ricerche = unione.perRicerca;
            contesto = formattaContesto(unione.matches, etichetteValide(body.etichetteFonti));
          } else {
            // Crea embedding della domanda
            const embedding = await creaEmbedding(domanda);
            // Cerca in Pinecone con topK alto per poi filtrare per diversità
            const trovati = await cercaPinecone(embedding, 10);
            // Le chiamate di assessment e piani escludono il file delle regole interne (escludiFontiInterne); la chat lo usa
            const matches = filtraFontiInterne(trovati, body.escludiFontiInterne === true);
            contesto = costruisciContesto(matches, 0.4, etichetteValide(body.etichetteFonti));
          }

          // Integratori fuori dal piano (29/12/2026): se nessun brano nomina la sostanza chiesta la knowledge è fuori tema e si passa al web.
          // Prima bastava un voto sopra la soglia: su melatonina e magnesio arrivavano brani che parlavano d'altro e il web non partiva.
          const termini = (Array.isArray(body.terminiChat) ? body.terminiChat : []).filter(x => typeof x === 'string' && /^[a-z0-9-]{3,12}$/.test(x)).slice(0, 6);
          if (contesto && termini.length && !termini.some(x => contesto.testo.toLowerCase().includes(x))) { fontiCoach.fuori_tema = termini; contesto = null; }
          if (contesto) {
            // Knowledge base trovata — usa come contesto
            contextoPrepend = `KNOWLEDGE BASE RILEVANTE:\n${contesto.testo}\n\nUSA queste informazioni per rispondere in modo preciso e scientifico.${SENZA_DOSI}\n\n`;
            fontiCoach.knowledge = contesto.fonti;
            if (etichetteValide(body.etichetteFonti)) fontiCoach.brani = contesto.brani;
          } else if (process.env.TAVILY_API_KEY && body.senzaWeb !== true && (inglese || domanda.length <= 400)) {
            // Sul web va solo la domanda della chat, tradotta o breve (29/12/2026): un prompt lungo contiene i dati fisici e sanitari dell'utente
            // Fallback web search: solo se la knowledge non ha dato nulla in nessuna lingua
            const web = await cercaTavily(inglese || domanda);
            const webRisultati = web.testo;
            fontiCoach.web = web.fonti;
            if (web.scartate.length) fontiCoach.web_scartate = web.scartate;
            if (webRisultati) {
              contextoPrepend = `RISULTATI WEB (solo da siti attendibili):\n${webRisultati}\n\nUSA queste informazioni come riferimento aggiuntivo. Se non rispondono alla domanda ignorale. Se le usi, cita titolo e sito e di' che vengono dal web.${SENZA_DOSI}\n\n`;
            }
          }
        }
        }
      } catch(ragErr) {
        // RAG fallito: la chat continua senza contesto, l'errore resta nel log e nella risposta
        console.error('RAG error:', ragErr.message);
        fontiCoach.errore = String(ragErr.message || ragErr).slice(0, 200);
      }
    }

    // Prepara messaggi per Claude — inietta contesto se disponibile
    let finalMessages = messages;
    if (contextoPrepend) {
      finalMessages = messages.map((m, i) => {
        // Inietta il contesto nell'ultimo messaggio utente
        if (i === messages.length - 1 && m.role === 'user') {
          const contenuto = typeof m.content === 'string'
            ? contextoPrepend + m.content
            : [{ type: 'text', text: contextoPrepend }, ...(Array.isArray(m.content) ? m.content : [m.content])];
          return { ...m, content: contenuto };
        }
        return m;
      });
    }

    // Chiamata a Claude API
    const claudeRes = await httpsPost(
      'https://api.anthropic.com/v1/messages',
      {
        model: body.model || 'claude-sonnet-4-6',
        max_tokens: body.max_tokens || 1000,
        messages: finalMessages
      },
      {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      }
    );

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify(claudeRes.body && typeof claudeRes.body === 'object' ? { ...claudeRes.body, fonti_coach: fontiCoach } : claudeRes.body)
    };

  } catch (error) {
    console.error('Proxy error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message })
    };
  }
};

// Esportati per i test
exports.DOMINI_ATTENDIBILI = DOMINI_ATTENDIBILI;
exports.corpoTavily = corpoTavily;
exports.formattaRisultatiTavily = formattaRisultatiTavily;
exports.fontiTavily = fontiTavily;
exports.costruisciContesto = costruisciContesto;
exports.eFonteInterna = eFonteInterna;
exports.variabiliRagMancanti = variabiliRagMancanti;
exports.filtraFontiInterne = filtraFontiInterne;
exports.ricercheValide = ricercheValide;
exports.unisciRicerche = unisciRicerche;
exports.formattaContesto = formattaContesto;
exports.etichetteValide = etichetteValide;
exports.etichettaFonte = etichettaFonte;
exports.filtraPertinenza = filtraPertinenza;
exports.SOGLIA_WEB = SOGLIA_WEB;
