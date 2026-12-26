// Sostituti e fonti di proteine per allergie e intolleranze (26/12/2026): una sola tabella per la richiesta al modello e per il controllo dopo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const ctx = { console: { info() {}, warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC', 'INTEGRATORI'].map(b).join('\n') +
  ';this.X={ALLERGENI,SOSTITUTI,FONTI_PROTEINE,PORZIONE_MAX,POLVERI,allergieDi,cibiVietati,alimentiPer,nomiAlimentiAmmessi,trovaAlimento,controllaAllergeni,completaProteine,equilibraOpzioniPasto,sostituisciOpzione,completaOpzione,menoUova,indicazioniAllergie,bloccoAllergie,polveriNelMenu,evitatiPerPreferenza,analizzaOpzione,proteineOpzione,macroPerPasto,interpretaAllergieLibere,alternativeMacro};', ctx);
const X = ctx.X, J = v => JSON.parse(JSON.stringify(v));
const al = (voci, altro, pref) => X.allergieDi({ allergie: { voci: voci || [], altro: altro || '' }, preferenze_alimentari: pref || '' });
const FX = __dirname + '/fixtures/';
const giorno = (kcal, proteine) => ({ kcal, proteine, grassi: 70, carbs: Math.round((kcal - proteine * 4 - 630) / 4) });
const MENU = fs.readdirSync(FX).filter(f => /^piano_nutriz.*\.txt$/.test(f)).map(f => {
  const t = fs.readFileSync(FX + f, 'utf8').split('\n## SUPPL')[0].split('## FONTI CONSULTATE')[0];
  const p = +/protein\w*[^\d]{0,30}(\d{2,3})\s*g/i.exec(t)[1], k = {};
  [...t.matchAll(/GIORNO\s+(ALLENAMENTO|RIPOSO)[^\n]*?(\d{4})\s*kcal/gi)].forEach(m => { k[/all/i.test(m[1]) ? 'All' : 'Rip'] = +m[2]; });
  return { f, t, macro: { All: X.macroPerPasto(giorno(k.All, p), 'All'), Rip: X.macroPerPasto(giorno(k.Rip, p), 'Rip') } };
});
function opzioni(m, t) {
  let g = null, n = -1, kcal = 0; const o = [];
  t.split('\n').forEach(l => {
    if (/^#{1,3}\s/.test(l)) { g = /GIORNO\s+ALLEN/i.test(l) ? 'All' : /GIORNO\s+RIPOSO/i.test(l) ? 'Rip' : null; n = -1; return; }
    const h = /^\*\*([^*]+?)\s*[—–-]\s*(\d{2,4})\s*kcal\*\*/.exec(l.trim());
    if (g && h) { n++; kcal = +h[2]; return; }
    if (g && /^\s*[-*•]\s+(?!\*)/.test(l) && / \+ /.test(l)) { const r = l.replace(/^\s*[-*•]\s+/, ''); o.push({ g, n, r, kcal, tot: X.analizzaOpzione(r).totale, p: X.proteineOpzione(r), pt: m.macro[g][n].proteine }); }
  });
  return o;
}
const catena = async (m, a, chiedi) => X.completaProteine(X.equilibraOpzioniPasto(await X.controllaAllergeni(m.t, a, chiedi || null)).testo, a, m.macro);
const scarse = o => o.filter(x => x.p < 0.75 * x.pt).length;

test('tabella: ogni sostituto e ogni fonte di proteine esiste, con kcal e proteine', () => {
  const nomi = [].concat(...Object.values(X.FONTI_PROTEINE), ...X.SOSTITUTI.map(s => s.di.concat(Array.isArray(s.con) ? s.con : [].concat(...Object.values(s.con)))), Object.keys(X.PORZIONE_MAX), X.POLVERI);
  new Set(nomi).forEach(k => { const a = X.trovaAlimento(k); assert.ok(a && a.k === k, k); assert.ok(a.p != null, k); });
  const coperti = [].concat(...X.SOSTITUTI.map(s => J(s.di)));
  X.nomiAlimentiAmmessi().forEach(k => assert.ok(coperti.includes(k), 'nessun sostituto per ' + k));
  assert.strictEqual(X.trovaAlimento("latte d'avena").kc, 48); assert.strictEqual(X.trovaAlimento('bevanda di riso').kc, 47); assert.strictEqual(X.trovaAlimento('latte di mandorla').kc, 15);
  assert.strictEqual(X.trovaAlimento("fiocchi d'avena").kc, 379); assert.strictEqual(X.trovaAlimento('pasta di mais').k, 'pasta senza glutine'); assert.strictEqual(X.trovaAlimento('piselli').kc, 81);
});

test('proteine per tutti, anche senza allergie: si correggono solo le opzioni povere, sulle stesse kcal', () => {
  const n = al(); let prima = 0, dopo = 0, cambiate = 0;
  MENU.forEach(m => {
    const e = X.equilibraOpzioniPasto(m.t).testo, a = opzioni(m, e), y = X.completaProteine(e, n, m.macro), o = opzioni(m, y);
    assert.strictEqual(o.length, a.length); prima += scarse(a); dopo += scarse(o);
    o.forEach((x, i) => {
      if (x.r === a[i].r) return;
      cambiate++;
      assert.ok(a[i].p < 0.75 * a[i].pt, 'non si tocca un\'opzione già giusta: ' + a[i].r);
      assert.ok(x.p > a[i].p, x.r);
      assert.ok(Math.abs(x.tot - x.kcal) <= Math.max(Math.abs(a[i].tot - x.kcal), x.kcal * 0.08) + 1, 'kcal del pasto: ' + x.r);
      assert.ok(!/polvere/i.test(x.r), 'niente polveri a chi può usare latte e uova');
      [...x.r.matchAll(/(pane \w+|riso \w+|pasta\w*|avena|salmone) (\d+) ?g/gi)].forEach(q => { const g = +q[2], k = q[1].toLowerCase(); assert.ok(k === 'salmone' ? g <= 200 || a[i].r.includes(q[2]) : g >= (/^pane/.test(k) ? 30 : [2, 4].includes(x.n) ? 40 : 20) || new RegExp(q[1] + ' ' + q[2], 'i').test(a[i].r), x.r); });
    });
    // fuori dalle opzioni dei pasti il testo resta identico
    const senza = t => t.split('\n').filter(l => !/^\s*[-*•]\s+(?!\*).* \+ /.test(l)).join('\n'); assert.strictEqual(senza(y), senza(e));
  });
  assert.ok(cambiate > 0 && dopo <= prima * 0.35, prima + ' -> ' + dopo);
});

test('proteine e preferenze: il codice non aggiunge ciò che la persona non mangia', () => {
  const chiavi = r => J(X.analizzaOpzione(r).componenti.map(c => c.a ? c.a.k : ''));
  ['vegano', 'vegetariano', 'non mangio carne e uova', 'mangio tutto tranne i latticini', 'odio lo yogurt', 'poca carne'].forEach(p => {
    const a = al([], '', p); assert.ok(a.evitati.length, p);
    MENU.forEach(m => { const e = opzioni(m, m.t), o = opzioni(m, X.completaProteine(m.t, a, m.macro)); o.forEach((x, i) => chiavi(x.r).filter(k => !chiavi(e[i].r).includes(k)).forEach(k => assert.ok(!a.evitati.includes(k), p + ': ' + x.r))); });
  });
});

test('senza allergie: nessun cibo in polvere nell\'elenco, richieste senza la parte sulle allergie', () => {
  const n = al();
  assert.strictEqual(X.indicazioniAllergie(n), '');
  assert.ok(!X.nomiAlimentiAmmessi().some(k => /whey|polvere|bevanda|yogurt di soia/.test(k)));
  assert.strictEqual(X.trovaAlimento('whey protein').kc, 359, 'nei menu già scritti si riconosce ancora');
});

test('intolleranza al latte = lattosio; solo l\'allergia toglie tutti i latticini', () => {
  const v = (altro, pref) => J(al([], altro, pref).voci);
  ['intolleranza al latte', 'intolleranza ai latticini', 'intollerante al latte e derivati'].forEach(t => assert.deepStrictEqual(v(t), ['lattosio'], t));
  ['sono intollerante al latte', 'Intollerante ai latticini, non mangio carne'].forEach(t => assert.deepStrictEqual(v('', t), ['lattosio'], t));
  ['latte', 'allergia al latte', 'intollerante alle proteine del latte', 'allergia al latte e intolleranza al lattosio'].forEach(t => assert.deepStrictEqual(v(t), ['latte'], t));
  assert.deepStrictEqual(v('intolleranza a latte, uova'), ['lattosio', 'uova']);
  assert.deepStrictEqual(v('intolleranza al latte di soia'), ['soia']);
  assert.deepStrictEqual(v('', 'non sono intollerante al latte'), []);
});

test('6 menu veri, tutte le voci e le combinazioni difficili, modello che tace: opzioni intere, niente vietati, kcal e proteine', async () => {
  const oggi = MENU.reduce((t, m) => t + scarse(opzioni(m, m.t)), 0);
  const casi = J(X.ALLERGENI.map(a => [a.k])).concat([['glutine', 'lattosio'], ['latte', 'soia'], ['latte', 'uova', 'soia'], ['glutine', 'latte', 'uova', 'soia'], ['latte', 'uova'], ['glutine', 'latte', 'uova']]);
  for (const c of casi) {
    const a = al(c); let tot = 0, poche = 0, fuori = 0;
    for (const m of MENU) {
      const y = await catena(m, a), o = opzioni(m, y);
      assert.strictEqual(o.length, opzioni(m, m.t).length, c + ': nessuna opzione persa in ' + m.f);
      o.forEach(x => {
        assert.deepStrictEqual(J(X.cibiVietati(x.r, a)), [], c + ': ' + x.r);
        if (/polvere/i.test(x.r)) { assert.ok(X.polveriNelMenu(a) && ![2, 4].includes(x.n), 'polveri solo a colazione e spuntini: ' + x.r); assert.ok(+/polvere (\d+)/i.exec(x.r + ' polvere 0')[1] <= 25, x.r); }
      });
      tot += o.length; poche += scarse(o); fuori += o.filter(x => Math.abs(x.tot - x.kcal) / x.kcal > 0.08).length;
    }
    assert.ok(fuori <= tot * 0.05, c + ': kcal fuori dall\'8% in ' + fuori);
    assert.ok(poche <= oggi, c + ': opzioni con poche proteine ' + poche + ' (oggi, senza allergie, ' + oggi + ')');
  }
});

test('latte + uova esclusi: proteine in polvere, soia per prima; chi può usare latte o uova non le riceve', async () => {
  const s = al(['latte', 'uova']);
  assert.deepStrictEqual(J(X.alimentiPer(s)).filter(k => /polvere/.test(k)), ['proteine di soia in polvere', 'proteine di pisello in polvere', 'proteine di riso in polvere']);
  assert.match(X.indicazioniAllergie(s), /Proteine in polvere \(soia, pisello o riso\): solo a colazione e negli spuntini, 25 g, in una sola delle 3 opzioni di ogni pasto; le altre 2 usano un cibo/);
  assert.match(X.bloccoAllergie(s), /Latte e uova sono esclusi[^\n]*\(soia, pisello o riso\)[^\n]*al massimo due porzioni al giorno; se non vuoi usarle/);
  assert.strictEqual(X.sostituisciOpzione('Yogurt greco 0% 200g + granola 45g + banana 100g', s, false, []), "Proteine di soia in polvere 25g + fiocchi d'avena 60g + banana 100g");
  // la seconda opzione dello stesso pasto usa un cibo, quando si può
  assert.match(X.sostituisciOpzione('Yogurt greco 0% 150g + miele 10g + mandorle 20g', s, false, ['proteine di soia in polvere']), /^Tacchino affettato \d+g \+ mandorle 20g$/);
  const d = al(['latte', 'uova', 'soia']);
  assert.ok(X.polveriNelMenu(d) && X.alimentiPer(d).includes('proteine di pisello in polvere') && !X.alimentiPer(d).includes('proteine di soia in polvere'));
  [['latte'], ['uova'], ['latte', 'soia'], ['lattosio', 'uova', 'soia'], ['glutine'], []].forEach(c => { assert.ok(!X.polveriNelMenu(al(c)), c.join('+')); assert.ok(!X.alimentiPer(al(c)).some(k => /polvere/.test(k)), c.join('+')); });
  assert.ok(X.polveriNelMenu(al(['glutine'], '', 'vegano')), 'conta anche ciò che non mangia per scelta');
  assert.match(X.indicazioniAllergie(d), /Colazione e spuntini: proteine di pisello in polvere 73, proteine di riso in polvere 77, tacchino affettato 15[\s\S]*Proteine in polvere \(pisello o riso\): solo a colazione/);
  assert.match(X.bloccoAllergie(d), /al massimo due porzioni al giorno/);
  const l = al(['latte', 'uova', 'soia'], 'legumi');
  assert.ok(!X.alimentiPer(l).some(k => /pisell|ceci|fagioli|lenticchie|arachidi/.test(k)) && X.alimentiPer(l).includes('proteine di riso in polvere'));
});

test('il sostituto si abbina al resto e tiene le proteine', () => {
  const s = (t, v, pref, pr) => X.sostituisciOpzione(t, al(v, '', pref), pr, []);
  assert.strictEqual(s("Fiocchi d'avena 80g + latte parzialmente scremato 200ml + banana 100g", ['latte']), "Fiocchi d'avena 80g + latte di soia 200ml + banana 100g");
  assert.strictEqual(s('Granola 70 g + yogurt greco 0% 200 g + mirtilli 100 g', ['latte']), "Fiocchi d'avena 90 g + albume 185 g + mirtilli 100 g");
  assert.strictEqual(s('Yogurt greco 0% 150g + miele 10g + mandorle 20g', ['latte']), 'Tacchino affettato 105g + mandorle 20g', 'niente tacchino con il miele');
  assert.match(s('Pane integrale 80g + ricotta magra 150g + marmellata 20g + arancia 150g', ['latte']), /^Pane integrale 80g \+ uova \d \(\d+g\) \+ marmellata 20g/);
  assert.strictEqual(s('Farro 90g + salmone 150g + olio EVO 10ml', ['glutine', 'pesce'], '', true), 'Quinoa 85g + petto di pollo 135g + olio EVO 10ml');
  assert.ok(!/pollo|tacchino|manzo/i.test(s('Farro 90g + salmone 150g + olio EVO 10ml', ['pesce'], 'non mangio carne', true)));
  assert.strictEqual(s("150 g yogurt greco 0% + 20 g mandorle", ['latte']), '105 g tacchino affettato + 20 g mandorle', 'stesso formato della riga');
});

test('proteine: alza la fonte che c\'è o ne aggiunge una, sulle kcal del pasto; se non migliora non tocca', () => {
  const a = al(['sesamo']);
  const y = X.completaOpzione("Fiocchi d'avena 80g + latte parzialmente scremato 200ml + miele 15g + mirtilli 100g", a, false, 526, 40, []);
  assert.ok(X.proteineOpzione(y) >= 30 && Math.abs(X.analizzaOpzione(y).totale - 526) <= 526 * 0.08, y);
  const ok = 'Riso bianco 80g + petto di pollo 180g + olio EVO 15ml'; assert.strictEqual(X.completaOpzione(ok, a, true, 640, 45, []), ok);
  assert.strictEqual(X.completaOpzione('Piatto misto 300', a, true, 640, 45, []), 'Piatto misto 300');
  assert.strictEqual(X.menoUova('Gallette di riso 25g + uova 2 (100g) + mela 100g', 190), 'Gallette di riso 25g + uova 1 (50g) + mela 100g');
  MENU.forEach(m => { const u = X.completaProteine(m.t, a, m.macro); assert.ok(scarse(opzioni(m, u)) <= scarse(opzioni(m, m.t)), m.f); assert.ok(!/(?:avena|riso soffiato|gallette di riso|pane \w+) (?:5|10) ?g\b/i.test(u), 'niente porzioni minuscole'); });
});

test('modello che corregge perdendo le proteine: vince il sostituto del codice', async () => {
  const t = '## 2) GIORNO ALLENAMENTO — 2000 kcal\n\n**Pranzo — 640 kcal**\n\n- Riso bianco 80g + merluzzo 200g + olio EVO 15ml\n- Riso bianco 80g + petto di pollo 180g + olio EVO 15ml\n';
  const y = await X.controllaAllergeni(t, al(['pesce']), async () => '1) Riso bianco 100g + zucchine 200g + olio EVO 15ml');
  assert.match(y, /- Riso bianco 80g \+ tacchino \d+g \+ olio EVO 15ml/);
});

test('campo Altro: legumi e favismo li conosce il codice, senza chiamare il modello', async () => {
  let n = 0; await X.interpretaAllergieLibere({ allergie: { voci: [], altro: 'legumi, favismo' } }, async () => { n++; return ''; });
  assert.strictEqual(n, 0);
  const l = al([], 'legumi');
  ['hummus', 'ceci', 'fagiolini', 'tofu', "burro d'arachidi"].forEach(x => assert.ok(X.cibiVietati(x, l).length, x));
  assert.deepStrictEqual(J(X.cibiVietati('riso e lenticchie', al([], 'favismo'))), []); assert.ok(X.cibiVietati('fave fresche', al([], 'favismo')).length);
  assert.match(X.bloccoAllergie(al([], 'favismo')), /Per "favismo" il menu esclude: fave\. L'elenco completo/);
});

test('cibi nascosti: elenchi di ATS Brescia e Canton Ticino', () => {
  const V = { glutine: ['triticale', 'salsa di soia', 'tempeh', 'pane grattugiato', 'amido di frumento'], latte: ['caseinati', 'lattoalbumina', 'salumi cotti', 'prodotti da forno'], uova: ['impanature', 'albumina', 'meringhe', "pasta all'uovo"], guscio: ['pinoli', 'torrone', 'pesto'],
    senape: ['salsa al curry', 'miscele di spezie', 'condimento per insalata'], solfiti: ['birra', 'frutta secca', 'crostacei'], lupini: ['burger vegetali', 'affettati vegetali'], pesce: ['caviale', 'salsa Worcester'], arachidi: ['cioccolato', 'pesto'], sedano: ['dado', 'miscele di spezie'] };
  Object.keys(V).forEach(k => V[k].forEach(x => assert.ok(X.cibiVietati(x, al([k])).length, k + ': ' + x)));
  ['pasta di riso', 'pasta di mais', 'riso', 'patate'].forEach(x => assert.deepStrictEqual(J(X.cibiVietati(x, al(['glutine']))), [], x));
});

test('preferenze: ciò che non mangia non diventa un sostituto', () => {
  const e = t => J(X.evitatiPerPreferenza(t));
  assert.ok(e('vegano').includes('uova') && e('vegetariano').includes('salmone') && !e('vegetariano').includes('uova'));
  assert.ok(e('non mangio carne, amo il pesce').includes('tacchino') && !e('non mangio carne, amo il pesce').includes('salmone'));
  assert.deepStrictEqual(e('no glutine'), []); assert.deepStrictEqual(e(''), []); assert.deepStrictEqual(e('odio i broccoli; mangio tutto'), ['broccoli']);
});

test('scheda Nutrizione: le alternative dei macronutrienti rispettano le allergie', () => {
  const c = {}; vm.createContext(c); vm.runInContext(html.slice(html.indexOf('const ALIMENTI = {'), html.indexOf('const CATEGORIE')) + ';this.A=ALIMENTI;', c);
  const n = (cat, v, altro) => J(X.alternativeMacro(c.A[cat], al(v, altro)).map(a => a.nome));
  Object.keys(c.A).forEach(cat => {
    assert.strictEqual(X.alternativeMacro(c.A[cat], al()), c.A[cat]); assert.strictEqual(X.alternativeMacro(c.A[cat], null), c.A[cat]);
    X.ALLERGENI.forEach(a => { const s = al([a.k]), l = X.alternativeMacro(c.A[cat], s); assert.ok(l.length >= 3, a.k + ' ' + cat); l.forEach(x => assert.ok(/senza lattosio$/.test(x.nome) || !X.cibiVietati(x.nome, s).length, x.nome)); });
  });
  const d = n('proteine', ['latte', 'uova', 'soia']);
  assert.ok(d.includes('Petto di pollo') && !d.some(x => /yogurt|whey|uov|cottage/i.test(x)), d.join());
  assert.ok(n('proteine', ['lattosio']).includes('Yogurt greco 0% senza lattosio'));
  assert.ok(!n('carboidrati', ['glutine']).some(x => /pasta|pane|avena|piadina/i.test(x)));
  // il nome del parametro deve essere quello della funzione che lo riceve
  const f = html.slice(html.indexOf('function popolaTabNutrizioneAssessment('));
  const par = /^function \w+\(\w+, (\w+)\)/.exec(f)[1];
  assert.ok(f.slice(0, 4000).includes('allergieScheda = allergieDi(' + par + ')')); assert.match(html, /alternativeMacro\(ALIMENTI\[cat\], allergieScheda, cat\)/);
});

test('collegamenti nella pagina', () => {
  assert.match(html, /Proteine per pasto, a cui ogni opzione deve avvicinarsi: allenamento \$\{_protPasti\(_nut\.allenamento, 'All'\)\}/);
  assert.match(html, /vincoloAl = vincoloAllergie\(allergie\) \+ indicazioniAllergie\(allergie\);/);
  assert.match(html, /proteine in polvere\$\{polveriNelMenu\(allergie\) \? ' \(tranne quelle vegetali dell/);
  assert.ok(html.indexOf('const eq = equilibraOpzioniPasto(testoNutrizione);') < html.indexOf('testoNutrizione = completaProteine('), 'prima le kcal, poi le proteine');
  assert.ok(html.indexOf('testoNutrizione = completaProteine(') < html.indexOf('testoNutrizione = applicaBloccoAllergie(testoNutrizione, allergie);'));
});
