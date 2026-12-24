// Core in base alla durata (24/12/2026): una sola indicazione al modello e controllo sul risultato.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(html.match(/\/\/ SCHEDA-FLEX-START([\s\S]*?)\/\/ SCHEDA-FLEX-END/)[1] + ';this.X={regolaCore,istruzioniScheda,validaPianoSedute,parsePianoSessioni,corePerDurata};', ctx);
const X = ctx.X;
const fx = f => fs.readFileSync(__dirname + '/fixtures/' + f, 'utf8');
const P = (giorni, durata, obiettivo) => ({ giorni, durata, obiettivo, livello: 'intermedio', limitazioni: '' });
const core = v => Array.from(v.problemi).filter(x => /core/i.test(x));

test('una sola indicazione: con 30-45 minuti il prompt non nomina Pallof e Plank, da 60 in su sì', () => {
  [30, 45].forEach(d => { const t = X.istruzioniScheda(P(3, d, 'performance'));
    assert.match(t, /solo questi esercizi essenziali, nessun altro: Dead Bug 2x10, Bird Dog 2x10\./); assert.doesNotMatch(t, /Pallof|Plank/); });
  [60, 75, 90].forEach(d => assert.match(X.istruzioniScheda(P(4, d, 'definizione')), /Dead Bug 2x10, Bird Dog 2x10, Pallof Press 2x12, Plank TRX 3x30sec\./));
  assert.strictEqual(html.split('Pallof Press 2x12').length - 1, 0, 'nessun elenco fisso delle serie nel prompt');
});

test('controllo: il piano vero di F16-C (45 minuti, 4 esercizi di core) va riscritto; quello di F16-E (60 minuti) è giusto', () => {
  const c = X.validaPianoSedute(X.parsePianoSessioni(fx('piano_allenamento_24dic_f16c.txt')), P(3, 45, 'performance'));
  assert.strictEqual(core(c).length, 1);
  assert.match(core(c)[0], /Il core ha 4 esercizi: con sedute da 45 minuti deve avere solo Dead Bug 2x10 e Bird Dog 2x10/);
  assert.deepStrictEqual(core(X.validaPianoSedute(X.parsePianoSessioni(fx('piano_allenamento_24dic_f16e.txt')), P(4, 60, 'definizione'))), []);
  assert.deepStrictEqual(core(X.validaPianoSedute(X.parsePianoSessioni(fx('piano_allenamento_20dic_sera.txt')), P(3, 45, 'performance'))), [], 'piano del 20/12 con 2 esercizi');
});

test('a schermo, se il core non si legge, vale la durata dell\'assessment', () => {
  assert.match(html, /params && params\.durata \? corePerDurata\(params\.durata\)/);
  assert.match(html, /popolaTabAllenamentoAssessment\(r\.piano_allenamento_completo \|\| r\.piano_allenamento, assessment\.parametri\)/);
});
