// Dieta vegana e spuntini (26/12/2026). La dieta usa lo stesso meccanismo delle allergie: elenco filtrato, controllo del menu, sostituti; ma non è un'allergia.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const V = require('./fixtures/menu_vegani.js');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const ctx = { console: { info() {}, warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC', 'INTEGRATORI'].map(b).join('\n') +
  ';this.X={allergieDi,cibiVietati,alimentiPer,nomiAlimentiAmmessi,vincoloAllergie,indicazioniAllergie,applicaBloccoAllergie,contestoAllergieChat,avvisoAllergeniChat,controllaAllergeni,trovaAllergeni,completaProteine,equilibraOpzioniPasto,sezioneIntegratori,fontiFisseCitate,polveriNelMenu,analizzaOpzione,proteineOpzione,macroPerPasto,calcolaNutrizione,trovaAlimento,alternativeMacro};', ctx);
const X = ctx.X, J = v => JSON.parse(JSON.stringify(v));
const chi = (pref, voci) => X.allergieDi({ preferenze_alimentari: pref || '', allergie: { voci: voci || [], altro: '' } });
const PROFILI = { u82: { sesso: 'M', peso: 82, altezza: 185, eta: 49, giorni: 4, obiettivo: 'definizione' }, d60: { sesso: 'F', peso: 60, altezza: 165, eta: 35, giorni: 3, obiettivo: 'perdita_peso' }, m70: { sesso: 'M', peso: 70, altezza: 178, eta: 28, giorni: 4, obiettivo: 'massa' } };
function dati(id) { const n = X.calcolaNutrizione(Object.assign({ lavoro: 'sedentario', livello: 'intermedio', ritmo: 'graduale' }, PROFILI[id])); return { n, M: { All: X.macroPerPasto(n.allenamento, 'All'), Rip: X.macroPerPasto(n.riposo, 'Rip') } }; }
function opzioni(t, M) {
  let g = null, n = -1; const o = [];
  t.split('\n').forEach(l => {
    if (/^#{1,3}\s/.test(l)) { g = /GIORNO\s+ALLEN/i.test(l) ? 'All' : /GIORNO\s+RIPOSO/i.test(l) ? 'Rip' : null; n = -1; return; }
    if (g && /^\*\*([^*]+?)\s*[—–-]\s*(\d{2,4})\s*kcal\*\*/.test(l.trim())) { n++; return; }
    if (g && /^\s*[-*•]\s+(?!\*)/.test(l) && / \+ /.test(l)) { const r = l.replace(/^\s*[-*•]\s+/, ''), m = M[g][n]; o.push({ g, n, r, k: X.analizzaOpzione(r).totale, tk: m.kcal, p: X.proteineOpzione(r), tp: m.proteine }); }
  });
  return o;
}
const catena = async (t, a, M, chiedi) => X.completaProteine(X.equilibraOpzioniPasto(await X.controllaAllergeni(t, a, chiedi || null)).testo, a, M);

test('dieta vegana: si riconosce, con eccezioni e negazioni', () => {
  ['vegano', 'Vegana', 'dieta vegana, no soia', 'sono vegano e amo la pasta', 'vegano ma mangio miele'].forEach(t => assert.ok(chi(t).vegano, t));
  ['', 'vegetariano', 'non sono vegano', 'quasi vegano', 'vegano ma mangio uova', 'vegana tranne il pesce', 'non mangio carne'].forEach(t => assert.ok(!chi(t).vegano, t));
  assert.ok(chi('').nessuna && chi('vegetariano').nessuna && !chi('vegano').nessuna);
});

test('elenco e richiesta: niente cibi animali, alimenti nuovi solo per i vegani', () => {
  const l = J(X.alimentiPer(chi('vegano')));
  ['tempeh', 'seitan', 'edamame', 'lupini', 'soia ristrutturata secca', 'yogurt di soia', 'proteine di soia in polvere', 'latte di soia', 'tofu'].forEach(k => assert.ok(l.includes(k), k));
  l.forEach(k => { assert.deepStrictEqual(J(X.cibiVietati(k, chi('vegano'))), [], k); assert.ok(X.trovaAlimento(k), k); });
  ['petto di pollo', 'uova', 'miele', 'ricotta magra', 'salmone'].forEach(k => assert.ok(!l.includes(k), k));
  [chi(''), chi('vegetariano'), chi('', ['latte', 'uova'])].forEach(a => assert.ok(!X.alimentiPer(a).some(k => /tempeh|seitan|edamame|lupini|ristrutturata/.test(k))));
  assert.match(X.vincoloAllergie(chi('vegano')), /^DIETA VEGANA \(vincolo\)[^A]*$/); assert.match(X.vincoloAllergie(chi('vegano', ['glutine'])), /DIETA VEGANA[\s\S]*ALLERGIE E INTOLLERANZE DICHIARATE[\s\S]*glutine/);
  assert.match(X.indicazioniAllergie(chi('vegano')), /Pranzo e cena: seitan 26, tempeh 20, soia ristrutturata secca 51/);
  assert.ok(!/seitan/.test(X.indicazioniAllergie(chi('vegano', ['glutine']))), 'il seitan è glutine'); assert.ok(!/tempeh|tofu|soia/.test(X.indicazioniAllergie(chi('vegano', ['soia'])).split('FONTI')[1]));
});

test('riconoscimento dei cibi animali: le versioni vegetali passano', () => {
  const a = chi('vegano');
  ['petto di pollo', 'bresaola', 'tonno al naturale', 'yogurt greco 0%', 'parmigiano', 'uova 2', 'miele', 'fiocchi di latte', 'burro'].forEach(t => assert.ok(X.cibiVietati(t, a).length, t));
  ['latte di soia', "latte d'avena", 'yogurt di soia', "burro d'arachidi", 'burger vegetale', 'affettato vegetale', 'maionese vegana', 'pesche', 'legumi', 'granola'].forEach(t => assert.deepStrictEqual(J(X.cibiVietati(t, a)), [], t));
});

test('tre profili vegani: kcal entro l\'8%, proteine, nessun cibo animale, anche se il modello sbaglia', async () => {
  for (const id of Object.keys(PROFILI)) {
    const { n, M } = dati(id), a = chi('vegano'), t = V.testo(id, n, M);
    for (const [nome, m] of [['giusto', t], ['con cibi animali', V.errori(t)]]) {
      const y = await catena(m, a, M), o = opzioni(y, M);
      assert.strictEqual(o.length, 30, id + nome);
      assert.deepStrictEqual(J(X.trovaAllergeni(y, a)), [], id + ' ' + nome);
      assert.strictEqual(o.filter(x => Math.abs(x.k - x.tk) / x.tk > 0.08).length, 0, id + ' kcal ' + nome);
      assert.ok(o.filter(x => x.p < 0.75 * x.tp).length <= 2, id + ' proteine ' + nome);
      ['All', 'Rip'].forEach(g => {
        const gg = [0, 1, 2, 3, 4].map(k => o.filter(x => x.g === g && x.n === k));
        const p = gg.reduce((s, v) => s + v.reduce((q, x) => q + x.p, 0) / v.length, 0);
        assert.ok(p >= 1.6 * PROFILI[id].peso, id + ' ' + g + ': almeno 1,6 g/kg (Hevia-Larraín 2021), sono ' + Math.round(p));
        assert.ok(![1, 3, 0].every(k => gg[k].every(x => /polvere/i.test(x.r))), 'mai obbligati a tre porzioni di polvere');
      });
      o.forEach(x => { const q = /polvere (\d+)/i.exec(x.r); if (q) assert.ok(+q[1] >= 10 && +q[1] <= 25 && ![2, 4].includes(x.n), x.r); });
    }
  }
});

test('non è un\'allergia: niente riquadro e niente avvisi in chat; Supplementazione senza latte e uovo, con la B12', () => {
  const a = chi('vegano'), t = '## 1) TIMING\n\ntesto\n';
  assert.strictEqual(X.applicaBloccoAllergie(t, a), t);
  assert.strictEqual(X.avvisoAllergeniChat('Prova pollo e yogurt.', a), ''); assert.strictEqual(X.contestoAllergieChat({ preferenze_alimentari: 'vegano' }), ' Preferenze alimentari: vegano.');
  assert.match(X.avvisoAllergeniChat('Prova pane e pollo.', chi('vegano', ['glutine'])), /hai dichiarato glutine\. Qui sopra compaiono: pane\. /);
  const s = X.sezioneIntegratori({ obiettivo: 'definizione', peso: 82, eta: 49, preferenze_alimentari: 'vegano' }, 180);
  assert.match(s, /la prima scelta è la soia/); assert.ok(!/siero di latte, caseina o uovo|salmone, sgombro/.test(s));
  assert.match(s, /\*\*Vitamina B12\*\*\n- Con una dieta vegana serve una fonte affidabile[^\n]*\(Agnoli 2017[^\n]*medico o a un dietista/);
  assert.ok(X.fontiFisseCitate(s).some(f => /Agnoli 2017/.test(f.nome)));
  assert.ok(!/B12|Allergie e intolleranze \(\)/.test(X.sezioneIntegratori({ obiettivo: 'definizione', peso: 82, eta: 49 }, 180)) && !/Allergie e intolleranze \(/.test(s));
});

test('spuntini: almeno 12 g di carboidrati in ogni profilo, totali del giorno invariati', () => {
  const r = dati('u82').M.Rip[1]; assert.deepStrictEqual([r.kcal, r.proteine, r.carbs, r.grassi], [204, 18, 20, 6], 'prima erano 163 kcal e 6 g di carboidrati');
  let n = 0;
  ['M', 'F'].forEach(sesso => [50, 60, 70, 82, 95, 110].forEach(peso => [25, 49, 65].forEach(eta => ['sedentario', 'in_piedi', 'fisico'].forEach(lavoro => [2, 4, 6].forEach(giorni => ['perdita_peso', 'definizione', 'ricomposizione', 'massa', 'performance'].forEach(obiettivo => {
    const c = X.calcolaNutrizione({ sesso, peso, altezza: sesso === 'M' ? 178 : 165, eta, lavoro, giorni, obiettivo, livello: 'intermedio', ritmo: 'graduale' }); if (!c.ok) return;
    [['allenamento', 'All'], ['riposo', 'Rip']].forEach(([g, t]) => {
      const m = X.macroPerPasto(c[g], t), s = k => m.reduce((a, x) => a + x[k], 0); n++;
      assert.strictEqual(s('kcal'), c[g].kcal); assert.strictEqual(s('carbs'), c[g].carbs); assert.ok(Math.abs(s('proteine') - c[g].proteine) <= 2 && Math.abs(s('grassi') - c[g].grassi) <= 2);
      assert.ok(Math.min(m[1].carbs, m[3].carbs) >= 12, [sesso, peso, eta, lavoro, giorni, obiettivo, t, m[1].carbs].join(' '));
    });
  }))))));
  assert.ok(n > 2000);
});

test('scheda Nutrizione: alternative dei macronutrienti senza cibi animali e con le fonti vegetali', () => {
  const c = {}; vm.createContext(c); vm.runInContext(html.slice(html.indexOf('const ALIMENTI = {'), html.indexOf('const CATEGORIE')) + ';this.A=ALIMENTI;', c);
  const n = cat => J(X.alternativeMacro(c.A[cat], chi('vegano'), cat).map(x => x.nome));
  assert.deepStrictEqual(n('proteine'), ['Seitan', 'Tempeh', 'Tofu', 'Soia ristrutturata secca', 'Lupini', 'Edamame', 'Proteine di soia (polvere)', 'Ceci (cotti)', 'Lenticchie (cotte)']);
  assert.ok(!n('carboidrati').includes('Miele') && !n('grassi').some(x => /parmigiano|formaggio/i.test(x)) && n('grassi').length >= 5);
  assert.ok(!J(X.alternativeMacro(c.A.proteine, chi('vegano', ['soia', 'glutine']), 'proteine')).some(x => /seitan|tofu|tempeh|soia|edamame/i.test(x.nome)));
  assert.strictEqual(X.alternativeMacro(c.A.proteine, chi('vegetariano'), 'proteine'), c.A.proteine);
});

test('richiesta del menu: kcal, carboidrati, proteine e grassi di ogni pasto, con la stessa ripartizione dell\'app', () => {
  assert.match(html, /Grassi indicativi per pasto: allenamento \$\{_grassiPasti\(_nut\.allenamento, 'All'\)\}; riposo \$\{_grassiPasti\(_nut\.riposo, 'Rip'\)\}: conta anche quelli già contenuti negli altri alimenti/);
  assert.match(html, /const _grassiPasti = function \(g, tipo\) \{ return macroPerPasto\(g, tipo\)/);
});
