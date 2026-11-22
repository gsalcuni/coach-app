// Voce 26: campi nuovi del form e disclaimer con conferma obbligatoria.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const TESTO = 'I piani sono indicazioni generali per adulti in buona salute e non sostituiscono il parere del medico. Non tengono conto di patologie, farmaci, gravidanza o disturbi alimentari.';

test('disclaimer: testo esatto, definito una sola volta', () => {
  assert.strictEqual(html.split(TESTO).length - 1, 1);
});

test('disclaimer in fondo a tutti i file txt scaricabili', () => {
  const blob = html.match(/new Blob\(\[[^\]]*\], \{ type: 'text\/plain/g) || [];
  assert.ok(blob.length >= 4);
  for (const b of blob) assert.ok(b.includes('conDisclaimer('), b);
  const src = html.match(/\/\/ DISCLAIMER-START([\s\S]*?)\/\/ DISCLAIMER-END/)[1];
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src + ';this.f=conDisclaimer;', ctx);
  const out = ctx.f('PIANO');
  assert.ok(out.startsWith('PIANO'));
  assert.ok(out.trimEnd().endsWith(TESTO));
});

test('disclaimer in corsivo sopra il pulsante, con checkbox obbligatoria', () => {
  const i = html.indexOf('id="disclaimer-piani"'), j = html.indexOf('id="btn-genera-assessment"');
  assert.ok(i > 0 && j > i);
  assert.ok(/id="disclaimer-piani" style="font-style:italic/.test(html));
  assert.ok(html.slice(i, j).includes('id="check-disclaimer"'));
  assert.ok(html.includes("btn.disabled = !(count === 3 && accettato)"));
  assert.ok(html.includes("getElementById('check-disclaimer').addEventListener('change', aggiornaStatoFoto)"));
});

test('campi nuovi presenti e obbligatori', () => {
  for (const id of ['p-sesso', 'p-lavoro', 'p-giorni', 'p-durata', 'p-ritmo', 'p-fase-vita']) assert.ok(html.includes('id="' + id + '"'), id);
  const g = html.match(/<select id="p-giorni">[\s\S]*?<\/select>/)[0];
  assert.deepStrictEqual((g.match(/<option>(\d)<\/option>/g) || []).map(x => +x.replace(/\D/g, '')), [2, 3, 4, 5, 6]);
  const d = html.match(/<select id="p-durata">[\s\S]*?<\/select>/)[0];
  assert.deepStrictEqual((d.match(/value="(\d+)"/g) || []).map(x => +x.replace(/\D/g, '')), [30, 45, 60, 75, 90]);
  assert.ok(/<select id="p-sesso"><option value="">/.test(html), 'sesso senza valore predefinito');
  for (const c of ["'Sesso'", "'Tipo di lavoro'", "'Giorni di allenamento'", "'Durata media della seduta'"]) assert.ok(html.includes('_mancanti.push(' + c + ')'), c);
});

test('fase di vita: nessuna opzione su gravidanza; ritmo moderato solo con BMI >= 25', () => {
  const f = html.match(/<select id="p-fase-vita">[\s\S]*?<\/select>/)[0];
  assert.ok(!/gravidanz|allattament/i.test(f));
  assert.deepStrictEqual((f.match(/value="([a-z_]+)"/g) || []).map(x => x.slice(7, -1)), ['non_indicato', 'ciclo_regolare', 'perimenopausa', 'menopausa']);
  assert.ok(html.includes('const moderatoOk = bmi >= 25;'));
  assert.ok(html.includes("document.getElementById('campo-fase-vita').style.display = document.getElementById('p-sesso').value === 'F'"));
});

test('i campi nuovi sono salvati in parametriSalvati', () => {
  for (const k of ['lavoro:', 'giorni:', 'durata:', 'ritmo:', 'faseVita:']) assert.ok(html.includes('    ' + k), k);
});
