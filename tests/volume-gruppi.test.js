// Volume per gruppo muscolare (task "Volume minimo", 20/12/2026): conteggio dal codice, avviso e riga nel razionale.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = (a, z) => html.match(new RegExp('// ' + a + '([\\s\\S]*?)// ' + z))[1];
const avvisi = [];
const ctx = { console: { warn: function () { avvisi.push([].slice.call(arguments).join(' ')); }, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(b('SCHEDA-FLEX-START', 'SCHEDA-FLEX-END') + b('COERENZA-START', 'COERENZA-END') +
  ';this.g=gruppoEsercizio;this.v=volumePerGruppo;this.a=applicaVolumeGruppi;', ctx);
const P = { giorni: 3, durata: 45, livello: 'intermedio', obiettivo: 'performance' };
const piano20 = fs.readFileSync(__dirname + '/fixtures/piano_allenamento_20dic.txt', 'utf8');
const piano12 = fs.readFileSync(__dirname + '/fixtures/piano_allenamento_f16c.txt', 'utf8');

test('gruppo principale degli esercizi del piano (decisione: un solo gruppo per esercizio)', () => {
  const attesi = {
    'Panca con manubri (inclinazione 30°)': 'petto', 'Croci ai cavi in piedi (angolo basso)': 'petto',
    'Lat machine presa larga': 'schiena', 'Pulley basso presa neutra': 'schiena', 'Trazioni assistite (macchina)': 'schiena',
    'Lento con manubri seduto': 'spalle', 'Alzate laterali con manubri': 'spalle', 'Face Pull ai cavi': 'spalle', 'Alzate posteriori': 'spalle',
    'Pressa orizzontale (leg press)': 'quadricipiti', 'Goblet Squat': 'quadricipiti', 'Affondi con manubri (alternati)': 'quadricipiti',
    'Romanian Deadlift con manubri': 'posteriori e glutei', 'Leg curl sdraiato': 'posteriori e glutei', 'Hip Thrust con bilanciere': 'posteriori e glutei',
    'Rematore con manubrio su panca (un braccio)': 'schiena', 'Row su panca a 30°': 'schiena', 'Curl femorali': 'posteriori e glutei',
    'Upright row': 'spalle', 'Tirate al mento': 'spalle', 'Stacchi rumeni': 'posteriori e glutei', 'French press su panca': 'braccia',
    'Push down ai cavi': 'braccia', 'Pushdown alla corda': 'braccia', 'Curl con manubri': 'braccia', 'Dip alla macchina': 'braccia'
  };
  Object.keys(attesi).forEach(function (n) { assert.strictEqual(ctx.g(n), attesi[n], n); });
  assert.strictEqual(ctx.g('Esercizio inventato'), null);
});

test('piano del 20/12: 31 serie, braccia 2 sotto il minimo; core e riscaldamento esclusi', () => {
  const v = ctx.v(piano20);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(v.serie)), { petto: 5, schiena: 8, spalle: 4, quadricipiti: 7, 'posteriori e glutei': 5, braccia: 2 });
  assert.deepStrictEqual(Array.from(v.sotto), ['braccia']);
  assert.strictEqual(Object.values(v.serie).reduce(function (a, b) { return a + b; }, 0), 31);
  assert.strictEqual(v.nonRiconosciuti.length, 0);
});

test('razionale del 20/12: tolta la frase falsa sul minimo, aggiunto il paragrafo prima del disclaimer, resto intatto', () => {
  const out = ctx.a(piano20, P);
  assert.doesNotMatch(out, /coerentemente con il minimo di 4 serie/);
  assert.match(out, /Il tetto di 11 serie per seduta \(escluso il core\) è rispettato/);
  assert.match(out, /\*\*Volume per gruppo muscolare:\*\*\nSerie settimanali per gruppo: petto 5, schiena 8, spalle 4, quadricipiti 7, posteriori e glutei 5, braccia 2\.\nCon 3 sedute da 45 minuti le braccia \(2 serie\) restano sotto il minimo di 4 serie settimanali per gruppo muscolare \(Iversen 2021\)\. Il tetto di serie per seduta resta quello del piano: se hai più tempo, aggiungi 2 serie per le braccia \(per esempio curl o push down\)\.\n\n=====/);
  assert.ok(out.indexOf('**Volume per gruppo') < out.indexOf('I piani sono indicazioni generali'));
  assert.match(out, /## GIORNO 1 — Push/);
  assert.strictEqual(ctx.a(out, P), out, 'applicarlo due volte non cambia nulla');
});

test('piano del 12/12: braccia 3 → 1 serie da aggiungere; più gruppi sotto: elenco', () => {
  // peer review: il rematore su panca del piano reale conta per la schiena, non per il petto
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.v(piano12).serie)), { petto: 5, schiena: 7, spalle: 4, quadricipiti: 6, 'posteriori e glutei': 6, braccia: 3 });
  const out = ctx.a(piano12, P);
  assert.match(out, /le braccia \(3 serie\) restano sotto il minimo/);
  assert.match(out, /aggiungi 1 serie per le braccia/);
  const t = '## GIORNO 1 — Push\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Panca piana | 3 x 8 | - |\n| 2 | Lento con manubri | 2 x 10 | - |\n\n## 5) RAZIONALE\nTesto coerente con il minimo di 4 serie per gruppo. Altro testo.';
  const o = ctx.a(t, P);
  assert.match(o, /il petto \(3 serie\), la schiena \(0 serie\), le spalle \(2 serie\), i quadricipiti \(0 serie\), i posteriori e glutei \(0 serie\) e le braccia \(0 serie\) restano sotto/);
  assert.doesNotMatch(o, /coerente con il minimo/);
  assert.match(o, /Altro testo\./);
});

test('tutti i gruppi sopra il minimo: frase del modello lasciata, conferma dell\'app', () => {
  const righe = ['Panca piana', 'Lat machine', 'Lento con manubri', 'Leg press', 'Leg curl', 'Curl con manubri'].map(function (n, i) { return '| ' + (i + 1) + ' | ' + n + ' | 4 x 8 | - |'; }).join('\n');
  const t = '## GIORNO 1 — Full\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n' + righe + '\n\n## 5) RAZIONALE\nIl piano rispetta il minimo di 4 serie per gruppo.';
  const o = ctx.a(t, P);
  assert.match(o, /rispetta il minimo di 4 serie per gruppo\./);
  assert.match(o, /Tutti i gruppi raggiungono il minimo di 4 serie settimanali \(Iversen 2021\)\./);
});

test('esercizi non riconosciuti: non contati, segnalati in console; piano senza esercizi: nessuna modifica', () => {
  avvisi.length = 0;
  const t = '## GIORNO 1 — X\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Panca piana | 3 x 8 | - |\n| 2 | Movimento misterioso | 3 x 8 | - |\n| 3 | Tapis roulant 15 min | - | - |\n';
  const v = ctx.v(t);
  assert.strictEqual(v.serie.petto, 3);
  assert.deepStrictEqual(Array.from(v.nonRiconosciuti), ['Movimento misterioso']);
  ctx.a(t, P);
  assert.ok(avvisi.some(function (a) { return /Movimento misterioso/.test(a); }));
  assert.strictEqual(ctx.a('testo senza piano', P), 'testo senza piano');
});

test('collegamento: applicato dopo il volume reale; il prompt vieta di dichiarare rispettato il minimo', () => {
  assert.match(html, /testoScheda = applicaVolumeReale\(testoScheda, parametriSalvati\);\n\s*testoScheda = applicaVolumeGruppi\(testoScheda, parametriSalvati\);/);
  assert.match(html, /Non scrivere che il minimo per gruppo è rispettato: il conteggio per gruppo e l\\'eventuale avviso li aggiunge l\\'app\./);
});

test('peer review: frasi del razionale — niente monconi dopo "p.", le frasi che dicono che il minimo manca restano', () => {
  const base = '## GIORNO 1 — Push\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Panca piana | 4 x 8 | - |\n\n## 5) RAZIONALE\n';
  const corpo = function (f) { return ctx.a(base + f, P).split('RAZIONALE\n')[1].split('\n\n**Volume')[0]; };
  assert.strictEqual(corpo('La scelta segue le linee guida (ACSM 2009, p. 12) ed è coerente con il minimo di 4 serie per gruppo. Frase due.'), 'Frase due.');
  const onesta = 'Con 45 minuti non si raggiunge il minimo di 4 serie per ogni gruppo: le braccia restano scoperte. Frase due.';
  assert.strictEqual(corpo(onesta), onesta);
  const onesta2 = 'Il tempo non permette almeno 4 serie settimanali per gruppo, nel rispetto del tetto per seduta. Frase due.';
  assert.strictEqual(corpo(onesta2), onesta2);
});

test('peer review: polpacci, core e cardio non sono tra i 6 gruppi e non vengono segnalati', () => {
  const t = '## GIORNO 1 — X\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Calf raise | 3 x 12 | - |\n| 2 | Plank | 3 x 30 sec | - |\n| 3 | Panca piana | 4 x 8 | - |\n';
  const v = ctx.v(t);
  assert.strictEqual(v.nonRiconosciuti.length, 0);
  assert.strictEqual(v.serie.petto, 4);
});
