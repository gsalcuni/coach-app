// Piccoli fix del 24/12/2026: numero decimale spezzato, etichette, limitazioni nelle ricerche, ora di invio in chat.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = (a, z) => html.match(new RegExp('// ' + a + '([\\s\\S]*?)// ' + z))[1];
const ctx = { console: { info() {}, warn() {} } };
vm.createContext(ctx);
vm.runInContext(b('ASSESSMENT-LIB-START', 'ASSESSMENT-LIB-END') + b('RICERCHE-KB-START', 'RICERCHE-KB-END') + b('MEMORIA-START', 'MEMORIA-END') +
  ';this.X={normalizzaElenchi,nomeObiettivo,NOMI_OBIETTIVO,ricercheKnowledge,kbTermini,KB_LIMITAZIONI,aggiungiMessaggioMemoria,memoriaVuota};', ctx);
const X = ctx.X;
const arr = v => JSON.parse(JSON.stringify(v));

test('"0,88." prima di un titolo in grassetto non si spezza (assessment F16-C del 20/12 sera)', () => {
  const t = 'Il rapporto vita/fianchi è 0,88.\n\n**Piano posteriore:** Tendenza alla protrazione.';
  assert.strictEqual(X.normalizzaElenchi(t), t);
  assert.strictEqual(X.normalizzaElenchi('BMI 24,0. **Nota**'), 'BMI 24,0. **Nota**');
  assert.strictEqual(X.normalizzaElenchi('Mobilità toracica5. **Gestione**'), 'Mobilità toracica\n5. **Gestione**', 'il difetto originale resta corretto');
  assert.strictEqual(X.normalizzaElenchi('fine.2. **Seconda** e poi.3. **Terza**'), 'fine.\n2. **Seconda** e poi.\n3. **Terza**');
});

test('obiettivo leggibile per ogni voce del menu, testi corretti', () => {
  const m = html.match(/<select id="p-obiettivo">([\s\S]*?)<\/select>/)[1];
  [...m.matchAll(/<option value="([^"]+)">([^<]+)</g)].forEach(o => assert.strictEqual(X.nomeObiettivo(o[1]), o[2]));
  assert.strictEqual(X.nomeObiettivo(''), 'Ricomposizione corporea');
  assert.ok(html.includes('Di cosa sono fiero oggi') && !html.includes('Cosa sono fiero di oggi'));
  assert.ok(!html.includes('Target calibrato sulla scheda Push/Pull/Total Body'));
});

test('protrusione L5-S1 riconosciuta, e non esclusa quando ci sono 3 rilievi posturali (F16-E)', () => {
  const t = x => arr(X.kbTermini(x, X.KB_LIMITAZIONI));
  assert.deepStrictEqual(t('protrusione L5-S1'), ['lumbar disc protrusion', 'low back pain']);
  assert.deepStrictEqual(t('L4-L5 discopatia'), ['lumbar disc protrusion', 'low back pain']);
  assert.deepStrictEqual(t('ernia L5/S1'), ['lumbar disc herniation', 'low back pain']);
  assert.ok(t('protrusione cervicale C5-C6').includes('cervical disc protrusion') && !t('protrusione cervicale C5-C6').includes('lumbar disc protrusion'));
  assert.deepStrictEqual(t('nessuna protrusione L5-S1'), []);
  assert.deepStrictEqual(t('protrazione delle spalle'), ['shoulder pain'], 'protrazione non è protrusione');
  const r = arr(X.ricercheKnowledge('scheda', { sesso: 'M', eta: 49, obiettivo: 'definizione', livello: 'intermedio', limitazioni: 'protrusione L5-S1' },
    'anteroversione del bacino con iperlordosi lombare e protrazione delle spalle'));
  assert.match(r[1], /^exercise selection with lumbar disc protrusion and low back pain and /);
});

test('memoria della chat: il messaggio dell\'utente ha l\'ora di invio, la risposta la sua', () => {
  const m = X.aggiungiMessaggioMemoria(X.aggiungiMessaggioMemoria(X.memoriaVuota(), 'user', 'ciao', '2026-12-24T09:00:00.000Z'), 'assistant', 'ok');
  assert.strictEqual(m.storico[0].ts, '2026-12-24T09:00:00.000Z');
  assert.notStrictEqual(m.storico[1].ts, m.storico[0].ts);
  assert.ok(html.includes("registraInMemoria(testo, risposta, tsInvio, aggiunte);"));
  assert.ok(html.indexOf('const tsInvio = new Date().toISOString();') < html.indexOf("aggiungiMessaggio('user', testo);"));
});
