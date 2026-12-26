// Passi 2 e 3 (coerenza documento assessment / piano di allenamento): blocco "Riscaldamento e mobilità",
// documento generato dopo il piano, regola di progressione unica.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const blocco = function (nome) {
  const m = html.match(new RegExp('// ' + nome + '-START([\\s\\S]*?)// ' + nome + '-END'));
  assert.ok(m, 'marcatori ' + nome + ' non trovati');
  return m[1];
};
const ctx = {};
vm.createContext(ctx);
vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') +
  ';this.X={bisognoPosturale,istruzioniMobilita,parseBloccoMobilita,validaBloccoMobilita,pianoPerDocumento,istruzioniDocumentoDaPiano,verificaCoerenzaDocumentoPiano,REGOLA_PROGRESSIONE,REGOLE_COACH,istruzioniScheda};', ctx);
const X = ctx.X;

const PIANO = `## 1) PRINCIPI DI ALLENAMENTO
- TUT 3-1-0

## 2) CORE
| # | Esercizio | Serie x Rip | Note Tecniche |
|---|-----------|-------------|---------------|
| 1 | Dead Bug | 2×10 | Lombare a terra |
| 2 | Plank TRX | 3×30 sec | Corpo rigido |

## 3) RISCALDAMENTO E MOBILITÀ
| # | Esercizio | Durata | Note Tecniche |
|---|-----------|--------|---------------|
| 1 | Glute bridge | 2×12 | Attivazione prima della seduta |
| 2 | Stretching psoas e retto femorale | 2×30 sec per lato | Dopo l'allenamento |

## GIORNO 1 — Push A
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Panca piana bilanciere | 4×6-8 | Scapole addotte |
| 2 | Shoulder press manubri | 3×6-8 | Seduto |
| — | **Ellittica 30 min** | — | RPE 5-6 |

## GIORNO 2 — Pull A
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Rematore bilanciere | 4×6-8 | Busto a 45° |
| 2 | Face pull cavo | 3×8 | Corda all'altezza occhi |

## 4) NOTE PER LIMITAZIONI FISICHE
Iperlordosi emersa dalla postura.

## 5) RAZIONALE E AVVISI
Testo.`;

test('bisogni posturali riconosciuti dal testo della postura', () => {
  assert.deepStrictEqual({ ...X.bisognoPosturale('Iperlordosi lombare con anteroversione del bacino') }, { iperlordosi: true, protrazione: false });
  assert.deepStrictEqual({ ...X.bisognoPosturale('lieve protrazione delle spalle') }, { iperlordosi: false, protrazione: true });
  assert.deepStrictEqual({ ...X.bisognoPosturale('Postura da valutare') }, { iperlordosi: false, protrazione: false });
});

test('istruzione del blocco: 2 esercizi con poco tempo, da 3 a 4 altrimenti; non conta nel tetto', () => {
  assert.match(X.istruzioniMobilita({ durata: 30 }), /al massimo 2 esercizi/);
  assert.match(X.istruzioniMobilita({ durata: 45 }), /al massimo 2 esercizi/);
  assert.match(X.istruzioniMobilita({ durata: 60 }), /da 3 a 4 esercizi/);
  assert.match(X.istruzioniMobilita({ durata: 60 }), /Non conta nel tetto di serie/);
  assert.match(X.istruzioniMobilita({ durata: 60 }), /glute bridge/);
  assert.match(X.istruzioniMobilita({ durata: 60 }), /stretching dei flessori dell'anca/);
});

test('il blocco mobilità si legge dal piano e non si confonde con le sedute o il core', () => {
  const b = X.parseBloccoMobilita(PIANO);
  assert.deepStrictEqual([...b.map(function (x) { return x.nome; })], ['Glute bridge', 'Stretching psoas e retto femorale']);
});

test('validazione del blocco: manca, incompleto, completo', () => {
  const P60 = { durata: 60 }, P30 = { durata: 30 };
  assert.ok(X.validaBloccoMobilita('## GIORNO 1 — Push\n| 1 | Panca | 3×8 | x |', 'iperlordosi', P60).length >= 1, 'blocco assente');
  assert.strictEqual(X.validaBloccoMobilita(PIANO, 'Iperlordosi lombare', P60).length, 0, 'completo');
  const senzaStretch = PIANO.replace('| 2 | Stretching psoas e retto femorale | 2×30 sec per lato | Dopo l\'allenamento |', '| 2 | Cat cow | 2×10 | Mobilità lombare |');
  const pr = X.validaBloccoMobilita(senzaStretch, 'Iperlordosi lombare', P60);
  assert.ok(pr.some(function (m) { return /flessori dell'anca/.test(m); }), 'manca lo stretching dei flessori');
  const solo = PIANO.replace(/\| 2 \| Stretching[^\n]*\n/, '');
  assert.strictEqual(X.validaBloccoMobilita(solo, 'Iperlordosi lombare', P30).length, 0, 'con poco tempo basta coprire un bisogno');
  const prot = X.validaBloccoMobilita(PIANO, 'Iperlordosi e protrazione delle spalle', P60);
  assert.ok(prot.some(function (m) { return /protrazione/.test(m); }), 'protrazione non coperta');
});

test('il riepilogo passato al documento ha core, mobilità e sedute, senza righe di cardio vuote', () => {
  const r = X.pianoPerDocumento(PIANO);
  assert.match(r, /Core \(nel riscaldamento\): Dead Bug; Plank TRX/);
  assert.match(r, /Riscaldamento e mobilità, PRIMA dell'allenamento: Glute bridge\. DOPO l'allenamento: Stretching psoas e retto femorale/);
  assert.match(r, /GIORNO 1 — Push A: Panca piana bilanciere; Shoulder press manubri/);
  assert.match(r, /GIORNO 2 — Pull A: Rematore bilanciere; Face pull cavo/);
  assert.ok(!/: —|; —/.test(r), 'nessuna riga "—"');
});

test('documento coerente: nessun problema', () => {
  const doc = 'Postura: iperlordosi con glutei indeboliti. Priorità al rinforzo dei glutei e allo stretching dei flessori dell\'anca: vedi il blocco Riscaldamento e mobilità. Rinforzo dei retrattori scapolari nei Pull. Core: vedi il piano.';
  const r = X.verificaCoerenzaDocumentoPiano(doc, PIANO);
  assert.deepStrictEqual([...r.problemi], []);
  assert.strictEqual(r.ok, true);
});

test('documento incoerente: esercizio assente dal piano, criteri senza riscontro, serie x ripetizioni', () => {
  const pianoSenza = PIANO.replace(/\| 1 \| Glute bridge[^\n]*\n/, '').replace(/\| 2 \| Stretching[^\n]*\n/, '| 1 | Cat cow | 2×10 | Mobilità |\n');
  const doc = 'Fai hip thrust 3x10 per i glutei deboli e stretching dopo ogni seduta.';
  const r = X.verificaCoerenzaDocumentoPiano(doc, pianoSenza);
  assert.strictEqual(r.ok, false);
  const t = [...r.problemi].join(' | ');
  assert.match(t, /"hip thrust"/);
  assert.match(t, /serie x ripetizioni/);
  assert.match(t, /rinforzare i glutei/);
  assert.match(t, /stretching/);
});

test('un esercizio nominato nel documento che è nel piano non è un problema', () => {
  const r = X.verificaCoerenzaDocumentoPiano('Il face pull e il rematore chiudono il lavoro sui retrattori scapolari.', PIANO);
  assert.strictEqual(r.ok, true);
});

test('istruzioni al documento: fonte unica degli esercizi, ruolo, progressione, limitazioni', () => {
  const t = X.istruzioniDocumentoDaPiano(PIANO, { livello: 'principiante' });
  assert.match(t, /unica fonte per gli esercizi/);
  assert.match(t, /Face pull cavo/);
  assert.match(t, /valuta e imposta i piani/);
  assert.match(t, /Non scrivere serie, ripetizioni o note tecniche/);
  assert.ok(t.includes(X.REGOLA_PROGRESSIONE), 'stessa regola di progressione del piano');
  assert.match(t, /non presentare esercizi come sicuri/);
});

test('regola di progressione: testo approvato, fonti, nessun kg, nelle regole del coach', () => {
  const R = X.REGOLA_PROGRESSIONE;
  assert.match(R, /Parti dal minimo delle ripetizioni previste/);
  assert.match(R, /A ogni seduta aggiungi una ripetizione per serie, se mantieni la forma/);
  assert.match(R, /Quando in tutte le serie raggiungi il massimo previsto/);
  assert.match(R, /di norma 2-10%, ACSM 2009/);
  assert.match(R, /metodo di Weider/);
  assert.match(R, /principianti non aggiungere peso prima della quarta settimana/);
  assert.match(R, /Con ripetizioni fisse \(per esempio 3x8\), aumenta il carico quando riesci a fare 1-2 ripetizioni oltre il target in tutte le serie \(ACSM 2009\)/);
  assert.ok(!/\d\s*kg/i.test(R.replace('Non indicare valori in kg', '')), 'nessun valore in kg');
  assert.ok(X.REGOLE_COACH.includes(R), 'in REGOLE_COACH (piano, nutrizione, chat)');
});

test('il piano usa la regola di progressione e non più "+2.5kg ogni 2 settimane"', () => {
  assert.ok(!/progressione \+2\.5kg/.test(html));
  const m = html.match(/const promptSchedaCompleta = `[\s\S]*?`;/)[0];
  assert.match(m, /progressione secondo la regola PROGRESSIONE/);
  assert.match(m, /\$\{istruzioniMobilita\(parametriSalvati\)\}/);
  const i = X.istruzioniScheda({ giorni: 3, durata: 60, obiettivo: 'massa' });
  assert.match(i, /alterna serie da 6 e da 8/);
  assert.match(i, /regola PROGRESSIONE/);
});

// generaDocumentoAssessment: gira con funzioni finte per verificare i tentativi.
const fnDoc = html.match(/async function generaDocumentoAssessment\(p, r, testoPiano\) \{[\s\S]*?\n\}\n/);
assert.ok(fnDoc, 'generaDocumentoAssessment non trovata');
function creaGenera(risposte) {
  const c = {};
  vm.createContext(c);
  vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') + '\n' + fnDoc[0] +
    '\nthis.chiamate = []; this.G = generaDocumentoAssessment;', c);
  c.vincoliAssessmentDocumento = function () { return 'VINCOLI'; };
  c.applicaSezioneProiezione = function (d) { return d; };   // provata in decisione-e-proiezione.test.js
  c.promptDocumentoAssessment = function (p, r, v, d) { return 'PROMPT|' + v + '|' + d; };
  c.normalizzaElenchi = function (t) { return t; };
  // fonti e citazioni (20/12/2026): qui identità, il comportamento è provato in tests/fonti-documenti.test.js
  c.senzaFontiDocumento = function (t) { return t; };
  c.applicaFontiDocumento = function (t) { return t; };
  c.unisciFonti = function () { return null; };
  c.ricercheKnowledge = function () { return ['q1', 'q2']; };
  c.logRicerche = function () {};
  // allergie (26/12/2026): qui nessuna, il comportamento è provato in tests/allergie.test.js
  c.allergieDi = function () { return { voci: [], altri: [], testi: [], nessuna: true }; };
  c.controllaAllergeni = async function (t) { return t; };
  c.etichetteFonti = function () { return []; };
  c.calcolaNutrizione = function () { return { ok: false }; };
  c.chiamaClaude = async function (msgs) { c.chiamate.push(msgs[0].content); return { testo: risposte[Math.min(c.chiamate.length - 1, risposte.length - 1)] }; };
  return c;
}
test('documento: una sola chiamata se coerente; il prompt contiene gli esercizi del piano', async () => {
  const c = creaGenera(['Valutazione: vedi il piano per i glutei (blocco Riscaldamento e mobilità).']);
  const doc = await c.G({}, {}, PIANO);
  assert.strictEqual(c.chiamate.length, 1);
  assert.match(c.chiamate[0], /Face pull cavo/);
  assert.match(doc, /Valutazione/);
});
test('documento incoerente: un solo nuovo tentativo con gli errori, e si tiene la versione migliore', async () => {
  const c = creaGenera(['Fai hip thrust 3x10.', 'Vedi il piano per i glutei.']);
  const doc = await c.G({}, {}, PIANO);
  assert.strictEqual(c.chiamate.length, 2);
  assert.match(c.chiamate[1], /"hip thrust"/);
  assert.match(c.chiamate[1], /Documento da correggere/);
  assert.strictEqual(doc, 'Vedi il piano per i glutei.');
  const c2 = creaGenera(['Fai hip thrust 3x10.', 'Fai hip thrust e squat 3x10 con 4x8.']);
  const doc2 = await c2.G({}, {}, PIANO);
  assert.strictEqual(c2.chiamate.length, 2, 'mai più di un nuovo tentativo');
  assert.strictEqual(doc2, 'Fai hip thrust 3x10.', 'si tiene la versione con meno problemi');
});
test('documento senza piano (vecchi assessment): nessun controllo di coerenza', async () => {
  const c = creaGenera(['Fai hip thrust 3x10.']);
  const doc = await c.G({}, {}, '');
  assert.strictEqual(c.chiamate.length, 1);
  assert.strictEqual(doc, 'Fai hip thrust 3x10.');
});

test('il flusso: documento dopo il piano, nuova validazione con retry, rigenerazione dei vecchi assessment con il piano', () => {
  assert.ok(html.includes('generaDocumentoAssessment(p, r, r.piano_allenamento_completo || \'\')'));
  assert.ok(html.includes('problemiScheda(nuovoSN)'));
  assert.ok(html.includes('Genero scheda e piano nutrizionale...'));
  assert.ok(html.includes('Scrivo il documento assessment coerente con la scheda...'));
  assert.strictEqual((html.match(/Riscrivi la scheda di allenamento correggendo/g) || []).length, 1, 'un solo nuovo tentativo');
});
