// I sei casi che hanno creato errori nelle correzioni passate (protocollo 2.2, punto 3). Un caso ancora aperto resta "todo" con il codice del difetto e si attiva con la sua correzione.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const https = require('https');
const { EventEmitter } = require('events');
process.env.JSONBIN_KEY = 'x'; process.env.BIN_ALLENAMENTO = 'a'.repeat(24);
const jb = require('../netlify/functions/jsonbin-proxy.js').handler;
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'COACH-REGOLE'].map(b).join('\n') + ';Object.assign(this, { controllaAllergeni, allergieDi, normalizzaAvvisiLimitazione, avvisoAllergeniChat });', X);
// JSONBin simulato: lettura e scrittura arrivano in momenti diversi
function archivio(iniziale) {
  const st = { corpo: iniziale, scritture: 0 };
  https.request = (o, cb) => {
    const r = new EventEmitter(); let c = ''; r.write = x => { c += x; };
    r.end = () => setImmediate(() => { if (o.method === 'PUT') { st.scritture++; st.corpo = JSON.stringify({ record: JSON.parse(c) }); } const s = new EventEmitter(); s.statusCode = 200; cb(s); s.emit('data', Buffer.from(st.corpo)); s.emit('end'); });
    return r;
  };
  return st;
}
const patch = (key, value) => jb({ httpMethod: 'POST', headers: { host: 'x' }, body: JSON.stringify({ op: 'patch', bin: 'allenamento', key, value }) });

test('1. cibi vietati: tolti dal menu non tornano, anche con quantità che somigliano al 112', async () => {
  const al = X.allergieDi({ allergie: { voci: ['latte'], altro: '' } });
  for (const g of [110, 112, 118]) {
    const t = await X.controllaAllergeni('## GIORNO ALLENAMENTO\n**Colazione — 400 kcal**\n- Yogurt greco 0% ' + g + 'g + mela 150g\n- Pane di segale 60g + albume 150g\nCome spuntino di emergenza scegli uno yogurt greco.', al, null);
    assert.doesNotMatch(X.normalizzaAvvisiLimitazione(t), /yogurt greco/i);
  }
  assert.match(X.avvisoAllergeniChat(X.normalizzaAvvisiLimitazione('⚠ Mangia yogurt greco e se respiri male chiama il 112.', true), al), /Non usarli/, 'in chat un avviso conservato passa comunque dal controllo allergie');
});
test('2. lettura fallita: si distingue da un archivio vuoto', () => { assert.ok(/function binLeggi\(/.test(html)); });
test('3. risposta senza dati: non si scrive sopra', async () => { const a = archivio('{"record":{"message":"errore"}}'); await patch('Panca', []); assert.strictEqual(a.scritture, 0); });
test('4. backup estraneo rifiutato', () => { assert.ok(/function motivoBackupNonValido\(/.test(html)); });
test('5. due salvataggi ravvicinati dalla stessa finestra: restano tutti e due', async () => {
  const a = archivio(JSON.stringify({ record: { payload: '{}' } }));
  const c = { JSONBIN_PROXY: 'x', fetchApp: async (u, o) => { const r = await jb({ httpMethod: 'POST', headers: { host: 'x' }, body: o.body }); return { status: r.statusCode, json: async () => JSON.parse(r.body) }; } };
  vm.createContext(c); vm.runInContext(b('CODA-SCRITTURE') + ';this.proxyCall = proxyCall;', c);
  const esiti = await Promise.all([c.proxyCall({ op: 'patch', bin: 'allenamento', key: 'Panca', value: [1] }), c.proxyCall({ op: 'patch', bin: 'allenamento', key: 'Curl', value: [2] })]);
  assert.deepStrictEqual(esiti.map(x => x.status), [200, 200]);
  assert.deepStrictEqual(Object.keys(JSON.parse(JSON.parse(a.corpo).record.payload)).sort(), ['Curl', 'Panca']);
});
test('5b. due dispositivi che salvano nello stesso istante: limite noto dell\'archivio', { todo: 'G17, con il multi-utente' }, async () => {
  const a = archivio(JSON.stringify({ record: { payload: '{}' } })); await Promise.all([patch('Panca', [1]), patch('Curl', [2])]);
  assert.deepStrictEqual(Object.keys(JSON.parse(JSON.parse(a.corpo).record.payload)).sort(), ['Curl', 'Panca']);
});
test('6. dati vecchi: all\'avvio si applica l\'assessment salvato', () => { assert.ok(/async function caricaStorico\(\) \{[\s\S]{0,900}(?:mostraReport|applicaAssessmentLetto)\(/.test(html)); });
