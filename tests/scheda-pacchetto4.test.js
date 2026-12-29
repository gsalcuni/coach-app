// Pacchetto scheda (29/12/2026): controlli su core, struttura delle sedute, cardio e mobilità.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'COACH-REGOLE'].map(b).join('\n') + ';Object.assign(this, { validaPianoSedute, parsePianoSessioni, validaBloccoMobilita, cardioNonEntra, verificaAvvisiPiano: typeof verificaAvvisiPiano === "function" ? verificaAvvisiPiano : null, AVVISO_LIMITAZIONE });', X);
const seduta = (n, titolo, serie) => '## GIORNO ' + n + ' — ' + titolo + '\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n' + ['Panca piana', 'Lento avanti', 'Croci ai cavi', 'French press'].map((e, i) => '| ' + (i + 1) + ' | ' + e + ' | ' + serie + 'x10 | nota |').join('\n') + '\n';
const CORE = '## CORE\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Dead Bug | 2x10 | a |\n| 2 | Bird Dog | 2x10 | b |\n| 3 | Pallof Press | 2x12 | c |\n| 4 | Plank TRX | 3x30sec | d |\n';
const piano = (titoli, serie, core) => titoli.map((t, i) => seduta(i + 1, t, Array.isArray(serie) ? serie[i] : serie)).join('\n') + (core === false ? '' : '\n' + CORE);
const P = { giorni: 4, durata: 60, livello: 'intermedio' };
const prob = (t, p) => X.validaPianoSedute(X.parsePianoSessioni(t), p || P).problemi.join(' | ');

test('scheda regolare: nessun problema', () => { assert.strictEqual(prob(piano(['Push', 'Pull', 'Full Body', 'Gambe'], 4)), ''); });
test('senza core la scheda non passa', () => { assert.match(prob(piano(['Push', 'Pull', 'Full Body', 'Gambe'], 4, false)), /Manca la tabella del core con Dead Bug 2x10/); });
test('una seduta al posto di un\'altra non passa', () => { assert.match(prob(piano(['Push', 'Pull', 'Full Body', 'Push'], 4)), /La seduta 4 deve essere "Gambe": ho trovato "Push"/); });
test('cardio: le sedute con cardio devono restare entro il loro tetto', () => {
  const p = Object.assign({}, P, { cardio: { tipo: 'cyclette', minuti: 30, sessioni: 4 } });
  assert.match(prob(piano(['Push', 'Pull', 'Full Body', 'Gambe'], 4), p), /Con il cardio, 4 sedute devono restare entro 7 serie: ora quelle che lo superano sono 4 su 4/);
  assert.strictEqual(prob(piano(['Push', 'Pull', 'Full Body', 'Gambe'], [4, 4, 4, 2]), Object.assign({}, P, { cardio: { tipo: 'cyclette', minuti: 30, sessioni: 1 } })), '');
});
test('cardio che non sta nella seduta: fermato prima di generare', () => {
  assert.match(X.cardioNonEntra({ durata: 30, cardio: { tipo: 'cyclette', minuti: 45, sessioni: 1 } }), /non sta in una seduta da 30 minuti[^\n]*al massimo 10 minuti/);
  assert.strictEqual(X.cardioNonEntra({ durata: 60, cardio: { tipo: 'cyclette', minuti: 30, sessioni: 1 } }), ''); assert.strictEqual(X.cardioNonEntra({ durata: 30 }), '');
  assert.ok(html.includes('const _cardio = cardioNonEntra(parametriSalvati);'));
});
test('mobilità: oltre il massimo non passa', () => {
  const blocco = n => '## 3) RISCALDAMENTO E MOBILITÀ\n| # | Esercizio | Durata | Note Tecniche |\n|---|---|---|---|\n' + Array.from({ length: n }, (_, i) => '| ' + (i + 1) + ' | Ponte glutei ' + i + ' | 2x10 | prima dell\'allenamento |').join('\n') + '\n';
  assert.match(X.validaBloccoMobilita(blocco(4), '', { durata: 45 }).join(), /ha 4 esercizi: devono essere al massimo 2/);
  assert.doesNotMatch(X.validaBloccoMobilita(blocco(4), '', { durata: 60 }).join(), /al massimo/);
});
test('razionale: "GIORNO 1 — Push: testo" dopo il titolo RAZIONALE non diventa un elenco di esercizi', () => {
  const t = piano(['Push', 'Pull', 'Full Body', 'Gambe'], 4) + '\n## 5) RAZIONALE\n- GIORNO 1 — Push: lavoro su petto; spalle e tricipiti a seguire\nGIORNO 5 — Extra: nulla\n';
  const p = X.parsePianoSessioni(t);
  assert.strictEqual(p.sessioni.length, 4); assert.deepStrictEqual(JSON.parse(JSON.stringify(p.sessioni[0].esercizi)), ['Panca piana', 'Lento avanti', 'Croci ai cavi', 'French press']);
  const compatto = X.parsePianoSessioni('GIORNO 1 — Push: Panca 3x8; Lento avanti 3x10\nGIORNO 2 — Pull: Lat machine 3x10; Pulley 3x10');
  assert.strictEqual(compatto.sessioni.length, 2, 'il formato breve resta letto');
});
test('avvisi: "stacco" al singolare riconosciuto; l\'avviso sulla variante a minor rischio si fa togliere solo se la limitazione riguarda la schiena', () => {
  const riga = (e, av) => '| 1 | ' + e + ' | 3x8 | ' + (av ? X.AVVISO_LIMITAZIONE : 'nota') + ' |';
  const t = '## GIORNO 1 — Pull\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n' + riga('Stacco da terra con bilanciere', true) + '\n' + riga('Stacco rumeno con manubri', true) + '\n';
  assert.match(X.verificaAvvisiPiano(t, 'protrusione L5-S1').join(' '), /"Stacco da terra con bilanciere" ha già una variante a minor rischio/);
  assert.match(X.verificaAvvisiPiano(t, 'protrusione L5-S1').join(' '), /"Stacco rumeno con manubri" è già la variante a minor rischio: togli l'avviso/);
  assert.doesNotMatch(X.verificaAvvisiPiano(t, 'dolore alla spalla destra').join(' '), /Stacco rumeno con manubri" è già la variante/);
});
