// Ricerche nella knowledge per piani e assessment (task P1, 20/12/2026).
// App: frasi brevi in inglese composte da pezzi fissi. Proxy: più ricerche in parallelo, unione a turno, 2 brani per fonte, 6 in tutto.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const blocco = html.match(/\/\/ RICERCHE-KB-START([\s\S]*?)\/\/ RICERCHE-KB-END/)[1];
const log = [];
const ctx = { console: { info: m => log.push(m), warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(blocco + ';this.X={ricercheKnowledge,kbTermini,KB_POSTURA,KB_LIMITAZIONI,KB_OBIETTIVO,KB_LIVELLO,logRicerche};', ctx);
const X = ctx.X;
const proxy = require('../netlify/functions/claude-proxy.js');
const arr = v => JSON.parse(JSON.stringify(v));

const F16C = { sesso: 'M', eta: 49, peso: 82, obiettivo: 'performance', livello: 'intermedio', limitazioni: '' };
const POSTURA_F16C = 'Lieve anteroversione del bacino con iperlordosi lombare e protrazione delle spalle. Piano frontale: nessuna deviazione segnalata.';
const DONNA = { sesso: 'F', eta: 50, obiettivo: 'perdita_peso', livello: 'principiante', limitazioni: 'dolore al ginocchio destro', faseVita: 'perimenopausa' };

test('F16-C: frasi attese per scheda, nutrizione e assessment', () => {
  assert.deepStrictEqual(arr(X.ricercheKnowledge('scheda', F16C, POSTURA_F16C)), [
    'weekly resistance training volume sets per muscle group for strength and athletic performance in trained adults',
    'exercise selection with lumbar hyperlordosis and anterior pelvic tilt and shoulder protraction',
    'resistance training frequency and progressive overload for trained adults'
  ]);
  assert.deepStrictEqual(arr(X.ricercheKnowledge('nutrizione', F16C, POSTURA_F16C, { delta: 0 })), [
    'protein intake distribution for resistance trained adults during energy maintenance',
    'carbohydrate intake and timing around resistance training for strength and athletic performance',
    'energy intake and energy maintenance for strength and athletic performance in active adults'
  ]);
  assert.deepStrictEqual(arr(X.ricercheKnowledge('assessment', F16C, POSTURA_F16C, { delta: 0 })), [
    'body composition assessment and somatotype in adults',
    'posture assessment of lumbar hyperlordosis and anterior pelvic tilt and shoulder protraction',
    'strength and athletic performance with resistance training and protein intake'
  ]);
});

test('donna di 50 anni in perdita di peso con una limitazione: ricerca femminile e limitazione tradotta', () => {
  const s = arr(X.ricercheKnowledge('scheda', DONNA, ''));
  assert.strictEqual(s.length, 4);
  assert.match(s[0], /weight loss in untrained beginners$/);
  assert.strictEqual(s[1], 'exercise selection with knee pain');
  assert.strictEqual(s[3], 'resistance training in women during menopause');
  const n = arr(X.ricercheKnowledge('nutrizione', DONNA, '', { delta: -300 }));
  assert.match(n[0], /energy deficit$/);
  assert.strictEqual(n[3], 'nutrition for women during menopause who train');
  const giovane = arr(X.ricercheKnowledge('scheda', { ...DONNA, eta: 30, faseVita: 'ciclo_regolare' }, ''));
  assert.strictEqual(giovane[3], 'resistance training in women');
});

test('nessun testo libero nelle ricerche: solo pezzi delle tabelle', () => {
  const p = { ...F16C, limitazioni: 'ho un fastidio strano al mignolo <script>' };
  const r = arr(X.ricercheKnowledge('scheda', p, 'postura con qualcosa di insolito'));
  assert.strictEqual(r.length, 2, 'nessuna parola chiave riconosciuta: nessuna ricerca dedicata');
  r.forEach(f => assert.ok(!/mignolo|script|insolito/.test(f), f));
  assert.ok(log.some(m => /senza parole chiave riconosciute/.test(m)));
  r.forEach(f => assert.ok(f.length <= 300 && /^[a-z ,-]+$/i.test(f), f));
});

test('postura: termini negati non contano, massimo 3 termini', () => {
  assert.deepStrictEqual(arr(X.kbTermini('Nessuna iperlordosi; non si osserva protrazione delle spalle.', X.KB_POSTURA)), []);
  assert.deepStrictEqual(arr(X.kbTermini('Ipercifosi dorsale e testa in avanti.', X.KB_POSTURA)), ['thoracic hyperkyphosis', 'forward head posture']);
  const molti = arr(X.ricercheKnowledge('scheda', { ...F16C, limitazioni: 'mal di schiena, ernia' }, POSTURA_F16C));
  assert.strictEqual((molti[1].match(/ and /g) || []).length, 2, 'al massimo 3 termini');
});

test('ogni valore selezionabile di obiettivo e livello ha la sua traduzione', () => {
  const opzioni = id => { const m = html.match(new RegExp('<select id="' + id + '">([\\s\\S]*?)</select>')); return [...m[1].matchAll(/<option value="([^"]+)"/g)].map(x => x[1]); };
  opzioni('p-obiettivo').forEach(v => assert.ok(X.KB_OBIETTIVO[v], 'obiettivo ' + v));
  opzioni('p-livello').forEach(v => assert.ok(X.KB_LIVELLO[v], 'livello ' + v));
});

// ---------------- Proxy ----------------
test('proxy: ricerche valide solo se array di frasi da 10 a 300 caratteri, al massimo 4', () => {
  assert.strictEqual(proxy.ricercheValide(undefined), null);
  assert.strictEqual(proxy.ricercheValide('una frase'), null);
  assert.strictEqual(proxy.ricercheValide(['corta', 'x'.repeat(301)]), null);
  assert.deepStrictEqual(proxy.ricercheValide(['frase uno valida', 'frase uno valida', 'frase due valida', 'frase tre valida', 'frase quattro ok', 'frase cinque ok']),
    ['frase uno valida', 'frase due valida', 'frase tre valida', 'frase quattro ok']);
});

const m = (id, fonte, score) => ({ id, score, metadata: { fonte, testo: 'testo ' + id } });
test('proxy: unione a turno, 2 brani per fonte sul totale, 6 brani, soglia 0,4', () => {
  const volume = [m('s1', 'Schoenfeld.pdf', 0.75), m('s2', 'Schoenfeld.pdf', 0.73), m('s3', 'Schoenfeld.pdf', 0.72), m('b1', 'Bruscia.pdf', 0.6)];
  const postura = [m('d1', 'Du.pdf', 0.57), m('s4', 'Schoenfeld.pdf', 0.55), m('d2', 'Du.pdf', 0.54)];
  const nutri = [m('h1', 'Helms.pdf', 0.67), m('a1', 'ACSM.pdf', 0.65), m('s1', 'Schoenfeld.pdf', 0.62), m('x', 'Debole.pdf', 0.3)];
  const u = proxy.unisciRicerche([volume, postura, nutri], ['volume', 'postura', 'nutri']);
  const ids = u.matches.map(x => x.id);
  assert.deepStrictEqual(ids, ['s1', 'd1', 'h1', 's2', 'd2', 'a1']);
  assert.strictEqual(ids.filter(i => i.startsWith('s')).length, 2, 'Schoenfeld non più di 2 brani in tutto');
  assert.ok(!ids.includes('x'), 'sotto soglia escluso');
  assert.deepStrictEqual(arr(u.perRicerca), [
    { ricerca: 'volume', fonti: ['Schoenfeld.pdf'], max: 0.75 },
    { ricerca: 'postura', fonti: ['Du.pdf'], max: 0.57 },
    { ricerca: 'nutri', fonti: ['Helms.pdf', 'ACSM.pdf'], max: 0.67 }
  ]);
  const vuota = proxy.unisciRicerche([[m('x', 'Debole.pdf', 0.2)]], ['q']);
  assert.strictEqual(vuota.matches.length, 0);
  assert.strictEqual(proxy.formattaContesto(vuota.matches), null);
});

test('proxy: il file interno non compare nelle fonti per ricerca', () => {
  const u = proxy.unisciRicerche([[m('i', 'CoachApp regole interne v1.txt', 0.8), m('k', 'Kerksick.pdf', 0.7)]], ['q']);
  assert.deepStrictEqual(arr(u.perRicerca[0].fonti), ['Kerksick.pdf']);
});

test('collegamento: app manda le ricerche solo nella prima chiamata; proxy senza web per i piani; chat invariata', () => {
  assert.match(html, /if \(!senzaRAG && Array\.isArray\(o\.ricercheRAG\) && o\.ricercheRAG\.length\) \{\s+body\.ricercheRAG = o\.ricercheRAG;/);
  assert.ok(html.includes("chiamaClaude([{ role: 'user', content: promptSchedaCompleta }], PIANO_SCHEDA)"));
  assert.ok(html.includes('const opzDoc = { ricercheRAG: ricercheKnowledge(\'assessment\''));
  assert.ok(html.includes("Documento da correggere:\\n' + doc }], opzDoc);"), 'la riscrittura del documento usa le stesse ricerche');
  const src = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  const ramo = src.slice(src.indexOf('const ricerche = ricercheValide(body.ricercheRAG);'), src.indexOf('} else {', src.indexOf('const ricerche = ricercheValide(body.ricercheRAG);')));
  assert.ok(!/cercaTavily/.test(ramo), 'con le ricerche dei piani nessuna ricerca web');
  assert.match(ramo, /Promise\.all/);
  // la chat ha una sua chiamata al proxy: ricercheRAG compare solo in callClaudeCompleto e nel flusso di piani e assessment
  const righe = html.split('\n').filter(l => /ricercheRAG/.test(l));
  righe.forEach(l => assert.ok(/o\.ricercheRAG|ricScheda|ricNutrizione|opzDoc|^\s*\/\//.test(l), 'uso inatteso: ' + l.trim().slice(0, 100)));
});

test('callClaudeCompleto: ricerche nella prima chiamata, non nelle continuazioni', async () => {
  const lib = html.match(/\/\/ ASSESSMENT-LIB-START([\s\S]*?)\/\/ ASSESSMENT-LIB-END/)[1];
  const c = {}; vm.createContext(c); vm.runInContext(lib + ';this.cc=callClaudeCompleto;', c);
  const corpi = [];
  const risposte = [{ content: [{ text: 'a' }], stop_reason: 'max_tokens' }, { content: [{ text: ' b.' }], stop_reason: 'end_turn' }];
  let i = 0;
  const f = async (u, o) => { corpi.push(JSON.parse(o.body)); return { status: 200, json: async () => risposte[i++] }; };
  await c.cc(f, [{ role: 'user', content: 'x' }], { ricercheRAG: ['volume sets per muscle group'], sleep: async () => {} });
  assert.deepStrictEqual(corpi[0].ricercheRAG, ['volume sets per muscle group']);
  assert.strictEqual(corpi[1].ricercheRAG, undefined);
  assert.strictEqual(corpi[1].useRAG, false);
});
