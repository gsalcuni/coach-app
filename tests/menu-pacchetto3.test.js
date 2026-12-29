// Pacchetto menu (29/12/2026): un solo lettore dei titoli dei pasti, proteine del giorno e polveri dette a tutti.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE'].map(b).join('\n') + ';Object.assign(this, { titoloPasto, equilibraOpzioniPasto, analizzaOpzione, applicaNoteMenu, leggiGiorniMenu, completaProteine, allergieDi, proteineOpzione, applicaAvvisoKcalOpzioni, documentiIncompleti });', X);
const J = v => JSON.parse(JSON.stringify(v));
const menu = (titolo, opz) => '## 1 · GIORNO ALLENAMENTO — 2390 kcal\n' + titolo + '\n' + opz.map(o => '- ' + o).join('\n') + '\n';

test('titoli dei pasti: grassetto e ### letti allo stesso modo, i titoli dei giorni no', () => {
  assert.deepStrictEqual(J(X.titoloPasto('**Pranzo — 717 kcal**')), { nome: 'Pranzo', kcal: 717 });
  assert.deepStrictEqual(J(X.titoloPasto('### Pranzo – 717 kcal | P 54 g | C 78 g | G 21 g')), { nome: 'Pranzo', kcal: 717 });
  assert.deepStrictEqual(J(X.titoloPasto('**Spuntino (10-11) — 239 kcal**')), { nome: 'Spuntino (10-11)', kcal: 239 });
  for (const t of ['## 1 · GIORNO ALLENAMENTO — 2390 kcal', '### GIORNO RIPOSO — 2040 kcal', '- Riso 95 g + salmone 270 g', '**Note**']) assert.strictEqual(X.titoloPasto(t), null, t);
});
test('con i titoli ### le porzioni tornano alle kcal del pasto (prima restavano a 1.097 kcal su 717)', () => {
  for (const titolo of ['### Pranzo – 717 kcal | P 54 g | C 78 g | G 21 g', '**Pranzo — 717 kcal**']) {
    const r = X.equilibraOpzioniPasto(menu(titolo, ['Riso basmati 160g + salmone 270g + zucchine 200g']));
    assert.strictEqual(r.modifiche.length, 1, titolo);
    const dopo = X.analizzaOpzione(r.testo.split('\n')[2]).totale;
    assert.ok(Math.abs(dopo - 717) < Math.abs(r.modifiche[0].kcalPrima - 717), titolo + ' ' + dopo);
  }
});
test('proteine del giorno: la nota compare solo se il menu non permette di arrivare all\'obiettivo', () => {
  const pasto = (n, k, o) => '**' + n + ' — ' + k + ' kcal**\n' + o.map(x => '- ' + x).join('\n') + '\n';
  const giorno = g => '## GIORNO ALLENAMENTO — 2000 kcal\n' + ['Colazione', 'Spuntino', 'Pranzo', 'Merenda', 'Cena'].map(n => pasto(n, 400, ['Petto di pollo ' + g + 'g + riso basmati 60g', 'Petto di pollo ' + (g + 20) + 'g + riso basmati 60g'])).join('') + '## NOTE\n' ;
  const basso = X.applicaNoteMenu(X.applicaAvvisoKcalOpzioni(giorno(60)), { All: 180, Rip: 180 });
  assert.match(basso, /\*\*Proteine del giorno:\*\* [^\n]*nei giorni di allenamento da \d+ a \d+ g \(obiettivo 180 g\)/);
  assert.strictEqual(X.applicaNoteMenu(basso, { All: 180, Rip: 180 }), basso, 'ripetuta non raddoppia');
  assert.doesNotMatch(X.applicaNoteMenu(X.applicaAvvisoKcalOpzioni(giorno(160)), { All: 180, Rip: 180 }), /Proteine del giorno/);
  assert.doesNotMatch(X.applicaNoteMenu(giorno(60).replace(/Petto di pollo 60g/, 'Zuppa della nonna 300g'), { All: 180, Rip: 180 }), /Proteine del giorno/, 'opzione non leggibile: nessun conto');
});
test('polveri: la regola delle due porzioni si dice quando la polvere è in tre pasti, anche senza allergie', () => {
  const pasto = (n, o) => '**' + n + ' — 300 kcal**\n- ' + o + '\n- Petto di pollo 150g + riso basmati 60g\n';
  const g = k => '## GIORNO RIPOSO — 2000 kcal\n' + ['Colazione', 'Spuntino', 'Pranzo', 'Merenda'].map((n, i) => pasto(n, i < k ? 'Proteine di soia in polvere 25g + banana 1 (120g)' : 'Tofu 150g + riso basmati 60g')).join('');
  assert.match(X.applicaNoteMenu(g(3), null), /Proteine in polvere:\*\* al massimo due porzioni al giorno/);
  assert.doesNotMatch(X.applicaNoteMenu(g(2), null), /Proteine in polvere/);
});
test('controllo finale: documenti senza pasti, con sedute mancanti o interrotti non si salvano', () => {
  const pasto = n => '**' + n + ' — 400 kcal**\n- Petto di pollo 150g + riso basmati 60g\n- Tofu 150g + riso basmati 60g\n';
  const giorno = t => '## GIORNO ' + t + ' — 2000 kcal\n' + ['Colazione', 'Spuntino', 'Pranzo', 'Merenda', 'Cena'].map(pasto).join('');
  const menu = giorno('ALLENAMENTO') + giorno('RIPOSO');
  const scheda = [1, 2, 3].map(n => '## GIORNO ' + n + ' — PUSH\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Panca piana | 3x8 | a |\n| 2 | Lento avanti | 3x10 | b |\n').join('\n');
  const doc = 'x'.repeat(500), p = { giorni: 3 };
  assert.deepStrictEqual(J(X.documentiIncompleti(scheda, menu, doc, p, [])), []);
  assert.match(X.documentiIncompleti(scheda, menu.replace(/^- .*\n/gm, ''), doc, p, []).join(), /menu del giorno di allenamento \(0 pasti completi\).*menu del giorno di riposo/);
  assert.match(X.documentiIncompleti(scheda, giorno('ALLENAMENTO'), doc, p, []).join(), /^menu del giorno di riposo/);
  assert.match(X.documentiIncompleti(scheda.split('## GIORNO 3')[0], menu, doc, p, []).join(), /scheda di allenamento \(2 sedute su 3\)/);
  assert.match(X.documentiIncompleti(scheda, menu, '', p, ['menu']).join(), /documento assessment,menu \(testo interrotto\)/);
  assert.ok(html.includes("if (incompleti.length) { const e = new Error(") && html.indexOf('documentiIncompleti(testoScheda') < html.indexOf('let salvato = await salvaNuovoAssessment'));
});
