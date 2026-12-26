// Esercizi e sedute nel documento di assessment (26/12/2026): il codice confronta il testo del modello con il piano,
// corregge da solo i casi certi e segnala gli altri, che passano al modello insieme agli altri errori.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const blocco = function (nome) { const m = html.match(new RegExp('// ' + nome + '-START([\\s\\S]*?)// ' + nome + '-END')); assert.ok(m, nome); return m[1]; };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') + ';this.X={correggiSeduteEsercizi,verificaSeduteEsercizi,sedutePiano,segmentiRiga,righePiano,FAMIGLIE_SEDUTA,verificaCoerenzaDocumentoPiano};', ctx);
const X = ctx.X;
const F = __dirname + '/fixtures/';
const leggi = function (f) { return fs.readFileSync(F + f, 'utf8'); };
const COPPIE = [['assessment_20dic_knowledge.txt', 'piano_allenamento_20dic.txt'], ['assessment_20dic_sera.txt', 'piano_allenamento_20dic_sera.txt'], ['assessment_24dic_f16c.txt', 'piano_allenamento_24dic_f16c.txt'],
  ['assessment_24dic_f16e.txt', 'piano_allenamento_24dic_f16e.txt'], ['assessment_25dic_f16e45.txt', 'piano_allenamento_25dic_f16e45.txt'], ['assessment_f16b.txt', 'piano_allenamento_f16b_bis.txt'], ['assessment_f16c.txt', 'piano_allenamento_f16c.txt']];
const PIANO = leggi('piano_allenamento_20dic.txt');

test('caso reale del 20/12: si toglie solo il Face Pull dalla lista della seduta Pull', () => {
  const r = X.correggiSeduteEsercizi('Per la schiena, le sedute Pull includono esercizi specifici su questo distretto (vedi Lat machine, Pulley, Face Pull).', PIANO);
  assert.strictEqual(r, 'Per la schiena, le sedute Pull includono esercizi specifici su questo distretto (vedi Lat machine, Pulley).');
});
test('casi reali: il core non è "nel riscaldamento" se nel piano è un blocco a parte', () => {
  assert.strictEqual(X.correggiSeduteEsercizi('Il core (Dead Bug, Bird Dog, Pallof Press, Plank TRX nel riscaldamento) supporta la stabilità lombo-pelvica.', PIANO), 'Il core (Dead Bug, Bird Dog, Pallof Press, Plank TRX) supporta la stabilità lombo-pelvica.');
  assert.strictEqual(X.correggiSeduteEsercizi('3. Eseguire ogni seduta il blocco core (riscaldamento) e il Glute Bridge pre-allenamento;', PIANO), '3. Eseguire ogni seduta il blocco core e il Glute Bridge pre-allenamento;');
  const g = 'Il Dead Bug e il Glute Bridge nel riscaldamento preparano la seduta.';
  assert.strictEqual(X.correggiSeduteEsercizi(g, PIANO), g);
});
test('un esercizio e una seduta: si corregge il nome della seduta', () => {
  assert.strictEqual(X.correggiSeduteEsercizi('Il Face Pull, nella seduta Pull, lavora sui retrattori.', PIANO), 'Il Face Pull, nella seduta Full Body, lavora sui retrattori.');
});
test('nei 7 assessment veri cambiano solo le 4 frasi sbagliate', () => {
  const cambiate = [];
  COPPIE.forEach(function (c) {
    const d = leggi(c[0]), p = leggi(c[1]), r = X.correggiSeduteEsercizi(d, p);
    const a = d.split('\n'), b = r.split('\n');
    assert.strictEqual(a.length, b.length);
    a.forEach(function (l, i) { if (l !== b[i]) cambiate.push(c[0]); });
    assert.deepStrictEqual(Array.from(X.verificaSeduteEsercizi(r, p)), [], c[0]);
    assert.strictEqual(X.correggiSeduteEsercizi(r, p), r, 'seconda passata uguale');
  });
  assert.deepStrictEqual(cambiate.sort(), ['assessment_20dic_knowledge.txt', 'assessment_20dic_knowledge.txt', 'assessment_20dic_knowledge.txt', 'assessment_24dic_f16e.txt']);
});
test('errori inseriti apposta: trovati tutti, nessuna frase giusta segnalata o cambiata', () => {
  const NOMI = { Push: 'Push', Pull: 'Pull', 'Full Body': 'Full Body', Gambe: 'gambe', Upper: 'Upper', Lower: 'Lower' };
  let trovati = 0, persi = [], falsi = [], giuste = 0, corretti = 0;
  COPPIE.forEach(function (c) {
    const p = leggi(c[1]), P = X.sedutePiano(p);
    P.sedute.forEach(function (s) { s.nomi.forEach(function (n) {
      const fam = X.FAMIGLIE_SEDUTA.filter(function (re) { return re.test(n); });
      if (!fam.length) return;
      P.sedute.forEach(function (s2) {
        const m = NOMI[s2.tipo], S = P.sedute.filter(function (q) { return q.tipo === s2.tipo; });
        const esatta = S.some(function (q) { return q.nomi.indexOf(n) >= 0; }), simile = S.some(function (q) { return fam.some(function (re) { return q.nomi.some(function (z) { return re.test(z); }); }); });
        ['Le sedute ' + m + ' includono ' + n + '.', 'Privilegia il volume nella seduta ' + m + ' (vedi ' + n + ').', n + ' nella seduta ' + m + ' va eseguito con controllo.', 'Le sedute ' + m + ' lavorano sul distretto; vedi il piano per ' + n + '.'].forEach(function (f, k) {
          const v = X.verificaSeduteEsercizi(f, p).length, r = X.correggiSeduteEsercizi(f, p);
          if (k === 3 || esatta) { giuste++; if (v || r !== f) falsi.push(f + ' => ' + r); }
          else if (!simile) { if (v) trovati++; else persi.push(f); if (!X.verificaSeduteEsercizi(r, p).length) corretti++; }
        });
      });
    }); });
  });
  assert.deepStrictEqual(persi, []); assert.deepStrictEqual(falsi, []);
  assert.ok(trovati > 500, 'errori provati: ' + trovati); assert.ok(giuste > 700, 'frasi giuste provate: ' + giuste);
  if (process.env.CONTA) console.log('errori', trovati, 'corretti dal codice', corretti, 'frasi giuste', giuste);
});
test('più sedute nella stessa frase, giorni e parentesi con "es.": nessun falso allarme', () => {
  ['Nelle sedute Push e Full Body trovi panca, leg press e Face Pull.', 'Le sedute Pull (es. Lat machine, Pulley) lavorano sulla schiena.', 'Alterna push-up e pull-down come preferisci.', 'Nel giorno 1 e 3 trovi il Face Pull.', 'Il Dead Bug è in ogni seduta Push.'].forEach(function (f) {
    assert.deepStrictEqual(Array.from(X.verificaSeduteEsercizi(f, PIANO)), [], f); assert.strictEqual(X.correggiSeduteEsercizi(f, PIANO), f);
  });
});
test('ciò che il codice non sa correggere con certezza resta e passa al modello', () => {
  const f = 'Nelle sedute Pull dai priorità a Face Pull e Lat machine, con volume progressivo.';
  assert.strictEqual(X.correggiSeduteEsercizi(f, PIANO), f);
  const c = X.verificaCoerenzaDocumentoPiano(f, PIANO);
  assert.strictEqual(c.ok, false);
  assert.match(c.problemi.join(' '), /Face Pull" sta in giorno 3 \(Full Body\)/);
});
test('titoli e tabelle del documento non si toccano; senza piano non succede nulla', () => {
  const t = '| Pull | Face Pull |\n## Sedute Pull e Face Pull';
  assert.strictEqual(X.correggiSeduteEsercizi(t, PIANO), t);
  assert.strictEqual(X.correggiSeduteEsercizi('Le sedute Pull includono Face Pull.', ''), 'Le sedute Pull includono Face Pull.');
});
