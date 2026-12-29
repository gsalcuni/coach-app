// Pacchetto testi dei documenti (29/12/2026)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'COACH-REGOLE'].map(b).join('\n') + ';Object.assign(this, { togliNessoPosturaDisco, togliIstruzioniVisibili, togliEsamiNonEseguiti, REGOLA_ESAMI });', X);

test('postura e disco: il nesso che rimanda alla frase precedente si toglie, la diagnosi dichiarata resta altrove', () => {
  const t = 'Si osserva iperlordosi lombare con anteroversione del bacino. La protrusione L5-S1 è coerente con questo pattern. Il core va rinforzato.';
  assert.strictEqual(X.togliNessoPosturaDisco(t), 'Si osserva iperlordosi lombare con anteroversione del bacino. Il core va rinforzato.');
  const ok = 'Hai dichiarato una protrusione L5-S1. Per questo il piano evita lo stacco da terra.';
  assert.strictEqual(X.togliNessoPosturaDisco(ok), ok);
});
test('istruzioni e calcoli interni non restano nei documenti', () => {
  assert.strictEqual(X.togliIstruzioniVisibili('Volume totale contenuto (4+3+3+3+3 = 16 serie) per seduta.'), 'Volume totale contenuto per seduta.');
  assert.strictEqual(X.togliIstruzioniVisibili('La leg extension ha un avviso previsto dalla regola sulle limitazioni fisiche. Il resto è libero.'), 'Il resto è libero.');
  assert.strictEqual(X.togliIstruzioniVisibili('Condisci a crudo. Sottrai mentalmente quella quota prima di aggiungere olio. Pesa a crudo.'), 'Condisci a crudo. Pesa a crudo.');
  assert.strictEqual(X.togliIstruzioniVisibili('- **Olio EVO:** i grassi indicati includono quelli già presenti negli alimenti (salmone, noci): sottrai mentalmente quella quota prima di aggiungere olio.'), '- **Olio EVO:** i grassi indicati includono quelli già presenti negli alimenti (salmone, noci).');
  assert.strictEqual(X.togliIstruzioniVisibili('## RAZIONALE\n*(4+3+3+3+3 = 16 serie)*\nTesto.'), '## RAZIONALE\nTesto.');
  assert.strictEqual(X.togliIstruzioniVisibili('- - Proteine di soia in polvere\n- Creatina'), '- Proteine di soia in polvere\n- Creatina');
  const pulito = '| 1 | Panca | 3x8 (2+1 di riscaldamento) | nota |\n- Riso 80 g + pollo 150 g';
  assert.strictEqual(X.togliIstruzioniVisibili(pulito), pulito);
});
test('esami mai fatti: la classificazione non è "ottenuta tramite BIA"', () => {
  assert.strictEqual(X.togliEsamiNonEseguiti('La classificazione somatotipica ottenuta tramite BIA indica un ecto-mesomorfo.'), 'La classificazione somatotipica ottenuta da foto e misure dichiarate indica un ecto-mesomorfo.');
  assert.strictEqual(X.togliEsamiNonEseguiti('Somatotipo stimato dai parametri BIA.'), 'Somatotipo stimato da foto e misure dichiarate.');
  const ok = 'Per una stima precisa servirebbe una BIA.'; assert.strictEqual(X.togliEsamiNonEseguiti(ok), ok);
  assert.match(X.REGOLA_ESAMI, /Non attribuire nessun dato a esami non eseguiti/);
  assert.ok(html.includes("(typeof REGOLA_POSTURA_DISCO === 'string' ? REGOLA_POSTURA_DISCO + '\\n' : '') + REGOLA_ESAMI;"));
});
