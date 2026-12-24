// Etichette delle fonti (24/12/2026): il modello riceve "[Fonte: ACSM 2016]" al posto del nome del file e cita con quella.
// Fixture reali: nomi dei 72 file dell'indice (inventario Colab del 24/12) e i tre documenti F16-C del 20/12 sera.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = (a, z) => html.match(new RegExp('// ' + a + '([\\s\\S]*?)// ' + z))[1];
const log = [];
const ctx = { console: { info: m => log.push(m), warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(b('INTEGRATORI-START', 'INTEGRATORI-END') + ';this.X={CLASSIFICAZIONE_FONTI,etichetteFonti,classificaFonte,controllaCitazioni,applicaFontiDocumento};', ctx);
const X = ctx.X;
const proxy = require('../netlify/functions/claude-proxy.js');
const FILE = fs.readFileSync(__dirname + '/fixtures/file_indice_24dic.txt', 'utf8').split('\n').filter(Boolean);
const et = proxy.etichetteValide(JSON.parse(JSON.stringify(X.etichetteFonti())));
const fx = n => fs.readFileSync(__dirname + '/fixtures/' + n, 'utf8');

test('72 file dell\'indice: app e proxy danno la stessa etichetta, e nessun file resta fuori tabella', () => {
  assert.strictEqual(FILE.length, 72);
  FILE.filter(f => !/regole interne/.test(f)).forEach(f => {
    const c = X.classificaFonte(f);
    assert.notStrictEqual(c.gruppo, 'A', 'fuori tabella: ' + f);
    assert.strictEqual(proxy.etichettaFonte(f, et), c.etichetta || 'documento della knowledge', f);
  });
  const senza = FILE.filter(f => !/regole interne/.test(f) && !X.classificaFonte(f).etichetta).length;
  assert.strictEqual(senza, 4, 'non citabili: dispensa Mentzer, Metodologia di coaching e i due studi su atleti (decisione B)');
  // file nuovi che sostituiscono il riassunto di Flow e "Energy needs"
  [['Flow - The Psychology of Optimal Experience (Csikszentmihalyi 1990).pdf', 'Csikszentmihalyi 1990'], ['Comparison of predictive equations for resting metabolic rate (Frankenfield 2005).pdf', 'Frankenfield 2005']]
    .forEach(p => { assert.strictEqual(proxy.etichettaFonte(p[0], et), p[1]); assert.strictEqual(X.classificaFonte(p[0]).etichetta, p[1]); });
});

test('ogni etichetta citata passa il controllo quando la sua fonte è arrivata, e si ritrova nel blocco delle fonti', () => {
  FILE.forEach(f => {
    const e = X.classificaFonte(f).etichetta;
    if (!e) return;
    const s = 'Affermazione (' + e + ').';
    assert.strictEqual(X.controllaCitazioni(s, { knowledge: [f] }), s, f);
    const nome = X.classificaFonte(f).nome;
    const anno = (e.match(/\b(19|20)\d{2}\b/) || [''])[0];
    assert.ok(nome.includes(e.split(' ')[0]) && nome.includes(anno), nome + ' / ' + e);
  });
});

test('proxy: brani con etichetta; senza etichette come prima; file sconosciuto mai con il nome del file', () => {
  const m = f => [{ metadata: { fonte: f, testo: 'brano' } }];
  assert.strictEqual(proxy.formattaContesto(m('EOR230025 (1).pdf'), et).testo, '[Fonte: Du 2023]\nbrano');
  assert.strictEqual(proxy.formattaContesto(m('Energy needs (1) (1).pdf'), et).testo, '[Fonte: documento della knowledge]\nbrano');
  assert.strictEqual(proxy.formattaContesto(m('nuovo studio.pdf'), et).testo, '[Fonte: documento della knowledge]\nbrano');
  assert.strictEqual(proxy.formattaContesto(m('EOR230025 (1).pdf')).testo, '[Fonte: EOR230025 (1).pdf]\nbrano', 'la chat non cambia');
  assert.ok(!/regole interne/.test(proxy.formattaContesto(m('CoachApp regole interne v1.txt'), et).testo));
  assert.deepStrictEqual(proxy.formattaContesto(m('EOR230025 (1).pdf'), et).fonti, ['EOR230025 (1).pdf'], 'all\'app torna il nome del file');
});

test('proxy: etichette non valide ignorate, testo ripulito', () => {
  assert.strictEqual(proxy.etichetteValide('x'), null);
  assert.strictEqual(proxy.etichetteValide([['', 'a'], [1, 2]]), null);
  assert.deepStrictEqual(proxy.etichetteValide([['a', 'b]\n[c']]), [['a', 'b   c']]);
});

test('anno non verificato: si toglie solo l\'anno; Behm e Weider con anno sbagliato non passano', () => {
  assert.strictEqual(X.controllaCitazioni('Beta-alanina (AIS 1990).', null), 'Beta-alanina (AIS).');
  assert.strictEqual(X.controllaCitazioni('Creatina (NIH 1990).', null), 'Creatina.');
  assert.strictEqual(X.controllaCitazioni('Creatina (Kreider 2017; NIH).', null), 'Creatina (Kreider 2017; NIH).');
  assert.strictEqual(X.controllaCitazioni('Volume (Behm 1999).', null), 'Volume.');
  assert.strictEqual(X.controllaCitazioni('Volume (Behm 2023).', null), 'Volume (Behm 2023).', 'pubblicato online nel 2023');
  assert.strictEqual(X.controllaCitazioni('Volume (Granacher e Behm 2019).', null), 'Volume (Granacher e Behm 2019).');
  const s = ['science-and-development-of-muscle-hypertrophy-brad-schoenfeld-2933 (1).pdf'];
  assert.strictEqual(X.controllaCitazioni('Volume (Schoenfeld 1999).', { knowledge: s }), 'Volume.');
  assert.strictEqual(X.controllaCitazioni('Intensità (Mentzer 1993).', { knowledge: ['highintensitytrainingthemikementzerwaymikementzer2932 (1).pdf'] }), 'Intensità.', 'testo scritto da altri');
});

test('formula generica: tolta nelle forme reali del 20/12, le altre solo contate', () => {
  const c = t => X.controllaCitazioni(t, null, 'prova');
  assert.strictEqual(c('Angolo 30-45°; secondo le fonti della knowledge la testa clavicolare è più attivata'), 'Angolo 30-45°; la testa clavicolare è più attivata');
  assert.strictEqual(c('Recupero. Secondo le fonti della knowledge, i totali contano.'), 'Recupero. I totali contano.');
  assert.strictEqual(c('Pelvica e scapolare (gold standard, secondo le fonti della knowledge).'), 'Pelvica e scapolare (gold standard).');
  assert.strictEqual(c('- Secondo le fonti della knowledge, la vista laterale.'), '- La vista laterale.');
  log.length = 0;
  const altra = 'Sviluppo (International Society of Sports Nutrition, fonti della knowledge).';
  assert.strictEqual(c(altra), altra);
  assert.ok(log.some(m => /rimasta in altre forme 1/.test(m)));
});

test('documenti reali del 20/12 sera: 9 formule tolte su 11, righe e numeri intatti', () => {
  let tolte = 0, rimaste = 0;
  ['piano_nutrizionale_20dic_sera.txt', 'piano_allenamento_20dic_sera.txt', 'assessment_20dic_sera.txt'].forEach(n => {
    const a = fx(n), o = X.controllaCitazioni(a, { knowledge: FILE }, n);
    const conta = t => (t.match(/fonti della knowledge/gi) || []).length;
    tolte += conta(a) - conta(o); rimaste += conta(o);
    assert.strictEqual(o.split('\n').length, a.split('\n').length, n);
    const num = t => (t.match(/\d+(?:[.,]\d+)?/g) || []).join(' ');
    assert.strictEqual(num(o), num(a), 'numeri: ' + n);
    assert.ok(!/ [.,;:)]|\( |  \S/.test(o.split('\n').filter((l, i) => l !== a.split('\n')[i]).join('\n')), 'punteggiatura: ' + n);
  });
  assert.deepStrictEqual([tolte, rimaste], [9, 2]);
});

test('collegamento: etichette solo con le ricerche dei piani, nella prima chiamata; prompt senza formula generica; etichette anche in chat', async () => {
  const c = {}; vm.createContext(c); vm.runInContext(b('ASSESSMENT-LIB-START', 'ASSESSMENT-LIB-END') + ';this.cc=callClaudeCompleto;', c);
  const corpi = [], r = [{ content: [{ text: 'a' }], stop_reason: 'max_tokens' }, { content: [{ text: ' b.' }], stop_reason: 'end_turn' }];
  let i = 0;
  const f = async (u, o) => { corpi.push(JSON.parse(o.body)); return { status: 200, json: async () => r[i++] }; };
  await c.cc(f, [{ role: 'user', content: 'x' }], { ricercheRAG: ['volume sets per muscle group'], etichetteFonti: [['a', 'B 2020']], sleep: async () => {} });
  assert.deepStrictEqual(corpi[0].etichetteFonti, [['a', 'B 2020']]);
  assert.strictEqual(corpi[1].etichetteFonti, undefined);
  assert.strictEqual((html.match(/etichetteFonti: etichetteFonti\(\)/g) || []).length, 4, 'scheda, nutrizione, assessment e chat');
  const regola = html.match(/const REGOLA_AFFERMAZIONI = '(.*)';/)[1];
  assert.match(regola, /scrivi tra parentesi tonde solo quell\\'etichetta/);
  assert.match(regola, /Non scrivere mai formule generiche come "secondo le fonti della knowledge"/);
  assert.ok(!/scrivi "secondo le fonti della knowledge"/.test(regola));
});
