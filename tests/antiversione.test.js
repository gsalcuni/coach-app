// Difetto 11 (25/12/2026): il modello scrive anche "antiversione del bacino"; il codice conosceva solo "anteroversione".
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const c = { console: { info() {}, warn() {} } }; vm.createContext(c);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + ';this.f=bisognoPosturale;', c);

test('antiversione e anteroversione del bacino danno lo stesso bisogno posturale', () => {
  ['Antiversione del bacino', 'Lieve antiversione pelvica', 'Anteroversione del bacino', 'Iperlordosi lombare'].forEach(t => assert.strictEqual(c.f(t).iperlordosi, true, t));
});

test('l\'antiversione del femore è un\'altra cosa e non conta', () => {
  ['Antiversione femorale', 'Antiversione del femore', 'antiversione del collo femorale', 'Postura neutra', ''].forEach(t => assert.strictEqual(c.f(t).iperlordosi, false, t));
});

test('anche la ricerca nella knowledge traduce il sinonimo', () => {
  const m = /\[(\/anteroversion.*?\/), 'anterior pelvic tilt'\]/.exec(html); assert.ok(m);
  const re = vm.runInNewContext(m[1]);
  assert.ok(re.test('antiversione del bacino') && re.test('anteroversione del bacino')); assert.ok(!re.test('antiversione femorale'));
});
