// Difetti 3 e 6 (25/12/2026): dose di collagene in chat contro la regola; pasti con poche proteine.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const proxy = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const log = []; const c = { console: { info(x) { log.push(x); }, warn() {} } }; vm.createContext(c);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('INDICI') + b('NUTRI-CALC') + b('INTEGRATORI') + b('COACH-REGOLE') + ';this.X={dosiFuoriPiano,togliDosiFuoriPiano,correggiDosi,datiCalcolatiChat,R:REGOLA_INTEGRATORI_CHAT,contestoIntegratoriChat};', c);
const X = c.X, fx = f => fs.readFileSync(__dirname + '/fixtures/' + f, 'utf8');
const DOM = ['Quante serie a settimana servono per ogni gruppo muscolare?', 'Quante proteine devo mangiare e come le distribuisco nei pasti?', 'Posso fare lo stacco da terra?', 'Il collagene serve?', 'Oggi sono stanco e non ho voglia di allenarmi'];
const RISPOSTE = (() => { const t = 'Q' + fx('chat_25dic.txt'), p = DOM.map(d => t.indexOf(d)); return DOM.map((d, i) => t.slice(p[i] + d.length, p[i + 1]).trim()); })();

test('3: nella chat vera trova solo i 15 g di collagene', () => {
  DOM.forEach((d, i) => { const x = X.dosiFuoriPiano(RISPOSTE[i], DOM.slice(0, i + 1)); assert.strictEqual(x.length, i === 3 ? 1 : 0, d + ' ' + JSON.stringify(x)); if (i === 3) assert.match(x[0], /^15 g al giorno/); });
  assert.strictEqual(X.dosiFuoriPiano(fx('chat_24dic.txt'), []).length, 0);
});

test('3: dosi vere segnalate, altri grammi no', () => {
  const si = [['Il ribosio serve?', 'Negli studi si usano 625-10.000 mg al giorno.'], ['Il magnesio serve?', 'Dose studiata: 300 mg la sera.'], ['Vitamina D?', 'La dose tipica è 1.000 UI al giorno.'], ['Omega-3?', 'Gli studi usano 2 g di EPA e DHA in capsule.'],
    ['Creatina e collagene?', 'La creatina è 3 g al giorno, per il collagene si usano 15 g.'], ['Cosa ne pensi?', 'Gli studi usano 10 g di collagene.'], ['La beta-alanina?', 'Servono 3,2-6,4 grammi al giorno.']];
  si.forEach(([d, r]) => assert.strictEqual(X.dosiFuoriPiano(r, [d]).length, 1, r));
  assert.strictEqual(X.dosiFuoriPiano('Negli studi 15 g al giorno.', ['Il collagene serve?', 'E quanto ne prendo?']).length, 1, 'domanda di seguito');
  const no = [['Il collagene serve?', 'Il tuo piano prevede 180 g di proteine al giorno.'], ['Il collagene serve?', 'Il collagene non sostituisce i 180 g di proteine del piano.'], ['Prendo 10 g di collagene, va bene?', 'I 10 g di collagene che prendi non sono nel piano.'],
    ['Quanta creatina?', '3 g al giorno, senza carico.'], ['Creatina e collagene?', 'La creatina è 3 g al giorno, il collagene non è nel piano.'], ['Caffeina?', '3 mg per kg, massimo 200 mg.'], ['Omega-3?', '150 g di salmone due volte a settimana bastano.'],
    ['Come prendo il calcio?', '200 g di yogurt danno circa 240 mg di calcio.'], ['Collagene?', 'Dopo 12 settimane i tendini erano più spessi.'], ['Cosa mangio la sera?', '200 g di yogurt greco e 30 g di mandorle.'], ['Proteine in polvere?', '20-40 g per dose, da siero di latte o caseina.'], ['Esami?', 'La vitamina D nel sangue era 30 ng/ml, la creatinina 1,2 mg/dl.']];
  no.forEach(([d, r]) => assert.deepStrictEqual([...X.dosiFuoriPiano(r, [d])], [], r));
  const s = X.contestoIntegratoriChat({ sesso: 'M', eta: 49, peso: 82, giorni: 3, obiettivo: 'performance', attrezzatura: 'palestra_completa' }, 180);
  assert.deepStrictEqual([...X.dosiFuoriPiano(s, ['Quali integratori prendo?'])], [], 'la sezione del piano non scatta');
});

test('3: riscrive il modello; se la dose resta, tace o sbaglia, la toglie il codice', async () => {
  const r = RISPOSTE[3], d = DOM.slice(0, 4), pulita = r.replace(/15 g al giorno per almeno 8 settimane[^\n]*/, 'Assunto per diverse settimane con i pesi, ha migliorato alcuni adattamenti (Bischof 2024)');
  let chieste = 0; assert.strictEqual(await X.correggiDosi(r, d, async q => { chieste++; assert.match(q, /«15 g al giorno/); return pulita; }), pulita);
  for (const f of [async () => r, async () => '', async () => 'Ok.', async () => { throw new Error('rete'); }]) {
    const o = await X.correggiDosi(r, d, f); assert.doesNotMatch(o, /15 g/); assert.doesNotMatch(o, /confermare questo dato/, 'frase rimasta senza riferimento'); assert.match(o, /Khatri 2021/); assert.ok(o.length > r.length * 0.8);
  }
  assert.strictEqual(chieste, 1);
  for (const i of [0, 1, 2, 4]) assert.strictEqual(await X.correggiDosi(RISPOSTE[i], DOM.slice(0, i + 1), async () => { throw new Error('non deve chiamare'); }), RISPOSTE[i]);
  assert.match(await X.correggiDosi('15 g al giorno.', ['Il collagene serve?'], async () => ''), /non è nel tuo piano/);
  assert.ok(log.some(x => /Dosi fuori dal piano: 1, risposta riscritta/.test(x)) && log.some(x => /frase tolta dal codice/.test(x)));
});

test('3: divieto accanto a "riporta quello che trovi" e dopo i brani nel server; la riscrittura non cerca nella knowledge', () => {
  assert.match(X.R, /senza una formula fissa, ma mai la dose/); assert.strictEqual((proxy.match(/\$\{SENZA_DOSI\}/g) || []).length, 2);
  assert.match(html, /useRAG: senzaRicerca \? false : undefined/);
});

test('6: pasti sotto la quota utile, secondo il peso', () => {
  const P = { sesso: 'M', peso: 82, altezza: 185, eta: 49, lavoro: 'sedentario', livello: 'intermedio', giorni: 4, durata: 45, obiettivo: 'definizione' };
  assert.match(X.datiCalcolatiChat('', P), /Pasti sotto 20,5 g di proteine \([^)]*\): nei giorni di riposo Metà Mattina 18 g e Metà Pomeriggio 18 g\. Dillo solo se/);
  const F = X.datiCalcolatiChat('', Object.assign({}, P, { sesso: 'F', peso: 50, altezza: 160, eta: 35, obiettivo: 'ricomposizione' }));
  assert.match(F, /Pasti sotto 20,0 g[^:]*: 0,25 g per kg, almeno 20 g\): nei giorni di allenamento Metà Mattina \d+ g e Metà Pomeriggio \d+ g; nei giorni di riposo/);
  assert.strictEqual(X.datiCalcolatiChat('', {}), '');
});
