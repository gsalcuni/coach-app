// Nota tecnica nel riquadro "Come si esegue" (26/12/2026): solo visualizzazione, la lettura del piano non cambia.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(html.match(/\/\/ PRESC-START([\s\S]*?)\/\/ PRESC-END/)[1] + ';this.X={passiNota,estraiPrescrizioni};', ctx);
const X = ctx.X, F = __dirname + '/fixtures/';
const testi = function (r) { return Array.from(r.passi).map(function (x) { return x.testo; }); };

test('un punto per indicazione, momento a parte', () => {
  const r = X.passiNota("Affondo basso, ginocchio posteriore a terra; porta il bacino leggermente avanti — Dopo l'allenamento");
  assert.deepStrictEqual(testi(r), ['Affondo basso, ginocchio posteriore a terra', 'Porta il bacino leggermente avanti']);
  assert.strictEqual(r.quando, "Dopo l'allenamento"); assert.strictEqual(r.avviso, false);
});
test("l'avviso resta intero, separato e riconoscibile anche a esercizio chiuso", () => {
  const A = '⚠ Da valutare con un medico specialista prima di eseguire';
  const r = X.passiNota('Schiena neutra; scendi piano ' + A);
  assert.deepStrictEqual(testi(r), ['Schiena neutra', 'Scendi piano', A]); assert.strictEqual(r.avviso, true); assert.strictEqual(r.passi[2].avviso, true);
  assert.deepStrictEqual(testi(X.passiNota(A)), [A]);
});
test('nota vuota, senza punti e virgola, punto e virgola tra parentesi, solo momento', () => {
  assert.strictEqual(X.passiNota('').passi.length, 0); assert.strictEqual(X.passiNota(undefined).passi.length, 0);
  assert.deepStrictEqual(testi(X.passiNota('Lombare a terra')), ['Lombare a terra']);
  assert.deepStrictEqual(testi(X.passiNota('Presa media (gomiti stretti; polsi neutri); spingi')), ['Presa media (gomiti stretti; polsi neutri)', 'Spingi']);
  const q = X.passiNota("Prima dell'allenamento"); assert.strictEqual(q.passi.length, 0); assert.strictEqual(q.quando, "Prima dell'allenamento");
});
test('nei piani veri nessuna parola della nota si perde', () => {
  const parole = function (t) { return t.toLowerCase().replace(/[;—–.\-]/g, ' ').split(/\s+/).filter(Boolean).join(' '); };
  let n = 0;
  fs.readdirSync(F).filter(function (f) { return /^piano_allenamento/.test(f); }).forEach(function (f) {
    const P = X.estraiPrescrizioni(fs.readFileSync(F + f, 'utf8'));
    Object.keys(P).forEach(function (s) { Object.keys(P[s]).forEach(function (e) {
      const nota = P[s][e].note; if (!nota) return; n++;
      const r = X.passiNota(nota);
      assert.strictEqual(parole(testi(r).join(' ') + ' ' + r.quando), parole(nota), f + ' ' + e);
    }); });
  });
  assert.ok(n > 100, 'note provate: ' + n);
});
test('a schermo la nota sta solo nel riquadro; accanto alle serie resta il richiamo dell\'avviso', () => {
  assert.ok(!/class="es-nota"/.test(html)); assert.ok(html.includes('es-avviso-breve')); assert.ok(html.includes('Come si esegue'));
});
