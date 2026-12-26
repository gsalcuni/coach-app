// Difetti del collaudo del 24/12/2026: dati del piano in chat, metodi fuori piano, postura e disco, proteine totali, tabella del riscaldamento, accesso scaduto, ricerca in due lingue.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const https = require('https');
const { EventEmitter } = require('events');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const proxy = require('../netlify/functions/claude-proxy.js');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const log = [], nuovo = extra => { const c = Object.assign({ console: { info: x => log.push(x), warn() {} }, setTimeout, clearTimeout, URLSearchParams, location: { search: '' } }, extra); vm.createContext(c); return c; };
const ctx = nuovo();
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('INDICI') + b('NUTRI-CALC') + b('PRESC') + b('COACH-REGOLE') + b('RICERCA-CHAT') + ';this.X={datiCalcolatiChat,volumePerGruppo,kcalPerPasto,RIPARTIZIONE_PASTI,verificaCoerenzaDocumentoPiano,togliMetodiFuoriPiano,togliNessoPosturaDisco,posturaSenzaNesso,unisciCelleInPiu,correggiNoteSalvate,estraiPrescrizioni,REGOLE_COACH,REGOLA_POSTURA_DISCO,leggiTraduzione,traduciPerRicerca,domandaTraduzione,calcolaNutrizione};', ctx);
const X = ctx.X, D = __dirname + '/fixtures/', fx = f => fs.readFileSync(D + f, 'utf8');
const E = { sesso: 'M', peso: 82, altezza: 185, eta: 49, lavoro: 'sedentario', livello: 'intermedio', giorni: 4, durata: 60, obiettivo: 'definizione' };
const PE = fx('piano_allenamento_24dic_f16e.txt'), ASS = fs.readdirSync(D).filter(f => /^assessment/.test(f)), PIANI = fs.readdirSync(D).filter(f => /^piano/.test(f) && !/nutriz/.test(f));

test('chat: i tre dati sbagliati il 24/12 arrivano già calcolati', () => {
  const t = X.datiCalcolatiChat(PE, E);
  assert.match(t, /Proteine totali: 180 g al giorno \(2,2 g\/kg\), in 5 pasti/);
  assert.match(t, /Romanian deadlift con manubri \(giorno 3\)/); assert.match(t, /[Hh]ip thrust con bilanciere \(giorno 4\)/);
  const v = X.volumePerGruppo(PE).serie; assert.ok(Object.values(v).filter(x => x >= 10).length >= 4); Object.keys(v).forEach(g => assert.ok(t.includes(g + ' ' + v[g])));
  assert.match(t, /Giorno di allenamento: 2390 kcal/); assert.match(t, /Giorno di riposo: 2040 kcal/);
  assert.ok(t.length < 3000, 'lunghezza ' + t.length); assert.doesNotMatch(t, /NaN|undefined/);
});

test('chat: assessment vecchi o senza dati non rompono nulla', () => {
  assert.strictEqual(X.datiCalcolatiChat('', {}), ''); assert.strictEqual(X.datiCalcolatiChat(undefined, undefined), '');
  assert.doesNotMatch(X.datiCalcolatiChat('', E), /Serie settimanali/); assert.doesNotMatch(X.datiCalcolatiChat(PE, {}), /Proteine totali|Giorno di riposo/);
  PIANI.forEach(f => assert.doesNotMatch(X.datiCalcolatiChat(fx(f), E), /NaN|undefined/, f));
});

test('pasti: ripartizione unica, stessi numeri di prima e somma esatta', () => {
  const T = { pctAll: [0.22, 0.10, 0.30, 0.10, 0.28], pctRip: [0.22, 0.10, 0.30, 0.10, 0.28] };   // riposo cambiato il 26/12/2026: spuntini dall'8 al 10%
  Object.keys(T).forEach(k => { assert.deepStrictEqual([...X.RIPARTIZIONE_PASTI.map(x => x[k])], T[k]); [2390, 2040, 1777, 3001].forEach(t => assert.strictEqual(X.kcalPerPasto(t, k).reduce((a, c) => a + c, 0), t)); });
  ['pPctAll', 'pPctRip'].forEach(k => assert.strictEqual(Math.round(X.RIPARTIZIONE_PASTI.reduce((a, x) => a + x[k], 0) * 100), 100));
});

test('McKenzie e Williams: segnalati se non sono nel piano, poi tolta solo la frase; gli autori non si confondono', () => {
  const doc = '**Raccomandazione:** il lavoro sui glutei è nel piano. Gli esercizi McKenzie possono aiutare la mobilità (Du 2023). Segui il piano.\n\n1. Fai esercizi di Williams.\n2. Dormi bene.';
  const p = X.verificaCoerenzaDocumentoPiano(doc, 'Dead Bug').problemi.join(' '); assert.match(p, /McKenzie/); assert.match(p, /Williams/);
  assert.strictEqual(X.togliMetodiFuoriPiano(doc, 'Dead Bug'), '**Raccomandazione:** il lavoro sui glutei è nel piano. Segui il piano.\n\n1. Dormi bene.');
  assert.strictEqual(X.togliMetodiFuoriPiano(doc, '| 1 | Estensioni McKenzie | e esercizi di Williams |'), doc);
  const w = 'Le proteine aiutano (Williams 2015).'; assert.strictEqual(X.togliMetodiFuoriPiano(w, ''), w); assert.doesNotMatch(X.verificaCoerenzaDocumentoPiano(w, '').problemi.join(), /Williams/);
  assert.match(X.togliMetodiFuoriPiano(fx('assessment_24dic_f16c.txt'), fx('piano_allenamento_24dic_f16c.txt')), /è già integrato nel piano\./);
  ASS.filter(f => f !== 'assessment_24dic_f16c.txt').forEach(f => assert.strictEqual(X.togliMetodiFuoriPiano(fx(f), ''), fx(f), f));
});

test('postura e disco: tolto il nesso, tenute le due informazioni; documenti veri intatti', () => {
  const f = X.togliNessoPosturaDisco;
  assert.match(f(fx('assessment_24dic_f16e.txt')), /iperlordosi lombare con anteroversione del bacino\. I flessori/);
  ASS.concat(PIANI).filter(x => x !== 'assessment_24dic_f16e.txt').forEach(x => assert.strictEqual(f(fx(x)), fx(x), x));
  assert.strictEqual(f(fx('assessment_24dic_f16e.txt')).split('\n').filter((l, i) => l !== fx('assessment_24dic_f16e.txt').split('\n')[i]).length, 1);
  [['Iperlordosi lombare, compatibile con la protrusione L5-S1 dichiarata.', 'Iperlordosi lombare.'], ['Lieve anteroversione del bacino che può aggravare la protrusione L5-S1; spalle in avanti.', 'Lieve anteroversione del bacino; spalle in avanti.'], ['Iperlordosi (associata a protrusione L5-S1) e spalle in avanti.', 'Iperlordosi e spalle in avanti.'],
    ['Bacino stabile. La protrusione L5-S1 è spesso associata a iperlordosi. Lavora sul core.', 'Bacino stabile. Lavora sul core.']].forEach(([a, o]) => assert.strictEqual(f(a), o, a));
  ['Sono dichiarate protrusione L5-S1 e iperlordosi lombare.', 'Gli esercizi sono scelti in modo coerente con la postura e la protrusione L5-S1.', 'La leg press è preferita allo squat, in linea con la protrusione L5-S1 e l\'iperlordosi.', 'Non è dimostrato che l\'iperlordosi sia associata a una protrusione.'].forEach(a => assert.strictEqual(f(a), a));
  assert.ok(X.REGOLE_COACH.includes(X.REGOLA_POSTURA_DISCO));
});

test('controllo del 24/12: il nesso si toglie senza rovinare le frasi né perdere i rilievi', () => {
  const f = X.togliNessoPosturaDisco;
  [['Iperlordosi lombare compatibile con la protrusione L5-S1.', 'Iperlordosi lombare.'], ['L\'iperlordosi lombare è compatibile con la protrusione L5-S1 dichiarata.', 'L\'iperlordosi lombare emerge dall\'analisi posturale.'],
    ['L\'anteroversione e l\'iperlordosi possono aggravare la protrusione L5-S1. Lavora sul core.', 'L\'anteroversione e l\'iperlordosi emergono dall\'analisi posturale. Lavora sul core.'], ['Protrusione L5-S1 associata a iperlordosi lombare con anteroversione.', 'Protrusione L5-S1 e iperlordosi lombare con anteroversione.'],
    ['| Sagittale | Iperlordosi, coerente con la protrusione L5-S1 | x |', '| Sagittale | Iperlordosi | x |'], ['**Iperlordosi lombare**, coerente con la **protrusione L5-S1**.', '**Iperlordosi lombare**.']].forEach(([a, o]) => assert.strictEqual(f(a), o, a));
  ['Protrusione L5-S1 dichiarata, iperlordosi legata alla postura seduta prolungata.', 'Iperlordosi lombare legata alla postura sedentaria e protrusione L5-S1 dichiarata.', 'Iperlordosi associata a debolezza dei glutei; protrusione L5-S1 dichiarata.', 'Protrusione L5-S1 e iperlordosi, correlata a flessori corti, richiedono attenzione alla postura.'].forEach(a => assert.strictEqual(f(a), a));
  const g = 'La protrusione L5-S1 è coerente con il quadro di iperlordosi.'; assert.strictEqual(f(g), ''); assert.strictEqual(X.posturaSenzaNesso(g), g, 'la postura guida la mobilità: il rilievo non si perde');
  // combinazioni: nessuna parola tagliata a metà, nessuna doppia punteggiatura
  for (const s of ['Iperlordosi lombare', 'Lieve anteroversione del bacino', 'Postura con curva lombare accentuata']) for (const c of [' coerente con', ', compatibile con', ' è associata a', ' che può aggravare', ' (collegata a', ', probabilmente legata a']) for (const d of [' la protrusione L5-S1', ' una nota protrusione discale', ' ernia L4-L5'])
    for (const z of ['.', '; spalle in avanti.', ', spalle in avanti.']) { const o = f(s + c + d + (c.includes('(') ? ')' : '') + z); assert.ok(o.startsWith(s) && /^(?: emerge dall'analisi posturale)?[.;,]/.test(o.slice(s.length)) && !/[,;.]{2}|\(|\)|protrus|ernia/.test(o), s + c + d + z + ' => ' + o); }
});

test('proteine: il prompt dice totali e dal cibo', () => { assert.match(html, /'Proteine totali della giornata: ' \+ n\.allenamento\.proteine[\s\S]{0,80}dal cibo\. È il fabbisogno complessivo, non un integratore/); });

test('riscaldamento: quinta cella unita alle note, serie e nomi invariati, altri piani intatti', () => {
  let cambiati = 0;
  PIANI.forEach(f => { const a = fx(f), o = X.unisciCelleInPiu(a); if (a !== o) cambiati++; assert.strictEqual(X.unisciCelleInPiu(o), o);
    const s = t => JSON.stringify(Object.entries(X.estraiPrescrizioni(t)).map(([k, v]) => [k, Object.entries(v).map(([n, x]) => [n, x.sr])])); assert.strictEqual(s(a), s(o), f); });
  assert.strictEqual(cambiati, 3);
  const due = '## 3) RISCALDAMENTO\n| # | Es | Note |\n|---|---|---|\n| 1 | a | b |\n\n| # | Es | Durata | Note |\n|---|---|---|---|\n| 1 | a | 2 | b |'; assert.strictEqual(X.unisciCelleInPiu(due), due, 'una seconda tabella con più colonne resta com\'è');
  const o = X.correggiNoteSalvate(PE); assert.match(o, /isometrica 2 sec in cima — Prima dell'allenamento \|\n/); assert.match(X.estraiPrescrizioni(o).MOB['Glute Bridge'].note, /Prima dell'allenamento$/);
});

test('accesso scaduto: 401 segnalato in ogni richiesta, avviso una sola volta, si azzera quando torna', async () => {
  const src = html.match(/let accessoScaduto = false;[\s\S]*?\nasync function fetchApp[\s\S]*?\n\}\n/)[0]; let el = null, creati = 0, stato = 401;
  const mk = () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() { el = null; } });
  const c = nuovo({ document: { getElementById: () => el, createElement: () => mk(), body: { appendChild(x) { el = x; creati++; } } }, fetch: async () => ({ status: stato }) });
  vm.runInContext(src + ';this.F=fetchApp;this.S=()=>accessoScaduto;', c);
  await c.F('x'); await c.F('x'); assert.strictEqual(c.S(), true); assert.strictEqual(creati, 1);
  stato = 500; await c.F('x'); assert.strictEqual(c.S(), true); stato = 200; await c.F('x'); assert.strictEqual(c.S(), false); assert.strictEqual(el, null);
  assert.strictEqual((html.match(/accessoScaduto \? MSG_ACCESSO_SCADUTO/g) || []).length, 2);
  assert.ok(!/await fetch\('\/\.netlify|await fetch\(JSONBIN_PROXY|return fetch\(u, o\)/.test(html), 'nessuna funzione chiamata senza controllo');
});

test('ricerca in chat: la traduzione si usa solo se è una frase breve in inglese; altrimenti si cerca come prima', async () => {
  const L = t => JSON.parse(JSON.stringify(X.leggiTraduzione(t)));
  assert.deepStrictEqual(L('"deadlift safety with lumbar disc protrusion"'), { frase: 'deadlift safety with lumbar disc protrusion', nessuna: false });
  assert.strictEqual(L('non-contact injury prevention in strength training').frase, 'non-contact injury prevention in strength training');
  assert.deepStrictEqual(L('NESSUNA'), { frase: '', nessuna: true });
  ['', undefined, 'Posso fare lo stacco?', 'non è una domanda da cercare', 'riga one two\nriga two three', 'x '.repeat(40)].forEach(t => assert.deepStrictEqual(L(t), { frase: '', nessuna: false }, String(t)));
  const T = async (c, t = 'Posso fare lo stacco da terra?', ms) => (await X.traduciPerRicerca(t, [], c, ms)).frase;
  assert.strictEqual(await T(async () => 'deadlift and lumbar spine load'), 'deadlift and lumbar spine load');
  assert.strictEqual(await T(async () => { throw new Error('504'); }), ''); assert.strictEqual(await T(() => new Promise(() => {}), undefined, 20), '');
  assert.strictEqual(await T(() => assert.fail('non serve'), 'ok grazie'), '');
  // bug trovato nel controllo: la domanda non entrava nel testo per il modello
  assert.ok(X.domandaTraduzione('Posso fare lo stacco da terra?', []).includes('«Posso fare lo stacco da terra?»')); assert.doesNotMatch(X.domandaTraduzione('Prova', []), /String\(|slice|undefined/);
  assert.match(X.domandaTraduzione('E per le gambe?', [{ role: 'user', content: 'Quante serie per il petto?' }, { role: 'assistant', content: '10' }, { role: 'user', content: 'E per le gambe?' }]), /Utente: Quante serie per il petto\?\nCoach: 10/);
  const v = nuovo({ location: { search: '?ricerca=italiano' } }); vm.runInContext(b('RICERCA-CHAT') + ';this.T=traduciPerRicerca;', v); assert.strictEqual((await v.T('Posso fare lo stacco?', [], () => assert.fail('modalità precedente'))).frase, '');
});

test('ricerca nel proxy: due lingue, web solo se falliscono entrambe e con la frase inglese; senza traduzione come prima', async () => {
  const vecchia = https.request, env = Object.assign({}, process.env);
  Object.assign(process.env, { OPENAI_API_KEY: 'x', PINECONE_API_KEY: 'x', PINECONE_INDEX_HOST: 'https://p.test', ANTHROPIC_API_KEY: 'x', TAVILY_API_KEY: 'x' });
  let per = {}, frasi = [], web = [], inviato;
  https.request = (o, cb) => { const r = new EventEmitter(); let q = ''; r.write = x => { q += x; };
    r.end = () => { const h = o.hostname; let out; const j = JSON.parse(q);
      if (/openai/.test(h)) { const v = [].concat(j.input); frasi.push(v); out = { data: v.map((t, i) => ({ index: i, embedding: [/^[\x00-\x7f]*deadlift/.test(t) ? 1 : 0] })) }; }
      else if (/tavily/.test(h)) { web.push(j.query); out = { results: [] }; } else if (/anthropic/.test(h)) { inviato = j; out = { content: [{ type: 'text', text: 'ok' }] }; } else out = { matches: per[j.vector[0]] || [] };
      const res = new EventEmitter(); res.statusCode = 200; cb(res); process.nextTick(() => { res.emit('data', JSON.stringify(out)); res.emit('end'); }); };
    return r; };
  try {
    const vai = async x => { frasi = []; web = []; const r = await proxy.handler({ httpMethod: 'POST', body: JSON.stringify(Object.assign({ messages: [{ role: 'user', content: 'Posso fare lo stacco da terra?' }] }, x)) }); return JSON.parse(r.body).fonti_coach; };
    const EN = { ricercaChat: 'deadlift lumbar spine load' }, m = (id, s, f) => ({ id, score: s, metadata: { fonte: f, testo: 't' + id } });
    per = { 0: [m('a', 0.3, 'It.pdf')], 1: [m('b', 0.62, 'En.pdf')] };
    let f = await vai(EN); assert.deepStrictEqual(f.knowledge, ['En.pdf']); assert.strictEqual(web.length, 0); assert.strictEqual(frasi[0].length, 2); assert.strictEqual(f.ricerche[1].max, 0.62); assert.strictEqual(inviato.ricercaChat, undefined);
    f = await vai({}); assert.deepStrictEqual(f.knowledge, []); assert.deepStrictEqual(web, ['Posso fare lo stacco da terra?'], 'come prima');
    per = {}; await vai(EN); assert.deepStrictEqual(web, ['deadlift lumbar spine load']);
    await vai({ senzaWeb: true }); assert.strictEqual(web.length, 0);
    per = { 0: [m('a', 0.5, 'It.pdf')], 1: [m('a', 0.6, 'It.pdf'), m('b', 0.62, 'En.pdf')] }; f = await vai(EN); assert.deepStrictEqual([...f.knowledge].sort(), ['En.pdf', 'It.pdf'], 'nessun doppione');
  } finally { https.request = vecchia; Object.keys(process.env).forEach(k => { if (!(k in env)) delete process.env[k]; }); }
});
