// Pacchetto avvio e chiamate (29/12/2026)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const proxy = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC'].map(b).join('\n') + ';Object.assign(this, { calcolaNutrizione, testoTargetGiornaliero, testoDistribuzionePasti, macroPerPasto });', X);

test('target e distribuzione dei pasti li scrive l\'app, nel formato di prima e senza chiamate al modello', () => {
  const n = X.calcolaNutrizione({ peso: 82, altezza: 185, eta: 49, sesso: 'M', lavoro: 'sedentario', giorni: 4, durata: 60, obiettivo: 'ricomposizione', livello: 'intermedio' });
  assert.ok(n.ok);
  assert.match(X.testoTargetGiornaliero(n), new RegExp('^TDEE_ALLENAMENTO: ' + n.allenamento.kcal + 'kcal\\nTDEE_RIPOSO: ' + n.riposo.kcal + 'kcal\\nPROTEINE: ' + n.allenamento.proteine + 'g\\nCARBO_ALLENAMENTO: \\d+g\\nCARBO_RIPOSO: \\d+g\\nGRASSI: \\d+g$'));
  const righe = X.testoDistribuzionePasti(n).split('\n');
  assert.deepStrictEqual(righe.map(r => r.split(':')[0]), ['COLAZIONE', 'META_MATTINA', 'PRANZO', 'META_POMERIGGIO', 'CENA']);
  assert.strictEqual(righe.reduce((t, r) => t + parseInt(/: (\d+)kcal/.exec(r)[1], 10), 0), n.allenamento.kcal);
  assert.ok(!/const t3 = await callClaude|const t4 = await callClaude/.test(html));
});
test('le chiamate iniziali non mandano i dati personali alla ricerca; sul web solo domande della chat', () => {
  assert.match(html, /\]\}\], \{ useRAG: false \}\);/, 'analisi delle foto senza ricerca');
  assert.ok(html.includes('{ ricercheRAG: ricSchedaBreve });') && /const t5 = await callClaude\([\s\S]{0,1500}?\}\], \{ useRAG: false \}\);/.test(html));
  assert.ok(proxy.includes("body.senzaWeb !== true && (inglese || domanda.length <= 400)"));
});
