// Chat (24/12/2026): etichette delle fonti, controllo delle citazioni prima di mostrarle, due barriere sul web.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const https = require('https');
const { EventEmitter } = require('events');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const proxy = require('../netlify/functions/claude-proxy.js');
const ctx = { console: { info() {}, warn() {} } }; vm.createContext(ctx);
vm.runInContext(html.match(/\/\/ INTEGRATORI-START([\s\S]*?)\/\/ INTEGRATORI-END/)[1] + ';this.X={controllaCitazioniChat,fontiWebUsate,rigaFontiChat,etichetteFonti,unisciFonti,REGOLA_INTEGRATORI_CHAT,REGOLA_CITAZIONI_CHAT,controllaCitazioni};', ctx);
const X = ctx.X, arr = v => JSON.parse(JSON.stringify(v));
const chat = fs.readFileSync(__dirname + '/fixtures/chat_24dic.txt', 'utf8');
const file = fs.readFileSync(__dirname + '/fixtures/file_indice_24dic.txt', 'utf8').split('\n').map(x => x.replace(/\s*\|.*$/, '').trim());
const trova = r => file.filter(f => r.test(f));
const PM = { titolo: 'Collagen supplementation: systematic review', sito: 'pubmed.ncbi.nlm.nih.gov', url: 'https://pubmed.ncbi.nlm.nih.gov/1/' };
const ISS = { titolo: 'Integratori alimentari - ISS', sito: 'epicentro.iss.it', url: 'https://www.epicentro.iss.it/integratori/' };
const risposta = (da, a) => chat.slice(chat.indexOf(da), a ? chat.indexOf(a) : undefined).split("Fonti consultate dall'app")[0];

test('risposte vere di oggi: tolta solo la citazione mai ricevuta (Vingren/Handelsman), il resto è identico', () => {
  const casi = [['Quante serie a settimana', 'Quante proteine devo', /minimalist|hypertrophy|PALESTRA/i], ['Quante proteine devo', 'Ci sono differenze tra', /contest preparation|review update|hypertrophy/i],
    ['L\'allenamento aiuta in perimenopausa', 'Posso fare lo stacco', /cardiorespiratory|women-06|postmenopausal/i], ['Posso fare lo stacco', null, /^$/]];
  casi.forEach(([da, a, r]) => { const t = risposta(da, a); assert.strictEqual(X.controllaCitazioniChat(t, { knowledge: trova(r), web: [] }, ''), t, da); });
  const t = risposta('Ci sono differenze tra', 'L\'allenamento aiuta in perimenopausa');
  const o = X.controllaCitazioniChat(t, { knowledge: trova(/sex differences|joeweider|hypertrophy/i), web: [] }, '');
  assert.ok(!/Vingren|Handelsman/.test(o));
  assert.strictEqual(o, t.replace(/ \(Vingren et al\., 2010, citato in Handelsman 2017\)/, ''));
});

test('citazioni: ricevute, inventate, fonti della regola integratori, riprese da un messaggio precedente', () => {
  const C = (t, k, w, d) => X.controllaCitazioniChat(t, { knowledge: k || [], web: w || [] }, d);
  assert.strictEqual(C('Bene (Refalo 2025). Male (Morton 2018).', trova(/sex differences/i)), 'Bene (Refalo 2025). Male.');
  (X.REGOLA_INTEGRATORI_CHAT.match(/\([^()]*(?:(?:19|20)\d\d|NIH|AIS)[^()]*\)/g)).forEach(z => assert.strictEqual(C('Frase ' + z + '.'), 'Frase ' + z + '.', z));
  assert.ok(!/IOC 2018/.test(X.REGOLA_INTEGRATORI_CHAT));
  assert.strictEqual(X.controllaCitazioni('A (Trexler 2015).', { knowledge: [], web: [] }, 'piano'), 'A.', 'nei piani non è una fonte fissa');
  const conv = X.unisciFonti(X.unisciFonti(null, { knowledge: trova(/sex differences/i), web: [] }), { knowledge: trova(/review update/i), web: [] });
  assert.strictEqual(X.controllaCitazioniChat('Come dicevo (Refalo 2025).', conv, ''), 'Come dicevo (Refalo 2025).');
});

test('web: conta il sito ricevuto; senza sito o con un sito mai ricevuto si toglie la citazione, mai la frase', () => {
  const C = (t, d) => X.controllaCitazioniChat(t, { knowledge: [], web: [PM, ISS] }, d || '');
  ['Prove limitate (Collagen supplementation: systematic review, pubmed.ncbi.nlm.nih.gov).', 'Riduce il dolore (Khatri et al., 2021, pubmed.ncbi.nlm.nih.gov).', 'Linee guida (Integratori alimentari 2022, www.epicentro.iss.it).',
    'Dal web: [Integratori](https://www.epicentro.iss.it/integratori/).', 'Allenati 3 volte (lunedì, mercoledì e venerdì).', 'Carico (circa 2000 kcal) e 3x10 (RIR 2-3).'].forEach(t => assert.strictEqual(C(t), t));
  assert.strictEqual(C('Riduce il dolore (Khatri 2021).'), 'Riduce il dolore.');
  assert.strictEqual(C('Funziona (mayoclinic.org).'), 'Funziona.');
  assert.strictEqual(C('Vedi [questa pagina](https://esempio.com/x).'), 'Vedi questa pagina.');
  assert.strictEqual(C('Il sito che hai scritto (negozio.it) vende.', 'cosa pensi di negozio.it?'), 'Il sito che hai scritto (negozio.it) vende.');
});

test('barriera 2: in fondo solo le pagine web usate; per lo stacco di oggi nessuna', () => {
  const oggi = [{ titolo: 'Fulmini', sito: 'epicentro.iss.it', url: 'a' }, { titolo: 'https://www.iss.it/documents/x.pdf', sito: 'iss.it', url: 'b' }, { titolo: 'Contested Terrain: Reinterpreting Cultural and Social Perspectives in Naples', sito: 'link.springer.com', url: 'c' }];
  const U = (t, w) => arr(X.fontiWebUsate(t, w)).map(x => x.titolo);
  assert.deepStrictEqual(U(risposta('Posso fare lo stacco'), oggi), []);
  assert.strictEqual(X.rigaFontiChat({ knowledge: [], web: X.fontiWebUsate(risposta('Posso fare lo stacco'), oggi) }), '');
  assert.deepStrictEqual(U('Prove limitate (Collagen supplementation: systematic review, pubmed.ncbi.nlm.nih.gov).', [PM, ISS]), [PM.titolo]);
  assert.deepStrictEqual(U('Prove limitate (pubmed.ncbi.nlm.nih.gov).', [PM, ISS]), [PM.titolo]);
  assert.deepStrictEqual(U('Dal web risulta che serve cautela.', [PM, ISS]).length, 2, 'dice "web" senza dire quale: si mostrano tutte');
  assert.deepStrictEqual(U('x', undefined), []);
});

test('barriera 1: sotto la soglia la pagina non arriva al modello; senza voto si tiene', () => {
  const r = proxy.filtraPertinenza([{ url: 'a', score: 0.92 }, { url: 'b', score: 0.12 }, { url: 'c' }, { url: 'd', score: proxy.SOGLIA_WEB }]);
  assert.deepStrictEqual(r.tenuti.map(x => x.url), ['a', 'c', 'd']); assert.deepStrictEqual(r.scartati.map(x => x.url), ['b']);
  assert.deepStrictEqual(proxy.filtraPertinenza(undefined), { tenuti: [], scartati: [] });
});

test('percorso completo nel proxy: etichette in chat, voti in fonti_coach, pagine scartate mai nel prompt', async () => {
  const vecchia = https.request, env = Object.assign({}, process.env);
  Object.assign(process.env, { OPENAI_API_KEY: 'x', PINECONE_API_KEY: 'x', PINECONE_INDEX_HOST: 'https://p.test', ANTHROPIC_API_KEY: 'x', TAVILY_API_KEY: 'x' });
  let matches = [], web = [], inviato;
  https.request = (o, cb) => {
    const r = new EventEmitter(); let b = ''; r.write = x => { b += x; }; r.setTimeout = () => r;
    r.end = () => { const h = o.hostname || o.host; let out;
      if (/openai/.test(h)) out = { data: [{ embedding: [0] }] }; else if (/tavily/.test(h)) out = { results: web };
      else if (/anthropic/.test(h)) { inviato = JSON.parse(b); out = { content: [{ type: 'text', text: 'ok' }] }; } else out = { matches };
      const res = new EventEmitter(); res.statusCode = 200; res.setEncoding = () => {}; cb(res); process.nextTick(() => { res.emit('data', JSON.stringify(out)); res.emit('end'); }); };
    return r;
  };
  try {
    const vai = async () => { const r = await proxy.handler({ httpMethod: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Posso fare lo stacco da terra?' }], etichetteFonti: X.etichetteFonti() }) }); return { f: JSON.parse(r.body).fonti_coach, u: inviato.messages[0].content }; };
    matches = [{ score: 0.6, metadata: { fonte: trova(/sex differences/i)[0], testo: 't' } }];
    let r = await vai(); assert.match(r.u, /\[Fonte: Refalo 2025\]/); assert.strictEqual(inviato.etichetteFonti, undefined);
    matches = []; web = [{ title: 'Fulmini', url: 'https://www.epicentro.iss.it/fulmini/', content: 'terra', score: 0.11 }, { title: 'Deadlift review', url: 'https://pmc.ncbi.nlm.nih.gov/1', content: 'c', score: 0.83 }];
    r = await vai(); assert.ok(/Deadlift review/.test(r.u) && !/Fulmini/.test(r.u));
    assert.strictEqual(r.f.web[0].voto, 0.83); assert.strictEqual(r.f.web_scartate[0].titolo, 'Fulmini'); assert.strictEqual(r.f.web_scartate[0].voto, 0.11);
    web = web.slice(0, 1); r = await vai(); assert.ok(!/RISULTATI WEB/.test(r.u), 'tutte scartate: il modello non riceve nulla dal web'); assert.deepStrictEqual(r.f.web, []);
  } finally { https.request = vecchia; Object.keys(process.env).forEach(k => { if (!(k in env)) delete process.env[k]; }); }
});

test('collegamento in chat: controllo prima di storico, memoria e schermo; prompt coerente', () => {
  const i = html.indexOf('risposta = controllaCitazioniChat(risposta, fontiConversazioneChat, testo)');
  assert.ok(i > 0 && i < html.indexOf('const probCura = verificaParoleDiCura(risposta)') && i < html.indexOf("chatHistory.push({ role: 'assistant', content: risposta })"));
  assert.match(html, /\$\{REGOLA_INTEGRATORI_CHAT\}\n\n\$\{REGOLA_CITAZIONI_CHAT\}/);
  assert.match(X.REGOLA_CITAZIONI_CHAT, /non usare con l'utente parole come "knowledge"/);
});
