// Test della funzione unica di calcolo dei target (voce 25, Master Document 9.7.1).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const m = html.match(/\/\/ NUTRI-CALC-START([\s\S]*?)\/\/ NUTRI-CALC-END/);
assert.ok(m, 'marcatori NUTRI-CALC non trovati');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(m[1] + ';this.calc=calcolaNutrizione;this.fatt=fattoreAttivita;', ctx);
const calc = (p) => ctx.calc(p);

const UOMO = { sesso: 'M', peso: 82, altezza: 185, eta: 49, lavoro: 'sedentario', giorni: 3, obiettivo: 'ricomposizione', livello: 'intermedio' };
const DONNA = { sesso: 'F', peso: 65, altezza: 165, eta: 35, lavoro: 'sedentario', giorni: 3, obiettivo: 'perdita_peso', livello: 'principiante', ritmo: 'graduale' };

test('regressione: uomo 49a 82kg 185cm, sedentario, 3 sedute, ricomposizione = 2791 / 2441 (come prima)', () => {
  const r = calc(UOMO);
  assert.ok(r.ok);
  assert.strictEqual(r.allenamento.kcal, 2791);
  assert.strictEqual(r.riposo.kcal, 2441);
  assert.strictEqual(r.allenamento.proteine, 180);   // 2,2 g/kg: Ricomposizione è in deficit (-100 kcal)
  assert.strictEqual(r.allenamento.grassi, 66);
  assert.strictEqual(r.riposo.grassi, 74);
  assert.strictEqual(r.allenamento.carbs, Math.round((2791 - 180 * 4 - 66 * 9) / 4));
});

test('esempio donna del Master Document: 1345 / 2085 / delta -358 / 1928 / 1578 / P 143', () => {
  const r = calc(DONNA);
  assert.strictEqual(r.bmr, 1345);
  assert.strictEqual(r.mantenimento, 2085);
  assert.strictEqual(r.delta, -358);
  assert.strictEqual(r.allenamento.kcal, 1928);
  assert.strictEqual(r.riposo.kcal, 1578);
  assert.strictEqual(r.allenamento.proteine, 143);
  assert.strictEqual(r.allenamento.grassi, 52);
  assert.strictEqual(r.allenamento.carbs, 222);
});

test('donna a riposo: carboidrati portati a 130 g riducendo i grassi (54 g)', () => {
  const r = calc(DONNA);
  assert.strictEqual(r.riposo.carbs, 130);
  assert.strictEqual(r.riposo.grassi, 54);
  assert.ok(r.avvisi.includes('grassi_ridotti_per_carbo'));
});

test('la media settimanale resta uguale per ogni numero di sedute (2-6)', () => {
  for (let n = 2; n <= 6; n++) {
    const r = calc(Object.assign({}, UOMO, { giorni: n, obiettivo: 'performance' }));
    const media = (r.allenamento.kcal * n + r.riposo.kcal * (7 - n)) / 7;
    assert.ok(Math.abs(media - r.mantenimento) < 1.5, 'n=' + n + ' media ' + media + ' mant ' + r.mantenimento);
    assert.ok(Math.abs((r.allenamento.kcal - r.riposo.kcal) - 350) <= 1);
  }
});

test('sesso: la donna ha 166 kcal di BMR in meno a parità di dati', () => {
  const a = calc(Object.assign({}, UOMO, { sesso: 'M' })), b = calc(Object.assign({}, UOMO, { sesso: 'F' }));
  assert.ok(Math.abs((a.bmr - b.bmr) - 166) <= 1);
});

test('fattore di attività: tabella lavoro x giorni', () => {
  assert.strictEqual(ctx.fatt('sedentario', 2), 1.45);
  assert.strictEqual(ctx.fatt('sedentario', 3), 1.55);
  assert.strictEqual(ctx.fatt('sedentario', 4), 1.55);
  assert.strictEqual(ctx.fatt('sedentario', 5), 1.65);
  assert.strictEqual(ctx.fatt('in_piedi', 3), 1.70);
  assert.strictEqual(ctx.fatt('fisico', 6), 1.99);
});

test('obiettivi: performance = mantenimento; massa +10% principiante, +5% intermedio', () => {
  assert.strictEqual(calc(Object.assign({}, UOMO, { obiettivo: 'performance' })).delta, 0);
  const mp = calc(Object.assign({}, UOMO, { obiettivo: 'massa', livello: 'principiante' }));
  const mi = calc(Object.assign({}, UOMO, { obiettivo: 'massa', livello: 'intermedio' }));
  assert.ok(Math.abs(mp.delta / mp.mantenimento - 0.10) < 0.001);
  assert.ok(Math.abs(mi.delta / mi.mantenimento - 0.05) < 0.001);
});

test('ritmo moderato (0,75%) ammesso solo con BMI >= 25', () => {
  const sano = calc(Object.assign({}, DONNA, { ritmo: 'moderato' }));          // BMI 23,9
  assert.ok(sano.avvisi.includes('ritmo_moderato_non_ammesso'));
  assert.strictEqual(sano.delta, -358);
  const sovrappeso = calc(Object.assign({}, DONNA, { peso: 70, lavoro: 'in_piedi', ritmo: 'moderato' })); // BMI 25,7
  assert.ok(!sovrappeso.avvisi.includes('ritmo_moderato_non_ammesso'));
  assert.ok(Math.abs(sovrappeso.delta + 70 * 0.0075 * 7700 / 7) < 1.5, String(sovrappeso.delta));
});

test('limiti di sicurezza: riposo mai sotto il BMR e deficit mai oltre il 25%', () => {
  for (const n of [2, 3, 4, 5, 6]) {
    const r = calc({ sesso: 'F', peso: 120, altezza: 160, eta: 40, lavoro: 'sedentario', giorni: n, obiettivo: 'definizione', ritmo: 'moderato', livello: 'principiante' });
    assert.ok(r.riposo.kcal >= r.bmr - 1, 'n=' + n + ' riposo ' + r.riposo.kcal + ' bmr ' + r.bmr);
    assert.ok(-r.delta <= r.mantenimento * 0.25 + 1);
  }
});

test('proteine: 2,2 g/kg in qualsiasi deficit calorico (anche Ricomposizione) e in peri/post-menopausa; sempre peso reale', () => {
  assert.strictEqual(calc(DONNA).allenamento.proteine, 143);
  assert.strictEqual(calc(Object.assign({}, DONNA, { obiettivo: 'performance' })).allenamento.proteine, 130);
  assert.strictEqual(calc(Object.assign({}, DONNA, { obiettivo: 'performance', faseVita: 'menopausa' })).allenamento.proteine, 143);
  assert.strictEqual(calc(Object.assign({}, UOMO, { peso: 110, obiettivo: 'performance' })).allenamento.proteine, 220);
});

test('carboidrati mai sotto 130 g e grassi mai sotto il 20% delle kcal', () => {
  for (const peso of [55, 65, 80, 100]) for (const n of [2, 3, 5, 6]) {
    const r = calc({ sesso: 'F', peso, altezza: 160, eta: 45, lavoro: 'sedentario', giorni: n, obiettivo: 'perdita_peso', ritmo: 'moderato', livello: 'principiante' });
    for (const g of [r.allenamento, r.riposo]) {
      assert.ok(g.carbs >= 129, 'carbs ' + g.carbs);
      assert.ok(g.grassi * 9 >= g.kcal * 0.2 - 10, 'grassi ' + g.grassi + ' su ' + g.kcal);
    }
  }
});

test('blocco minorenni e dati mancanti', () => {
  assert.strictEqual(calc(Object.assign({}, UOMO, { eta: 17 })).errore, 'minorenne');
  assert.strictEqual(calc(Object.assign({}, UOMO, { eta: 18 })).ok, true);
  assert.strictEqual(calc(Object.assign({}, UOMO, { peso: 0 })).errore, 'dati_mancanti');
  assert.strictEqual(calc(null).ok, false);
});

test('assessment vecchio senza campi nuovi: valori storici + segnalazione', () => {
  const r = calc({ peso: 82, altezza: 185, eta: 49, obiettivo: 'ricomposizione' });
  assert.ok(r.ok);
  assert.strictEqual(r.allenamento.kcal, 2791);
  assert.strictEqual(r.riposo.kcal, 2441);
  for (const c of ['sesso', 'lavoro', 'giorni']) assert.ok(r.fallback.includes(c), c);
});

test('index.html non contiene più la formula duplicata (x 1.55 / +5 fisso)', () => {
  assert.ok(!/bmr \* 1\.55/.test(html));
  assert.ok(!/- 5 \* eta \+ 5;/.test(html.replace(m[0], '')));
  assert.ok(!html.includes('function calcolaTDEE'));
});
