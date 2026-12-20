const https = require('https');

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
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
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
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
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
    .map(r => ({ titolo: String(r.title || 'senza titolo').slice(0, 200), sito: new URL(r.url).hostname.replace(/^www\./, ''), url: r.url }));
}
async function cercaTavily(domanda) {
  const res = await httpsPost('https://api.tavily.com/search', corpoTavily(domanda, process.env.TAVILY_API_KEY), {});
  const results = res.body && res.body.results;
  return { testo: formattaRisultatiTavily(results), fonti: fontiTavily(results) };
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
function costruisciContesto(matches, sogliaMinima = 0.4) {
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

  const testo = diversi.map(m => {
    const fonte = eFonteInterna(m.metadata?.fonte) ? FONTE_INTERNA_ETICHETTA : (m.metadata?.fonte || 'knowledge base');
    const testo = m.metadata?.testo || '';
    return `[Fonte: ${fonte}]\n${testo}`;
  }).join('\n\n---\n\n');
  // Il documento interno dell'app non va mostrato all'utente: resta nel contesto del modello ma non nell'elenco delle fonti
  const fonti = [...new Set(diversi.map(m => m.metadata?.fonte || 'knowledge base').filter(f => !eFonteInterna(f)))];
  return { testo, fonti };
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
        // Estrai l'ultima domanda dell'utente
        const ultimoMessaggio = messages.filter(m => m.role === 'user').pop();
        const domanda = typeof ultimoMessaggio?.content === 'string'
          ? ultimoMessaggio.content
          : ultimoMessaggio?.content?.find(c => c.type === 'text')?.text || '';

        if (domanda && domanda.length > 10) {
          // Crea embedding della domanda
          const embedding = await creaEmbedding(domanda);

          // Cerca in Pinecone con topK alto per poi filtrare per diversità
          const trovati = await cercaPinecone(embedding, 10);
          // Le chiamate di assessment e piani escludono il file delle regole interne (escludiFontiInterne); la chat lo usa
          const matches = filtraFontiInterne(trovati, body.escludiFontiInterne === true);
          const contesto = costruisciContesto(matches, 0.4);

          if (contesto) {
            // Knowledge base trovata — usa come contesto
            contextoPrepend = `KNOWLEDGE BASE RILEVANTE:\n${contesto.testo}\n\nUSA queste informazioni per rispondere in modo preciso e scientifico.\n\n`;
            fontiCoach.knowledge = contesto.fonti;
          } else if (process.env.TAVILY_API_KEY) {
            // Fallback web search
            const web = await cercaTavily(domanda);
            const webRisultati = web.testo;
            fontiCoach.web = web.fonti;
            if (webRisultati) {
              contextoPrepend = `RISULTATI WEB (solo da siti attendibili):\n${webRisultati}\n\nUSA queste informazioni come riferimento aggiuntivo. Se le usi, cita titolo e sito e di' che vengono dal web, non dalla knowledge dell'app.\n\n`;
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
