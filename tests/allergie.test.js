// Allergie e intolleranze (decisione del 26/12/2026): il codice toglie i cibi vietati dall'elenco, il modello scrive il menu, il codice lo ricontrolla.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const ctx = { console: { info() {}, warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC', 'INTEGRATORI', 'PIANO-PARSE'].map(b).join('\n') +
  ';this.X={ALLERGENI,ALIMENTI_KCAL,allergieDi,allergieDaTesto,vociLibere,cibiVietati,propostaVietata,adattaVersioni,alimentiPer,nomiAlimentiAmmessi,vincoloAllergie,trovaAllergeni,controllaAllergeni,bloccoAllergie,applicaBloccoAllergie,contestoAllergieChat,avvisoAllergeniChat,avvisoAllergiaNuova,interpretaAllergieLibere,analizzaOpzione,trovaAlimento,equilibraOpzioniPasto,sezioneIntegratori,fontiFisseCitate,parsePianoNutrizionale};', ctx);
const X = ctx.X;
const J = v => JSON.parse(JSON.stringify(v));
const al = (voci, altro, pref) => X.allergieDi({ allergie: { voci: voci || [], altro: altro || '' }, preferenze_alimentari: pref || '' });
const FX = __dirname + '/fixtures/';
const MENU = fs.readdirSync(FX).filter(f => /^piano_nutriz.*\.txt$/.test(f)).map(f => [f, fs.readFileSync(FX + f, 'utf8').split('\n## SUPPL')[0].split('## FONTI CONSULTATE')[0]]);
const opzioni = t => t.split('\n').filter(l => /^\s*[-*•]\s+(?!\*)/.test(l) && / \+ /.test(l));

test('elenco: i 14 allergeni del Reg. UE 1169/2011 più il lattosio', () => {
  assert.deepStrictEqual(J(X.ALLERGENI.map(a => a.k)).sort(), ['arachidi', 'crostacei', 'glutine', 'guscio', 'lattosio', 'latte', 'lupini', 'molluschi', 'pesce', 'sedano', 'senape', 'sesamo', 'soia', 'solfiti', 'uova'].sort());
  X.ALLERGENI.forEach(a => { assert.ok(a.dichiara.test(a.testo), 'si riconosce dal suo nome: ' + a.k); assert.ok(!a.cibo.global && !(a.versione && a.versione.global), a.k); });
});

test('senza allergie non cambia nulla', async () => {
  const n = al();
  assert.ok(n.nessuna);
  assert.deepStrictEqual(J(X.alimentiPer(n)), J(X.nomiAlimentiAmmessi()));
  assert.ok(!X.nomiAlimentiAmmessi().some(k => /senza/.test(k)), 'pane e pasta senza glutine non entrano nel menu di tutti');
  assert.strictEqual(X.vincoloAllergie(n), '');
  for (const [, t] of MENU) { assert.strictEqual(await X.controllaAllergeni(t, n, async () => { throw new Error('nessuna chiamata'); }), t); assert.strictEqual(X.applicaBloccoAllergie(t, n), t); }
  assert.strictEqual(X.contestoAllergieChat({}), '');
  assert.strictEqual(X.avvisoAllergeniChat('Mangia pane e uova.', n), '');
  assert.match(X.sezioneIntegratori({ obiettivo: 'definizione', peso: 82, eta: 49 }, 180), /latte, siero di latte, caseina o uovo \(Kerksick 2018\)/);
});

test('allergie scritte nelle preferenze: si riconoscono, le negazioni e i gusti no', () => {
  const v = t => J(X.allergieDaTesto(t));
  assert.deepStrictEqual(v('intollerante al lattosio, amo la pizza').voci, ['lattosio']);
  assert.deepStrictEqual(v('sono celiaco').voci, ['glutine']);
  assert.deepStrictEqual(v('allergico a noci, arachidi e latte; adoro il pesce').voci.sort(), ['arachidi', 'guscio', 'latte']);
  assert.deepStrictEqual(v('allergia al kiwi'), { voci: [], cibi: ['kiwi'] });
  assert.deepStrictEqual(v('vegano, no glutine').voci, ['glutine']);
  assert.deepStrictEqual(v('non ho intolleranze, ma sono allergico alle uova').voci, ['uova']);
  ['non mangio carne', 'nessuna allergia', 'non sono allergico a niente', 'allergia alla penicillina', 'odio il latte', ''].forEach(t => assert.deepStrictEqual(v(t), { voci: [], cibi: [] }, t));
  assert.deepStrictEqual(J(al(['latte', 'lattosio']).voci), ['latte'], 'l\'allergia al latte comprende il lattosio');
});

test('riconoscimento dei cibi: versioni senza, alternative vegetali, parole simili', () => {
  const si = (a, t) => assert.ok(X.propostaVietata(t, al(a)).length, t), no = (a, t) => assert.deepStrictEqual(J(X.propostaVietata(t, al(a))), [], t);
  ['pane e marmellata', 'farro con pane senza glutine', 'gnocchi di patate', 'pasta senza condimento', 'una birra', 'fiocchi d’avena'].forEach(t => si(['glutine'], t));
  ['pane senza glutine e pasta (senza glutine)', 'pasta di riso', 'La pasta contiene glutine', 'evita pane e pasta', 'il compagno di allenamento', 'compensa con riso', 'pasto completo', 'gallette di riso'].forEach(t => no(['glutine'], t));
  ['yogurt greco', 'latte e frutta', 'burro'].forEach(t => si(['lattosio'], t));
  ['yogurt greco 0% senza lattosio', 'latte di soia', "latte d'avena", 'parmigiano', 'latte delattosato', "burro d'arachidi"].forEach(t => no(['lattosio'], t));
  ['yogurt greco senza lattosio', 'parmigiano', 'whey'].forEach(t => si(['latte'], t));
  ['latte di mandorla', 'burro di arachidi', 'acido lattico', 'senza latte'].forEach(t => no(['latte'], t));
  ['latte di mandorla', 'noci'].forEach(t => si(['guscio'], t));
  ['noce moscata', 'noccioline', 'annoiato'].forEach(t => no(['guscio'], t));
  const k = al([], 'kiwi, pesche');
  assert.ok(X.propostaVietata('una pesca', k).length && X.propostaVietata('2 kiwi', k).length);
  assert.strictEqual(X.propostaVietata('pesce spada', k).length, 0);
});

test('elenco per il modello: niente cibi vietati, e versioni senza glutine o lattosio', () => {
  const g = J(X.alimentiPer(al(['glutine'])));
  ['pane senza glutine', 'pasta di riso o mais senza glutine', 'riso bianco', 'quinoa', 'patate'].forEach(x => assert.ok(g.includes(x), x));
  ['pane bianco', 'pasta', 'farro', 'orzo', 'couscous', "fiocchi d'avena"].forEach(x => assert.ok(!g.includes(x), x));
  assert.ok(J(X.alimentiPer(al(['lattosio']))).includes('yogurt greco 0% senza lattosio'));
  X.ALLERGENI.forEach(a => { const s = al([a.k]); X.alimentiPer(s).forEach(x => { assert.deepStrictEqual(J(X.cibiVietati(x, s)), [], a.k + ': ' + x); assert.ok(X.trovaAlimento(x), 'kcal note: ' + x); }); });
  assert.strictEqual(X.trovaAlimento('pasta senza glutine').kc, 357); assert.strictEqual(X.trovaAlimento('pane senza glutine').kc, 298);
  assert.strictEqual(X.trovaAlimento('pasta').kc, 371); assert.strictEqual(X.trovaAlimento('pane integrale').kc, 252);
});

test('6 menu veri per 121 combinazioni: nessun cibo vietato resta, qualunque cosa risponda il modello', async () => {
  const K = J(X.ALLERGENI.map(a => a.k)), casi = K.map(k => [k]);
  K.forEach((k, i) => K.slice(i + 1).forEach(j => casi.push([k, j])));
  casi.push(['glutine', 'latte', 'uova', 'guscio', 'soia', 'pesce', 'arachidi']);
  const righe = d => d.split('\n').filter(l => /^\d+\) (MENU|TESTO)/.test(l));
  const modelli = {
    tace: null,
    errore: async () => { throw new Error('rete'); },
    ripete: async d => 'Certo, ecco!\n' + righe(d).join('\n'),
    inventa: async d => righe(d).map((l, i) => (i + 1) + ') Pane 100g + latte 200ml + uova 2 + noci 10g + tonno 50g').join('\n')
  };
  for (const [nome, chiedi] of Object.entries(modelli)) for (const [f, t] of MENU) for (const c of casi) {
    const a = al(c), y = await X.controllaAllergeni(t, a, chiedi), e = X.equilibraOpzioniPasto(y).testo;
    assert.deepStrictEqual(J(X.trovaAllergeni(e, a)), [], [nome, f, c].join(' '));
    // ogni pasto resta con almeno un'opzione
    const g = X.parsePianoNutrizionale(e).giorni;
    ['allenamento', 'riposo'].forEach(d => Object.values((g[d] || { pasti: {} }).pasti).forEach(p => assert.ok(opzioni(p.righe.join('\n')).length >= 1 || !opzioni(t).length, [f, c, d, p.titolo].join(' '))));
    if (nome === 'tace') assert.strictEqual(await X.controllaAllergeni(y, a, null), y, 'due volte = una volta');
  }
});

test('modello che corregge bene: si tengono le sue righe, il resto del menu non cambia', async () => {
  const t = '## 2) GIORNO ALLENAMENTO — 2000 kcal\n\n**Colazione — 400 kcal**\n\n- Yogurt greco 0% 200g + banana 100g + miele 15g\n- Pane bianco 80g + uova 100g\n- Riso soffiato 50g + latte di soia 200ml + mela 100g\n';
  let chiesto = '';
  const y = await X.controllaAllergeni(t, al(['uova']), async d => { chiesto = d; return '1) Pane bianco 80g + tacchino affettato 130g'; }, 'Preferenze da rispettare: niente maiale. ');
  assert.strictEqual(y, t.replace('uova 100g', 'tacchino affettato 130g'));
  assert.match(chiesto, /1\) MENU: Pane bianco 80g \+ uova 100g \[uova\]/); assert.match(chiesto, /niente maiale/); assert.ok(!/2\) MENU/.test(chiesto), 'solo le righe da correggere');
  // una frase nel testo: il modello la riscrive senza numeri nuovi, altrimenti si toglie solo la parentesi con l'esempio
  const f = '- **Post-allenamento:** pasto con proteine di qualità (uova, pesce) e carboidrati.';
  assert.strictEqual(await X.controllaAllergeni(f, al(['uova']), null), '- **Post-allenamento:** pasto con proteine di qualità e carboidrati.');
});

test('voci libere: il modello propone, il codice accetta solo nomi dell\'elenco; se tace resta un avviso', async () => {
  const p = { allergie: { voci: [], altro: 'nichel, kiwi' } };
  await X.interpretaAllergieLibere(p, async () => '1) cioccolato fondente, nocciole, unicorno\n2) kiwi');
  const a = X.allergieDi(p);
  assert.deepStrictEqual(J(a.altri.find(x => x.testo === 'nichel').cibi).sort(), ['cioccolato fondente', 'nocciole']);
  assert.ok(!X.alimentiPer(a).includes('nocciole') && !X.alimentiPer(a).includes('kiwi'));
  assert.match(X.bloccoAllergie(a), /Per "nichel" il menu esclude: nocciole, cioccolato fondente\. L'elenco completo/);
  const q = { allergie: { voci: [], altro: 'nichel' } };
  await X.interpretaAllergieLibere(q, async () => { throw new Error('rete'); });
  assert.match(X.bloccoAllergie(X.allergieDi(q)), /"nichel": l'app controlla solo che questa parola non compaia nel menu\. Chiedi al medico/);
  assert.ok(!/costruito senza questi alimenti/.test(X.bloccoAllergie(X.allergieDi(q))), 'non promette ciò che non controlla');
  let chiamate = 0; await X.interpretaAllergieLibere({ allergie: { voci: ['uova'], altro: 'nocciole' } }, async () => { chiamate++; return ''; });
  assert.strictEqual(chiamate, 0, 'le voci che il codice conosce non costano una chiamata');
});

test('riquadro nel piano: una volta sola, prima delle sezioni, e il piano si legge come prima', () => {
  const t = MENU.find(m => /25dic/.test(m[0]))[1], a = al(['glutine']);
  const y = X.applicaBloccoAllergie(t, a);
  assert.strictEqual(X.applicaBloccoAllergie(y, a), y);
  assert.match(y, /Hai dichiarato: glutine[\s\S]*Controlla sempre l'etichetta[\s\S]*solo con la scritta "senza glutine"/);
  const p0 = X.parsePianoNutrizionale(t), p1 = X.parsePianoNutrizionale(y);
  ['macro', 'timing', 'giorni', 'macroTab'].forEach(k => assert.strictEqual(JSON.stringify(p1[k]).replace(/(,"")+\]/g, ']'), JSON.stringify(p0[k]).replace(/(,"")+\]/g, ']'), k));
  assert.ok(p1.altro.some(x => /^allergie e intolleranze/i.test(x.titolo)), 'la scheda Nutrizione lo mostra in alto');
});

test('Supplementazione: niente latte, uova o pesce a chi li ha esclusi', () => {
  const s = v => X.sezioneIntegratori({ obiettivo: 'definizione', peso: 82, eta: 49, allergie: { voci: v } }, 180), polvere = t => /- (?:Scegli proteine complete|Latte)[^\n]*/.exec(t)[0];
  assert.strictEqual(polvere(s(['latte'])), '- Scegli proteine complete: uovo (Kerksick 2018).');
  assert.match(polvere(s(['lattosio'])), /siero di latte senza lattosio, caseina senza lattosio o uovo/);
  assert.match(polvere(s(['uova'])), /latte, siero di latte o caseina \(Kerksick 2018\)/);
  assert.match(polvere(s(['latte', 'uova'])), /la prima scelta è la soia[^\n]*\(Jäger 2017\)/);
  assert.ok(X.fontiFisseCitate(s(['latte', 'uova'])).some(f => /Jäger 2017/.test(f.nome)), 'la fonte entra nell\'elenco finale');
  const veg = s(['latte', 'uova', 'soia']);
  assert.match(polvere(veg), /proteine di pisello o proteine di riso\. Le prove sono poche[^\n]*\(Babault 2015\)[^\n]*\(Jäger 2017\)/);
  ['Babault 2015', 'Jäger 2017'].forEach(n => assert.ok(X.fontiFisseCitate(veg).some(f => f.nome.includes(n)), n + ' nell\'elenco finale'));
  assert.ok(!/pisello/.test(polvere(X.sezioneIntegratori({ obiettivo: 'definizione', peso: 82, eta: 49, allergie: { voci: ['latte', 'uova', 'soia'], altro: 'legumi' } }, 180))), 'chi esclude i legumi esclude il pisello');
  assert.match(s(['pesce']), /pesce grasso, che per te è escluso/); assert.ok(!/salmone/.test(s(['pesce'])));
});

test('chat: il modello riceve il vincolo, il codice avvisa se la risposta propone un cibo vietato', () => {
  const p = { allergie: { voci: ['glutine'] }, preferenze_alimentari: 'non mangio carne' }, a = X.allergieDi(p);
  assert.match(X.contestoAllergieChat(p), /Preferenze alimentari: non mangio carne\.[\s\S]*ALLERGIE E INTOLLERANZE DICHIARATE[\s\S]*glutine/);
  assert.match(X.avvisoAllergeniChat('Dopo la seduta vai con pane e bresaola.', a), /hai dichiarato glutine\. Qui sopra compaiono: pane\. Non usarli, se non nella versione "senza glutine"/);
  ['La pasta contiene glutine: per te solo quella senza glutine.', 'Riso, patate e quinoa vanno bene.', 'Evita il pane.'].forEach(t => assert.strictEqual(X.avvisoAllergeniChat(t, a), '', t));
  const seg = [];
  assert.match(X.avvisoAllergiaNuova('Ho scoperto di essere allergico alle noci', p, seg), /Hai segnalato: frutta a guscio\. Non è nel tuo assessment/);
  assert.strictEqual(seg.length, 1);
  ['Sono allergico alle noci', "Cos'è l'allergia al latte?", 'Mia figlia è allergica al latte', 'come faccio a sapere se sono allergico alle uova?', 'Sono celiaco'].forEach(t => assert.strictEqual(X.avvisoAllergiaNuova(t, p, seg), '', t));
  assert.ok(X.allergieDi(p, seg).voci.includes('guscio'), 'vale per il resto della conversazione');
});

test('collegamenti nella pagina', () => {
  assert.match(html, /await interpretaAllergieLibere\(parametriSalvati/);
  assert.ok(html.indexOf('testoNutrizione = await controllaAllergeni(') < html.indexOf('const eq = equilibraOpzioniPasto(testoNutrizione);'), 'prima si tolgono i cibi, poi si riportano le kcal al target');
  assert.ok(html.indexOf('const eq = equilibraOpzioniPasto(testoNutrizione);') < html.indexOf('testoNutrizione = applicaBloccoAllergie(testoNutrizione, allergie);'));
  assert.match(html, /doc = await controllaAllergeni\(doc, allergie/);
  assert.match(html, /allergie: leggiAllergieForm\(\)/);
  assert.match(html, /contestoAllergieChat\(p\) \+ contestoPianoChat/);
  assert.match(html, /Allergie e intolleranze: \$\{allergieDi\(p\)\.testi\.join/);
});
