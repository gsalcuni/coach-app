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
test('chi chiede di calare non riceve più kcal del mantenimento; il modulo ferma misure non plausibili', () => {
  const n = X.calcolaNutrizione({ peso: 55, altezza: 150, eta: 80, sesso: 'F', lavoro: 'sedentario', giorni: 4, durata: 60, obiettivo: 'definizione', livello: 'principiante' });
  assert.ok(n.ok && n.media <= n.mantenimento, n.media + ' / ' + n.mantenimento); assert.ok(n.delta <= 0);
  if (n.media === n.mantenimento) assert.ok(JSON.stringify(n.avvisi).includes('deficit_non_possibile'));
  const m = X.calcolaNutrizione({ peso: 82, altezza: 185, eta: 49, sesso: 'M', lavoro: 'sedentario', giorni: 4, durata: 60, obiettivo: 'massa', livello: 'intermedio' });
  assert.ok(m.delta > 0, 'chi vuole aumentare resta in surplus');
  assert.ok(html.includes("['altezza', 120, 230, 'Altezza in centimetri (tra 120 e 230, per esempio 185)']"));
});
test('foto: un nuovo assessment azzera tutto insieme e un caricamento fallito non passa per riuscito', async () => {
  assert.ok(/btn-nuovo-assessment'\)\.addEventListener\('click', \(\) => \{[\s\S]{0,300}azzeraFoto\(\);/.test(html));
  const src = html.slice(html.indexOf('async function uploadFoto'), html.indexOf('\n}\n', html.indexOf('async function uploadFoto')) + 3);
  const c = { CLOUDINARY_URL: 'u', CLOUDINARY_PRESET: 'p', FormData: class { append() {} } }; vm.createContext(c); vm.runInContext(src + ';this.up = uploadFoto;', c);
  c.fetch = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'x' } }) });
  await assert.rejects(c.up({}, 'frontale'), /Foto frontale non caricata \(400\)/);
  c.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) }); await assert.rejects(c.up({}, 'laterale'), /non caricata/);
  c.fetch = async () => ({ ok: true, status: 200, json: async () => ({ secure_url: 'https://res.cloudinary.com/a.jpg' }) }); assert.strictEqual(await c.up({}, 'x'), 'https://res.cloudinary.com/a.jpg');
});
test('accesso scaduto durante la generazione: la chiamata si ripete dopo il nuovo accesso, una sola richiesta per due chiamate', async () => {
  const i = html.indexOf('let generazioneInCorso = false'), src = html.slice(i, html.indexOf('\n}\n', html.indexOf('async function chiamaClaude', i)) + 3);
  const c = { accessoScaduto: false, conferme: 0, setTimeout, fetchApp: null }; vm.createContext(c);
  let giu = true;
  c.confirm = () => { c.conferme++; giu = false; return true; };
  c.callClaudeCompleto = async () => { if (giu) { c.accessoScaduto = true; throw new Error('401'); } return { testo: 'ok' }; };
  vm.runInContext(src + ';this.chiama = chiamaClaude; this.avvia = function (v) { generazioneInCorso = v; };', c);
  await assert.rejects(c.chiama([]), /401/, 'fuori dalla generazione (chat) resta l\'errore di prima'); assert.strictEqual(c.conferme, 0);
  c.avvia(true);
  const r = await Promise.all([c.chiama([]), c.chiama([])]);
  assert.deepStrictEqual(r.map(x => x.testo), ['ok', 'ok']); assert.strictEqual(c.conferme, 1);
  giu = true; c.confirm = () => false; await new Promise(x => setTimeout(x, 3100));
  await assert.rejects(c.chiama([]), /401/, 'Annulla interrompe');
  assert.ok(/generazioneInCorso = true;[\s\S]*finally \{\n    generazioneInCorso = false;/.test(html));
});
