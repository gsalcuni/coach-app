// Difetto 1 (25/12/2026): con una protrusione il piano dava "Calf raise in piedi al multipower ⚠" e scriveva che non esistono varianti.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const c = { console: { info() {}, warn() {} } }; vm.createContext(c);
vm.runInContext(b('INDICI') + b('NUTRI-CALC') + b('SCHEDA-FLEX') + b('COERENZA') + b('PRESC') + ';this.X={applicaVariantePolpacci,calfInPiediConCarico,istruzioniScheda,volumePerGruppo,gruppoEsercizio,verificaAvvisiPiano};', c);
const X = c.X, fx = f => fs.readFileSync(__dirname + '/fixtures/' + f, 'utf8');
const P = { sesso: 'M', peso: 82, altezza: 185, eta: 49, livello: 'intermedio', giorni: 4, durata: 45, obiettivo: 'definizione', limitazioni: 'protrusione L5-S1', attrezzatura: 'palestra_completa' };

test('riconosce i calf raise in piedi con carico e lascia stare quelli da seduto o a corpo libero', () => {
  ['Calf raise in piedi al multipower', 'Standing calf machine', 'Calf raise in piedi con manubri', 'Calf raise', 'Calf raise alla macchina', 'Calf raise su una gamba al multipower'].forEach(n => assert.ok(X.calfInPiediConCarico(n), n));
  ['Calf raise da seduto alla macchina', 'Seated calf raise', 'Calf raise da seduto con manubri', 'Calf raise su una gamba a corpo libero', 'Calf raise in piedi a corpo libero', 'Calf raise alla leg press', 'Stretching polpacci', 'Leg press', ''].forEach(n => assert.ok(!X.calfInPiediConCarico(n), n));
});

test('piano vero: variante da seduto, avviso e frase sbagliata spariti, il resto identico', () => {
  const t = fx('piano_allenamento_25dic_f16e45.txt'), o = X.applicaVariantePolpacci(t, P), A = t.split('\n'), O = o.split('\n');
  assert.match(o, /\| 4 \| Calf raise da seduto alla macchina \| 3x12-15 \|/); assert.ok(!/⚠/.test(o)); assert.ok(!/multipower prevede|vedi avviso/.test(o));
  assert.match(o, /in piedi\. Per i polpacci il piano usa il calf raise da seduto alla macchina/);
  assert.strictEqual(O.length, A.length); assert.strictEqual(O.filter((l, i) => l !== A[i]).length, 2);
  assert.strictEqual(JSON.stringify(X.volumePerGruppo(o)), JSON.stringify(X.volumePerGruppo(t)));
  assert.strictEqual(X.applicaVariantePolpacci(o, P), o, 'una seconda passata non cambia nulla');
});

test('a casa una gamba a corpo libero; senza problemi alla schiena il piano non si tocca', () => {
  const t = fx('piano_allenamento_25dic_f16e45.txt');
  ['casa_pesi', 'corpo_libero'].forEach(a => assert.match(X.applicaVariantePolpacci(t, Object.assign({}, P, { attrezzatura: a })), /\| Calf raise su una gamba a corpo libero \| 3x12-15 \| Ripetizioni per ogni gamba/));
  ['', 'nessuna', 'dolore alla spalla destra', undefined].forEach(l => assert.strictEqual(X.applicaVariantePolpacci(t, Object.assign({}, P, { limitazioni: l })), t));
  fs.readdirSync(__dirname + '/fixtures').filter(f => /^piano_all/.test(f)).forEach(f => assert.strictEqual(X.applicaVariantePolpacci(fx(f), Object.assign({}, P, { limitazioni: '' })), fx(f)));
});

test('due calf raise nella stessa seduta diventano le due varianti, non un doppione', () => {
  const r = X.applicaVariantePolpacci('## GIORNO 1 — Gambe\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Calf raise in piedi al multipower | 3x12 | x |\n| 2 | Calf raise da seduto alla macchina | 2x15 | y |\n', P);
  assert.match(r, /\| 1 \| Calf raise su una gamba a corpo libero \| 3x12 \|/); assert.match(r, /\| 2 \| Calf raise da seduto alla macchina \| 2x15 \| y \|/);
});

test('la regola arriva al modello solo con problemi alla schiena; i polpacci non contano mai in un gruppo', () => {
  assert.match(X.istruzioniScheda(P), /POLPACCI: .*Calf raise da seduto alla macchina.*una gamba a corpo libero/); assert.doesNotMatch(X.istruzioniScheda(Object.assign({}, P, { limitazioni: '' })), /POLPACCI/);
  assert.strictEqual(X.gruppoEsercizio('Calf raise alla leg press'), null); assert.strictEqual(X.gruppoEsercizio('Leg press'), 'quadricipiti');
});
