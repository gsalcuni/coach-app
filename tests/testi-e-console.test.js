// Difetti 14, 16 e 17 (25/12/2026): istruzioni nostre finite nell'Assessment; console delle citazioni leggibile.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const src = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const c = { console: { info() {}, warn() {} } }; vm.createContext(c); vm.runInContext(src('SCHEDA-FLEX') + src('COERENZA') + ';this.f=togliRimandiInterni;', c);

test('le istruzioni rimaste nel testo diventano rinvii per il lettore', () => {
  assert.strictEqual(c.f('Il piano sceglie esercizi a carico ridotto. Rimanda al piano per le scelte specifiche.'), 'Il piano sceglie esercizi a carico ridotto. Vedi il piano per le scelte specifiche.');
  assert.strictEqual(c.f('Per i numeri attesi rimanda alla Proiezione (sezione 6).'), 'Per i numeri attesi vedi la Proiezione (sezione 6).');
  assert.strictEqual(c.f('per una media settimanale di 2.240 kcal.'), 'per una media di 2.240 kcal al giorno.');
  ['Il documento rimanda al piano per gli esercizi.', 'media di 2.240 kcal al giorno', 'media settimanale di 2.240 kcal al giorno', 'media settimanale di 4 sedute'].forEach(t => assert.strictEqual(c.f(t), t));
});

test('assessment veri: cambiano solo le righe con quelle parole', () => {
  const D = __dirname + '/fixtures/'; let n = 0;
  fs.readdirSync(D).filter(f => /^assessment/.test(f)).forEach(f => { const t = fs.readFileSync(D + f, 'utf8'), o = c.f(t).split('\n');
    t.split('\n').forEach((l, i) => { if (l !== o[i]) { n++; assert.match(l, /rimanda al|media settimanale|vincol/i, f); } }); assert.doesNotMatch(o.join('\n'), /Rimanda al piano|media settimanale di \d/); });
  assert.ok(n >= 3, 'righe corrette ' + n);
});

test('il prompt non contiene più le parole che finivano nel testo', () => {
  assert.doesNotMatch(html, /'kcal; media settimanale '|kcal; media settimanale '/); assert.doesNotMatch(html, /dalla postura rimanda al piano|massa grassa: rimanda alla proiezione/);
});

test('console: mostra la prova scritta dal modello e le citazioni passate senza prova; il testo per l\'utente non cambia', () => {
  const a = html.indexOf('function controllaCitazioni(testo, fonti, doc) {'); const corpo = html.slice(a, html.indexOf('\n}\n', a));
  assert.match(corpo, /prova scritta dal modello/); assert.match(corpo, /passate senza prova/); assert.match(corpo, /console\.info\('Citazioni '/);
});
