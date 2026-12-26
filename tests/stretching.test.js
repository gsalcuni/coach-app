// Stretching e attivazione: a cosa servono (decisione del 26/12/2026).
// Il codice corregge le frasi certe, il modello riscrive le dubbie e il codice controlla la risposta; con la fonte, infortuni e indolenzimento sono ammessi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = (a, z) => html.match(new RegExp('// ' + a + '([\\s\\S]*?)// ' + z))[1];
const ctx = { console: { info() {}, warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(b('SCHEDA-FLEX-START', 'SCHEDA-FLEX-END') + b('COERENZA-START', 'COERENZA-END') +
  ';this.X={analizzaStretching,trovaStretching,controllaStretching,fraseStretchingSicura,REGOLA_STRETCHING,istruzioniMobilita,parseBloccoMobilita};', ctx);
const X = ctx.X;
const fx = n => fs.readFileSync(__dirname + '/fixtures/' + n, 'utf8');
const TUTTI = fs.readdirSync(__dirname + '/fixtures').filter(f => /\.txt$/.test(f));
const es = f => X.analizzaStretching(f).esito;

test('la frase vera del 25/12 e le due nei piani si correggono senza chiamare il modello; negli altri documenti nessun falso allarme', async () => {
  const trovate = [];
  for (const f of TUTTI) for (const v of X.trovaStretching(fx(f))) trovate.push(f + ':' + (v.riga + 1) + ':' + v.esito);
  assert.deepStrictEqual(trovate, ['assessment_25dic_f16e45.txt:30:corretta', 'piano_allenamento_20dic.txt:76:corretta', 'piano_allenamento_24dic_f16c.txt:30:corretta']);
  const doc = await X.controllaStretching(fx('assessment_25dic_f16e45.txt'), async () => { throw new Error('non deve chiamare'); });
  assert.match(doc, /dopo: lo stretching serve alla mobilità e il Glute Bridge attiva i glutei prima dei pesi, come indicato nel blocco/);
  assert.ok(!/supportano la gestione della lordosi/.test(doc));
  assert.strictEqual(doc.split('\n').length, fx('assessment_25dic_f16e45.txt').split('\n').length);
});

test('la tabella del blocco mobilità resta leggibile dai parser dopo la correzione', async () => {
  const prima = fx('piano_allenamento_24dic_f16c.txt'), dopo = await X.controllaStretching(prima, null);
  assert.notStrictEqual(dopo, prima);
  assert.match(dopo, /\| 1 \| Glute Bridge \| 2x12 \| Attivazione glutei; contrazione isometrica/);
  assert.deepStrictEqual(Array.from(X.parseBloccoMobilita(dopo)).map(x => x.nome + x.quando), Array.from(X.parseBloccoMobilita(prima)).map(x => x.nome + x.quando));
});

test('frasi certe: testo approvato o coda tolta', () => {
  const c = [
    ["Lo stretching dei flessori dell'anca riduce la lordosi lombare.", "Lo stretching dei flessori dell'anca serve alla mobilità."],
    ['Il Glute Bridge migliora la posizione del bacino.', 'Il Glute Bridge attiva i glutei prima dei pesi.'],
    ["Stretching e Glute Bridge contrastano l'antiversione del bacino e la lordosi.", 'Lo stretching serve alla mobilità e il Glute Bridge attiva i glutei prima dei pesi.'],
    ["Gli allungamenti dei flessori aiutano a correggere l'anteroversione.", 'Gli allungamenti dei flessori servono alla mobilità.'],
    ["- **Iperlordosi:** il Glute Bridge attiva i glutei e contribuisce a ridurre l'anteroversione del bacino.", '- **Iperlordosi:** il Glute Bridge attiva i glutei.'],
    ['Fai lo stretching dopo ogni seduta per ridurre il rischio di infortuni.', 'Fai lo stretching dopo ogni seduta.'],
    ['Lo stretching è inserito per prevenire gli infortuni.', 'Lo stretching è inserito per la mobilità.'],
    ["Lo stretching aiuta a ridurre l'indolenzimento muscolare.", 'Lo stretching serve alla mobilità.']
  ];
  c.forEach(function (x) { const r = X.analizzaStretching(x[0]); assert.strictEqual(r.esito, 'corretta', x[0]); assert.strictEqual(r.testo, x[1]); });
});

test('frasi da non toccare', () => {
  ['Lo stretching previene gli infortuni (Weider 1988).', 'Lo stretching non riduce la lordosi in modo dimostrato.', "Lo stretching migliora la mobilità dell'anca.",
    "Il glute bridge è inserito per lavorare sull'attivazione dei glutei in presenza di antiversione del bacino.", "È inserito per lavorare sull'attivazione glutea in relazione all'anteroversione del bacino",
    'Rinforzo dei retrattori e allungamento del pettorale possono aiutare a migliorare la posizione delle spalle.', 'La Leg Press riduce il momento di forza sulla lombare in presenza di lordosi.',
    "Lo stretching è dopo l'allenamento e la leg press limita la lordosi.", 'Bacino in retroversione attiva durante lo stretching', 'Romanian Deadlift con manubri per favorire il controllo del bacino.',
    'Per gestire la lordosi sono stati scelti Leg Press e Hip Thrust.', 'Il riscaldamento previene gli infortuni.'].forEach(function (f) { assert.strictEqual(es(f), 'ok', f); });
});

test('frasi dubbie: il modello riscrive, il codice controlla; se sbaglia o tace resta il testo approvato', async () => {
  const f = "La lordosi si riduce con lo stretching dei flessori dell'anca dopo la seduta.";
  assert.strictEqual(es(f), 'dubbia');
  const buona = "Lo stretching dei flessori dell'anca dopo la seduta serve alla mobilità.";
  assert.strictEqual(await X.controllaStretching('Titolo\n' + f + '\nFine', async () => buona), 'Titolo\n' + buona + '\nFine');
  const sicura = 'Titolo\nLo stretching serve alla mobilità.\nFine';
  for (const risposta of ['Lo stretching riduce la lordosi.', '', 'Certo!\nEcco la frase', 'Lo stretching previene gli infortuni e serve alla mobilità.', 'Lo stretching serve alla mobilità, 45 secondi per lato.', 'Va bene così, tutto a posto.']) {
    assert.strictEqual(await X.controllaStretching('Titolo\n' + f + '\nFine', async () => risposta), sicura, risposta);
  }
  assert.strictEqual(await X.controllaStretching('Titolo\n' + f + '\nFine', async () => { throw new Error('rete'); }), sicura);
  assert.strictEqual(await X.controllaStretching('Titolo\n' + f + '\nFine', null), sicura);
});

test('due volte = una volta, e le frasi corrette non vengono più segnalate', async () => {
  for (const f of TUTTI) { const y = await X.controllaStretching(fx(f), null); assert.strictEqual(await X.controllaStretching(y, null), y, f); assert.strictEqual(X.trovaStretching(y).length, 0, f); }
});

test('la stessa regola arriva a piano, assessment e chat, con i testi approvati', () => {
  assert.match(X.REGOLA_STRETCHING, /lo stretching serve alla mobilità/); assert.match(X.REGOLA_STRETCHING, /il Glute Bridge attiva i glutei prima dei pesi/);
  assert.match(X.REGOLA_STRETCHING, /riporta nella stessa frase la fonte/);
  assert.ok(X.istruzioniMobilita({ durata: 60 }).includes(X.REGOLA_STRETCHING));
  assert.match(html, /function istruzioniDocumentoDaPiano[\s\S]{0,2500}?REGOLA_STRETCHING \+ ' ' \+\n    'PROGRESSIONE/);
  assert.match(html, /\$\{REGOLA_SALUTE_CHAT\}\n- \$\{REGOLA_STRETCHING\}/);
  assert.ok((html.match(/await controllaStretching\(/g) || []).length === 2, 'agganciata a piano e documento');
  // il testo approvato non deve far scattare il controllo
  assert.strictEqual(es('Lo stretching serve alla mobilità e il Glute Bridge attiva i glutei prima dei pesi.'), 'ok');
});
