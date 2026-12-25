// Difetti 5 e 8 (25/12/2026): cena a riposo al 40% dei carboidrati contro "ridotti la sera"; abductor machine non contata.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const c = { console }; vm.createContext(c);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('INDICI') + b('NUTRI-CALC') + ';this.X={calcolaNutrizione,macroPerPasto,volumePerGruppo,gruppoEsercizio,datiCalcolatiChat};', c);
const X = c.X, E = { sesso: 'M', peso: 82, altezza: 185, eta: 49, lavoro: 'sedentario', livello: 'intermedio', giorni: 4, durata: 45, obiettivo: 'definizione' };

test('F16-E: cena a riposo 30% e meno che in allenamento, totali del giorno identici', () => {
  const n = X.calcolaNutrizione(E), a = X.macroPerPasto(n.allenamento, 'All'), r = X.macroPerPasto(n.riposo, 'Rip');
  assert.deepStrictEqual([n.allenamento.kcal, n.riposo.kcal, n.allenamento.carbs, n.riposo.carbs], [2390, 2040, 269, 164]);
  assert.ok(r[4].carbs / 164 < 0.32 && r[4].carbs < a[4].carbs, r[4].carbs + ' / ' + a[4].carbs);
  assert.match(X.datiCalcolatiChat('', E), new RegExp('Cena ' + r[4].kcal + ' kcal e circa 50 g di proteine, ' + r[4].carbs + ' g di carboidrati'));
});

test('tutti i profili: somma esatta, nessun pasto negativo (0 g solo in spuntini di profili estremi), kcal e macro dello stesso pasto tornano, a riposo la cena ha sempre meno carboidrati del pranzo', () => {
  let n = 0;
  for (const sesso of 'MF') for (const peso of [45, 62, 82, 120]) for (const altezza of [150, 170, 195]) for (const eta of [18, 49, 78]) for (const lavoro of ['sedentario', 'fisico']) for (const giorni of [2, 4, 6]) for (const obiettivo of ['ricomposizione', 'massa', 'definizione', 'perdita_peso', 'performance']) for (const ritmo of ['graduale', 'moderato']) {
    const v = X.calcolaNutrizione({ sesso, peso, altezza, eta, lavoro, giorni, durata: 60, obiettivo, livello: 'intermedio', ritmo }); if (!v.ok) continue;
    const k = [['All', v.allenamento], ['Rip', v.riposo]].map(([t, g]) => { const m = X.macroPerPasto(g, t); n++;
      assert.strictEqual(m.reduce((s, x) => s + x.carbs, 0), g.carbs); assert.strictEqual(m.reduce((s, x) => s + x.kcal, 0), g.kcal);
      m.forEach(x => { assert.ok(x.carbs >= 0); assert.ok(Math.abs(4 * x.proteine + 4 * x.carbs + 9 * x.grassi - x.kcal) <= 20, JSON.stringify(x)); }); return m; });
    assert.ok(k[1][4].carbs < k[1][2].carbs, 'cena ' + k[1][4].carbs + ', pranzo ' + k[1][2].carbs);
  }
  assert.ok(n > 8000);
});

test('abductor machine conta per posteriori e glutei; gli altri gruppi non cambiano', () => {
  const t = fs.readFileSync(__dirname + '/fixtures/piano_allenamento_25dic_f16e45.txt', 'utf8');
  assert.deepStrictEqual(Object.assign({}, X.volumePerGruppo(t).serie), { petto: 7, schiena: 7, spalle: 6, quadricipiti: 5, 'posteriori e glutei': 8, braccia: 6 });
  assert.strictEqual(X.gruppoEsercizio('Adductor machine'), null);
});
