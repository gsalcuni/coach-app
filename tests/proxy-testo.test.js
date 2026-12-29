// Lettere accentate divise tra due pezzi della risposta e risposte interrotte (29/12/2026)
const test = require('node:test');
const assert = require('node:assert');
const https = require('https');
const { EventEmitter } = require('events');
process.env.JSONBIN_KEY = 'x'; process.env.BIN_ALLENAMENTO = 'a'.repeat(24); process.env.ANTHROPIC_API_KEY = 'x';
delete process.env.PINECONE_API_KEY;
// risponde con i byte dati, spezzati nei punti indicati
function rispondi(testo, tagli) {
  const inviati = [];
  https.request = (o, cb) => {
    const r = new EventEmitter(); let corpo = '';
    r.write = x => { corpo += x; };
    r.end = () => {
      inviati.push({ metodo: o.method, corpo });
      const s = new EventEmitter(); s.statusCode = 200; cb(s);
      const b = Buffer.from(o.method === 'PUT' ? '{}' : testo); let da = 0;
      (tagli === 'tutti' ? [...b.keys()].slice(1) : tagli || []).concat([b.length]).forEach(t => { s.emit('data', b.subarray(da, t)); da = t; });
      s.emit('end');
    };
    return r;
  };
  return inviati;
}
const jb = require('../netlify/functions/jsonbin-proxy.js').handler, cl = require('../netlify/functions/claude-proxy.js').handler;
const chiama = (h, b) => h({ httpMethod: 'POST', headers: { host: 'x' }, body: JSON.stringify(b) });
const FRASE = 'può rallentare, più 5 kg — è così ✓ 💪';

test('jsonbin-proxy: testo intatto con la risposta tagliata a ogni byte, in lettura e nel salvataggio parziale', async () => {
  const doc = JSON.stringify({ record: { payload: JSON.stringify({ nota: FRASE }) } });
  rispondi(doc, 'tutti');
  assert.strictEqual(JSON.parse(JSON.parse((await chiama(jb, { op: 'get', bin: 'allenamento' })).body).payload).nota, FRASE);
  const inviati = rispondi(doc, 'tutti');
  assert.strictEqual((await chiama(jb, { op: 'patch', bin: 'allenamento', key: 'Panca', value: [] })).statusCode, 200);
  assert.strictEqual(JSON.parse(JSON.parse(inviati.find(x => x.metodo === 'PUT').corpo).payload).nota, FRASE);
});
test('claude-proxy: testo intatto con la risposta tagliata a ogni byte', async () => {
  rispondi(JSON.stringify({ content: [{ type: 'text', text: FRASE }], stop_reason: 'end_turn' }), 'tutti');
  const r = await chiama(cl, { model: 'm', max_tokens: 10, useRAG: false, messages: [{ role: 'user', content: 'ciao' }] });
  assert.strictEqual(JSON.parse(r.body).content[0].text, FRASE);
});
