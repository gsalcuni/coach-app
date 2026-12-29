// Decisione B (24/12/2026): divieti per argomento e prova allegata dal modello, verificata dal codice.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const proxy = require('../netlify/functions/claude-proxy.js');
const src = html.match(/\/\/ INTEGRATORI-START([\s\S]*?)\/\/ INTEGRATORI-END/)[1];
const crea = modo => { const log = [], c = { console: { info: x => log.push(x), warn() {} } }; vm.createContext(c);
  vm.runInContext((modo ? src.replace("const PROVA_CITAZIONI = 'attiva'", "const PROVA_CITAZIONI = '" + modo + "'") : src) + ';this.X={controllaCitazioni,controllaCitazioniChat,unisciFonti,applicaFontiDocumento,togliProve,etichetteFonti,grammiPerKg,citazioniSicure};', c); c.X.log = log; return c.X; };
const X = crea();
const fx = f => fs.readFileSync(__dirname + '/fixtures/' + f, 'utf8');
const FILE = fx('file_indice_24dic.txt').split('\n').map(x => x.replace(/\s*\|.*$/, '').trim()).filter(Boolean);
const DU = 'EOR230025.pdf', JA = 'International Society of Sports Nutrition Position Stand_ protein and exercise.pdf', AC = FILE.find(f => /Nutrition and Athletic Performance/.test(f));
// brani come escono dai PDF, con parole spezzate e trattini lunghi
const BRANI = [
  { fonte: DU, etichetta: 'Du 2023', testo: 'For lumbar lordosis, the Williams back exercises and \r\nthe McKenzie stretching exercises can improve lumbar \r\nmobility and strengthen hip and abdominal muscles.' },
  { fonte: JA, etichetta: 'Jäger 2017', testo: 'an overall daily protein intake in the range of 1.4–2.0 g protein/kg body weight/day (g/kg/d) is suf\u0002ficient for most exercising individuals. Higher protein intakes (2.3–3.1 g/kg/d) may be needed to maximize the reten-\r\ntion of lean body mass in resistance-trained subjects during hypocaloric periods.' }];
const F = extra => Object.assign({ knowledge: [DU, JA], web: [], brani: BRANI }, extra);
const C = (t, f) => X.controllaCitazioni(t, f || F(), 'prova');

test('divieti sui documenti veri del 24/12: tolte le 6 citazioni sbagliate, tenute le altre', () => {
  const conta = (t, l) => t.split('## FONTI CONSULTATE')[0].split('(' + l + ')').length - 1;
  const casi = [['piano_allenamento_24dic_f16c.txt', 'Du 2023', 2, 0], ['assessment_24dic_f16c.txt', 'Baranauskas 2024', 2, 0], ['assessment_24dic_f16e.txt', 'Baranauskas 2024', 1, 0], ['assessment_24dic_f16e.txt', 'Jäger 2017', 3, 2],
    ['assessment_24dic_f16c.txt', 'Du 2023', 2, 2], ['assessment_24dic_f16c.txt', 'Jäger 2017', 2, 2], ['piano_allenamento_24dic_f16c.txt', 'ACSM 2009', 1, 1]];
  casi.forEach(([f, l, prima, dopo]) => { const a = fx(f), o = C(a, { knowledge: FILE }); assert.strictEqual(conta(a, l), prima, f + ' ' + l); assert.strictEqual(conta(o, l), dopo, f + ' ' + l);
    assert.strictEqual(o.split('\n').length, a.split('\n').length); });
});

test('divieti: nessuna citazione corretta tolta nei testi mai usati per scrivere la regola', () => {
  ['assessment_20dic_knowledge.txt', 'assessment_20dic_sera.txt', 'piano_nutrizionale_20dic_sera.txt', 'piano_allenamento_20dic_sera.txt'].forEach(f => {
    X.log.length = 0; C(fx(f), { knowledge: FILE }); assert.ok(!X.log.some(l => /fuori argomento tolte [1-9]/.test(l)), f + ': ' + X.log.join('\n')); });
  ['Dopo lo squat servono 0,3 g/kg di proteine (ACSM 2016).', 'La creatina aumenta la forza nello squat (Kreider 2017).', 'Conta il totale giornaliero più dell\'orario (Kerksick 2018).', 'Lo squat con 6-12 ripetizioni stimola le gambe (Schoenfeld 2021).', 'Aumenta il carico nella panca del 2-10% (ACSM 2009).']
    .forEach(t => assert.strictEqual(C(t, { knowledge: FILE }), t, t));
});

test('prova: valida resta, inventata o mancante si toglie, numeri diversi si tolgono; l\'utente non la vede mai', () => {
  assert.strictEqual(C('Gli esercizi McKenzie possono migliorare la mobilità lombare (Du 2023)[[prova: McKenzie stretching exercises can improve lumbar mobility]].'), 'Gli esercizi McKenzie possono migliorare la mobilità lombare (Du 2023).');
  assert.strictEqual(C('Servono 2 g/kg di proteine (Jäger 2017) [[prova: "1.4-2.0 g protein/kg body weight/day (g/kg/d) is sufficient for most exercising individuals"]] ogni giorno.'), 'Servono 2 g/kg di proteine (Jäger 2017) ogni giorno.', 'parole spezzate nel PDF');
  assert.strictEqual(C('In deficit protegge la massa magra (Jäger 2017)[[prova: Higher protein intakes … maximize the retention of lean body mass]].'), 'In deficit protegge la massa magra (Jäger 2017).', 'con i puntini');
  assert.strictEqual(C('La postura migliora (Du 2023)[[prova: posture improves with daily practice always]].'), 'La postura migliora.');
  assert.strictEqual(C('La postura migliora (Du 2023).'), 'La postura migliora.');
  assert.strictEqual(C('Bastano 1 g/kg di proteine (Jäger 2017)[[prova: 1.4–2.0 g protein/kg body weight/day (g/kg/d) is sufficient for most exercising individuals]].'), 'Bastano 1 g/kg di proteine.');
  assert.strictEqual(C('Con 180 g/die (2,2 g/kg) proteggi il muscolo in deficit (Jäger 2017)[[prova: Higher protein intakes (2.3–3.1 g/kg/d) may be needed to maximize the retention]].'), 'Con 180 g/die (2,2 g/kg) proteggi il muscolo in deficit.', 'caso vero di F16-E');
  assert.strictEqual(C('L\'Hip Thrust attiva i glutei (Du 2023)[[prova: strengthen hip and abdominal muscles]].'), 'L\'Hip Thrust attiva i glutei.', 'prova vera ma fuori tema: ci pensa il divieto');
});

test('fonti delle regole dell\'app: nessuna prova richiesta; senza brani dal proxy il controllo resta quello di prima', () => {
  ['Aumenta del 2-10% (ACSM 2009).', 'Almeno 4 serie (Iversen 2021).', 'Prove scarse (AIS; Kerksick 2018).'].forEach(t => assert.strictEqual(C(t), t));
  assert.strictEqual(C('Le proteine servono (Jäger 2017).', { knowledge: [JA], web: [] }), 'Le proteine servono (Jäger 2017).');
});

test('fonte già provata: nello stesso documento si può riprendere senza nuova prova, in chat no (29/12/2026)', () => {
  const f = F(); const a = C('Servono proteine (Jäger 2017)[[prova: is sufficient for most exercising individuals]].', f);
  assert.strictEqual(a, 'Servono proteine (Jäger 2017).');
  assert.strictEqual(C(a, X.unisciFonti(f, { knowledge: [], web: [] })), a, 'riscrittura del documento');
  const conv = F(); X.controllaCitazioniChat('Servono proteine (Jäger 2017)[[prova: is sufficient for most exercising individuals]].', conv, '');
  assert.strictEqual(X.controllaCitazioniChat('Il collagene raddoppia la forza (Jäger 2017).', conv, ''), 'Il collagene raddoppia la forza.', 'in chat senza prova la citazione si toglie, la frase resta');
  assert.strictEqual(X.controllaCitazioniChat('Servono proteine (Jäger 2017)[[prova: is sufficient for most exercising individuals]].', conv, ''), 'Servono proteine (Jäger 2017).', 'con una nuova prova resta');
});

test('la prova non arriva mai all\'utente: formati rotti, tabelle, titoli, errori', () => {
  ['Testo [[prova: abc def', 'Testo [[prova: abc]\naltro', '| Hip Thrust | nota (Du 2023)[[prova: x y | 3x10 |', '## Titolo [[prova: abc]]', '[[ PROVA : abc ]] Testo', 'Testo (Jäger 2017)[[prova: a]][[prova: b]].', 'Testo (parentesi normale)[[prova: abc]].'].forEach(t => {
    assert.ok(!/prova/i.test(C(t)), t); assert.ok(!/prova/i.test(X.applicaFontiDocumento(t, { knowledge: [], web: [] })), t); });
  const r = C('| 2 | Hip Thrust | 2x10 | lavora sui glutei (Du 2023)[[prova: strengthen hip and abdominal muscles]] |\n| 3 | Lat machine | 3x8 | ok |');
  assert.strictEqual(r, '| 2 | Hip Thrust | 2x10 | lavora sui glutei |\n| 3 | Lat machine | 3x8 | ok |', 'le colonne non cambiano');
  assert.strictEqual(C('La prova del nove. Metti alla prova (RIR 2).'), 'La prova del nove. Metti alla prova (RIR 2).');
});

test('interruttore: "osserva" non toglie ma scrive in console, "spenta" lascia solo i divieti', () => {
  const t = 'La postura migliora (Du 2023)[[prova: inventata di sana pianta oggi]]. L\'Hip Thrust attiva i glutei (Du 2023).';
  const o = crea('osserva'), s = crea('spenta');
  [o, s].forEach(z => assert.strictEqual(z.controllaCitazioni(t, F(), 'p'), 'La postura migliora (Du 2023). L\'Hip Thrust attiva i glutei.'));
  assert.ok(o.log.some(l => /da togliere \(solo osservate\) 1 \[Du 2023: parole non presenti nel brano/.test(l)));
  assert.match(html, /const PROVA_CITAZIONI = 'attiva';/);
});

test('g/kg: intervalli, virgole, "g protein/kg", e grammi totali non confusi', () => {
  const g = t => JSON.parse(JSON.stringify(X.grammiPerKg(t)));
  assert.deepStrictEqual(g('1,6-2,2 g/kg'), [[1.6, 2.2]]); assert.deepStrictEqual(g('0.25 g of a high-quality protein per kg'), [[0.25, 0.25]]);
  assert.deepStrictEqual(g('1.4–2.0 g protein/kg body weight'), [[1.4, 2]]); assert.deepStrictEqual(g('164 g al giorno, 82 kg, 20-40 g per dose'), []);
});

test('proxy: brani solo quando l\'app manda le etichette, mai le regole interne; continuazioni con i brani', async () => {
  const c = proxy.formattaContesto([{ metadata: { fonte: 'CoachApp regole interne v1.txt', testo: 'segreto' } }, { metadata: { fonte: DU, testo: 't' } }], proxy.etichetteValide(X.etichetteFonti()));
  assert.deepStrictEqual(c.brani, [{ fonte: DU, etichetta: 'Du 2023', testo: 't' }]);
  const ps = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  assert.strictEqual(ps.split('if (etichetteValide(body.etichetteFonti)) fontiCoach.brani = contesto.brani;').length, 3);
  const k = {}; vm.createContext(k); vm.runInContext(html.match(/\/\/ ASSESSMENT-LIB-START([\s\S]*?)\/\/ ASSESSMENT-LIB-END/)[1] + ';this.cc=callClaudeCompleto;', k);
  const corpi = [], r = [{ content: [{ text: 'Prima parte del testo' }], stop_reason: 'max_tokens', fonti_coach: F() }, { content: [{ text: ' fine.' }], stop_reason: 'end_turn' }]; let i = 0;
  await k.cc(async (u, o) => { corpi.push(JSON.parse(o.body)); return { status: 200, json: async () => r[i++] }; }, [{ role: 'user', content: 'x' }], { sleep: async () => {} });
  assert.match(corpi[1].messages.at(-1).content, /^BRANI GIÀ RICEVUTI[\s\S]*\[Fonte: Du 2023\][\s\S]*McKenzie/);
});

test('prompt: stessa regola della prova in piani e chat, nessuna spinta a citare comunque', () => {
  const R = /PROVA: subito dopo la parentesi[^\n]*?La prova non serve per le fonti indicate nelle regole\./g;
  const v = html.match(R); assert.strictEqual(v.length, 2); assert.strictEqual(v[0], v[1]);
  assert.ok(!/citando la fonte\.|oppure cita la fonte|a meno di citare nella stessa frase/.test(html));
});
