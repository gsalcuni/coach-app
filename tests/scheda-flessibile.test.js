// Test della scheda flessibile (voce 29) e del campo cardio (voce 26): codice estratto da index.html tra SCHEDA-FLEX-START/END.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/\/\/ SCHEDA-FLEX-START([\s\S]*?)\/\/ SCHEDA-FLEX-END/);
assert.ok(m, 'marcatori SCHEDA-FLEX non trovati');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(m[1] + '\nthis.S = strutturaSedute; this.C = serieMassimeSeduta; this.R = riepilogoScheda; this.I = istruzioniScheda; this.F = formatoSchedaBreve; this.P = parsePianoSessioni; this.V = validaPianoSedute; this.N = normalizzaCardio; this.H = haProblemiSchiena;', ctx);
const { S, C, R, I, F, P, V, N, H } = ctx;

test('struttura delle sedute per giorni e durata (regole del 22/11)', () => {
  assert.deepStrictEqual([...S(2, 60)], ['Full body A', 'Full body B']);
  assert.deepStrictEqual([...S(2, 90)], ['Full body A', 'Full body B']);
  assert.deepStrictEqual([...S(2, 45)], ['Push + gambe', 'Pull + gambe']);
  assert.deepStrictEqual([...S(2, 30)], ['Push + gambe', 'Pull + gambe']);
  assert.strictEqual(S(3, 30).length, 3);
  assert.ok(/quadricipiti/.test(S(3, 60)[0]) && /posteriori/.test(S(3, 60)[1]) && /Full body/.test(S(3, 60)[2]));
  assert.deepStrictEqual([...S(4, 45)], ['Push', 'Pull', 'Full body', 'Gambe']);
  assert.deepStrictEqual([...S(5, 30)], ['Push', 'Pull', 'Legs', 'Upper', 'Lower']);
  assert.strictEqual(S(6, 30).length, 6);
  assert.strictEqual(S(1, 60), null);
  assert.strictEqual(S(7, 60), null);
  for (let g = 3; g <= 6; g++) assert.strictEqual(S(g, 30).length, S(g, 90).length);
});

test('tetto di serie per seduta: 5 min + 3,5 min a serie, il cardio si sottrae', () => {
  assert.deepStrictEqual([30, 45, 60, 75, 90].map(d => C(d, 0)), [7, 11, 16, 20, 24]);
  assert.strictEqual(C(45, 15), 7);
  assert.strictEqual(C(30, 45), 3, 'mai sotto 3');
});

test('caso limite 2 giorni x 30 minuti: 14 serie a settimana, sotto soglia, lo dice il prompt', () => {
  const r = R({ giorni: 2, durata: 30, obiettivo: 'massa', livello: 'intermedio' });
  assert.strictEqual(r.serieSettimana, 14);
  assert.strictEqual(r.sottoSoglia, true);
  assert.ok(/multiarticolari/.test(I({ giorni: 2, durata: 30, obiettivo: 'massa' })));
  const ok = R({ giorni: 4, durata: 60, obiettivo: 'massa' });
  assert.strictEqual(ok.sottoSoglia, false);
  assert.ok(!/AVVISO DA DARE: il tempo/.test(I({ giorni: 4, durata: 60, obiettivo: 'massa' })));
});

test('cardio: normalizzazione, tetto ridotto nelle sedute con cardio, sessioni non oltre i giorni', () => {
  assert.strictEqual(N(null), null);
  assert.strictEqual(N({ tipo: 'nuoto', minuti: 20, sessioni: 2 }), null);
  assert.strictEqual(N({ tipo: 'cyclette', minuti: 25, sessioni: 2 }), null);
  assert.deepStrictEqual({ ...N({ tipo: 'cyclette', minuti: '20', sessioni: '2' }) }, { tipo: 'cyclette', minuti: 20, sessioni: 2 });
  const r = R({ giorni: 3, durata: 45, obiettivo: 'massa', cardio: { tipo: 'tapis roulant', minuti: 15, sessioni: 5 } });
  assert.strictEqual(r.cardio.sessioni, 3);
  assert.strictEqual(r.capCardio, 7);
  assert.strictEqual(r.serieSettimana, 21);
  const t = I({ giorni: 3, durata: 45, obiettivo: 'massa', cardio: { tipo: 'tapis roulant', minuti: 15, sessioni: 2 } });
  assert.ok(t.includes('tapis roulant 15 min') && t.includes('scende a 7 serie'));
});

test('cardio senza preferenza: proposto solo con 75 o 90 minuti, facoltativo', () => {
  assert.ok(/facoltativo/.test(I({ giorni: 4, durata: 75, obiettivo: 'massa' })));
  assert.ok(/facoltativo/.test(I({ giorni: 4, durata: 90, obiettivo: 'massa' })));
  for (const d of [30, 45, 60]) assert.ok(/non inserirlo, a meno che l'utente lo chieda/.test(I({ giorni: 4, durata: d, obiettivo: 'massa' })), 'durata ' + d);
});

test('ripetizioni per obiettivo e nessuna promessa sul grasso', () => {
  assert.ok(/6-8/.test(I({ giorni: 3, durata: 60, obiettivo: 'massa' })));
  assert.ok(/6-8/.test(I({ giorni: 3, durata: 60, obiettivo: 'ricomposizione' })));
  for (const o of ['perdita_peso', 'definizione']) {
    const t = I({ giorni: 3, durata: 60, obiettivo: o });
    assert.ok(/fino a 15/.test(t) && /Non dire che più ripetizioni bruciano più grasso/.test(t));
  }
  const perf = I({ giorni: 3, durata: 60, obiettivo: 'performance' });
  assert.ok(/fino a 15/.test(perf) && /mantenimento/.test(perf));
});

test('principiante con 5-6 giorni: istruzione di meno serie (l\'avviso lo scrive l\'app); non con 4 giorni o da intermedio', () => {
  for (const g of [5, 6]) {
    const t = I({ giorni: g, durata: 60, obiettivo: 'massa', livello: 'principiante' });
    assert.ok(/PRINCIPIANTE con/.test(t) && /meno serie per muscolo/.test(t) && /li aggiunge l'app/.test(t));
  }
  assert.ok(!/PRINCIPIANTE con/.test(I({ giorni: 4, durata: 60, obiettivo: 'massa', livello: 'principiante' })));
  assert.ok(!/PRINCIPIANTE con/.test(I({ giorni: 5, durata: 60, obiettivo: 'massa', livello: 'intermedio' })));
});

test('le istruzioni elencano esattamente N sedute; il formato breve ha N righe GIORNO', () => {
  for (let g = 2; g <= 6; g++) {
    const t = I({ giorni: g, durata: 60, obiettivo: 'massa' });
    assert.ok(t.includes('esattamente ' + g + ' sedute'));
    assert.ok(t.includes('GIORNO ' + g + ' — ') && !t.includes('GIORNO ' + (g + 1) + ' — '));
    assert.strictEqual((F({ giorni: g, durata: 60 }).match(/^GIORNO /gm) || []).length, g);
  }
  assert.strictEqual(I({ giorni: 9, durata: 60 }), '');
});

const BREVE = `CORE: Dead Bug 2x10; Bird Dog 2x10
GIORNO 1 — Push + gambe: Panca 4x8; Squat 3x8; Croci 3x10
GIORNO 2 — Pull + gambe: Lat machine 4x8; Leg curl 3x10; Rematore 3x8
NOTE: x`;

test('parser: formato a righe GIORNO n', () => {
  const p = P(BREVE);
  assert.strictEqual(p.nuovo, true);
  assert.deepStrictEqual([...p.core], ['Dead Bug', 'Bird Dog']);
  assert.strictEqual(p.sessioni.length, 2);
  assert.strictEqual(p.sessioni[0].chiave, 'giorno1');
  assert.strictEqual(p.sessioni[0].titolo, 'Push + gambe');
  assert.deepStrictEqual([...p.sessioni[0].esercizi], ['Panca', 'Squat', 'Croci']);
  assert.strictEqual(p.sessioni[0].serie, 10);
});

test('parser: formato markdown con tabelle, cardio senza serie', () => {
  const md = ['## 2) CORE', '| Esercizio | Serie x Rip | Note |', '|---|---|---|', '| Dead Bug | 2x10 | a |',
    '## GIORNO 1 — Push', '| # | Esercizio | Serie x Rip | Note Tecniche |', '|---|---|---|---|', '| 1 | Panca | 4x8 | g |', '| 2 | Tapis roulant 15 min | - | |',
    '## GIORNO 2 — Pull', '| 1 | Rematore | 3x10 | n |'].join('\n');
  const p = P(md);
  assert.strictEqual(p.sessioni.length, 2);
  assert.deepStrictEqual([...p.sessioni[0].esercizi], ['Panca', 'Tapis roulant 15 min']);
  assert.strictEqual(p.sessioni[0].serie, 4, 'il cardio non conta come serie');
  assert.deepStrictEqual([...p.core], ['Dead Bug']);
});

test('parser: piani vecchi Push/Pull/Total Body leggibili con le chiavi storiche', () => {
  const p = P('## 3) PUSH – LUNEDÌ\n| 1 | Panca | 4x8 | g |\n## 4) PULL – MERCOLEDÌ\n| 1 | Rem | 3x10 | n |\n## 5) TOTAL BODY – VENERDÌ\n| 1 | Squat | 4x10 | b |');
  assert.strictEqual(p.nuovo, false);
  assert.deepStrictEqual([...p.sessioni.map(s => s.chiave)], ['lunedi', 'mercoledi', 'venerdi']);
  const l = P('CORE: Dead Bug 2x10\nPUSH: Panca 4x8; Croci 3x10\nPULL: Lat 4x8\nTOTAL_BODY: Squat 4x8\nNOTE: x');
  assert.deepStrictEqual([...l.sessioni.map(s => s.chiave)], ['lunedi', 'mercoledi', 'venerdi']);
  assert.deepStrictEqual([...l.sessioni[0].esercizi], ['Panca', 'Croci']);
});

test('validazione: N sedute, esercizi minimi, serie entro il tetto; risposte malformate', () => {
  const p2 = { giorni: 2, durata: 45, obiettivo: 'massa' };
  assert.strictEqual(V(P(BREVE), p2).ok, true);
  assert.strictEqual(V(P(BREVE), { giorni: 3, durata: 45 }).ok, false, 'ne servono 3');
  assert.strictEqual(V(P('Ecco la tua scheda, buon allenamento!'), p2).ok, false);
  assert.strictEqual(V(P('PUSH: a 3x8; b 3x8; c 3x8\nPULL: a 3x8; b 3x8; c 3x8'), p2).ok, false, 'formato vecchio non vale');
  const troppe = 'GIORNO 1 — A: a 5x8; b 5x8; c 5x8\nGIORNO 2 — B: a 3x8; b 3x8; c 3x8';
  const v = V(P(troppe), p2);
  assert.strictEqual(v.ok, false);
  assert.ok(v.problemi.some(x => /15 serie, il tetto è 11/.test(x)));
  const poche = 'GIORNO 1 — A: a 3x8\nGIORNO 2 — B: a 3x8; b 3x8; c 3x8';
  assert.strictEqual(V(P(poche), p2).ok, false);
});

test('core: obbligatorio con problemi alla schiena; con poco tempo solo gli essenziali', () => {
  for (const l of ['protrusione L5-S1', 'mal di schiena', 'Ernia del disco', 'lombalgia', 'sciatalgia']) assert.strictEqual(H(l), true, l);
  for (const l of ['', 'epicondilite destra', 'nessuna', null]) assert.strictEqual(H(l), false, String(l));
  const breve = I({ giorni: 2, durata: 30, obiettivo: 'massa', limitazioni: 'protrusione L5-S1' });
  assert.ok(/CORE OBBLIGATORIO in ogni seduta, senza eccezioni/.test(breve) && /solo questi esercizi essenziali, nessun altro: Dead Bug 2x10, Bird Dog 2x10/.test(breve));
  const lunga = I({ giorni: 4, durata: 90, obiettivo: 'massa', limitazioni: 'mal di schiena' });
  assert.ok(/CORE OBBLIGATORIO/.test(lunga) && /Pallof Press 2x12, Plank TRX 3x30sec/.test(lunga));
  const senza = I({ giorni: 4, durata: 60, obiettivo: 'massa', limitazioni: '' });
  assert.ok(!/OBBLIGATORIO/.test(senza) && /CORE: /.test(senza));
});

test('index.html: prompt, validazione con un solo nuovo tentativo, form cardio, compatibilità', () => {
  assert.ok(html.includes('${istruzioniScheda(parametriSalvati)}'));
  assert.ok(html.includes('validaPianoSedute(parsePianoSessioni(t), parametriSalvati)'));
  assert.ok(html.includes('validaBloccoMobilita(t, r1.postura, parametriSalvati)'));
  assert.strictEqual((html.match(/Riscrivi la scheda di allenamento correggendo/g) || []).length, 1);
  assert.ok(!html.includes('PUSH - LUNEDÌ: 5 esercizi'));
  for (const id of ['p-cardio-tipo', 'p-cardio-minuti', 'p-cardio-sessioni']) assert.ok(html.includes('id="' + id + '"'));
  assert.ok(html.includes('cardio: leggiCardioForm()'));
  assert.ok(html.includes('parsePianoSessioni(pianoTesto)'));
  assert.ok(!html.includes('Lun · Mer · Ven') && !html.includes('Mar · Gio · Sab · Dom'));
});

// Documento assessment: vincoli deterministici (target e scheda) e normalizzazione degli elenchi.
const nutri = html.match(/\/\/ NUTRI-CALC-START([\s\S]*?)\/\/ NUTRI-CALC-END/);
const lib = html.match(/\/\/ ASSESSMENT-LIB-START([\s\S]*?)\/\/ ASSESSMENT-LIB-END/);
const fnV = html.match(/function vincoliAssessmentDocumento\(p\) \{[\s\S]*?\n\}\n/);
const regolaSrc = html.match(/const REGOLA_AFFERMAZIONI = '[\s\S]*?';\n/);
assert.ok(nutri && lib && fnV && regolaSrc, 'blocchi per i vincoli non trovati');
const ctx2 = { console };
vm.createContext(ctx2);
vm.runInContext(nutri[1] + '\n' + m[1] + '\n' + lib[1] + '\n' + regolaSrc[0] + fnV[0] + '\nthis.VINC = vincoliAssessmentDocumento; this.CALC = calcolaNutrizione; this.NORM = normalizzaElenchi; this.PROMPT = promptDocumentoAssessment;', ctx2);

const CASO = { peso: 82, altezza: 185, eta: 49, sesso: 'M', lavoro: 'sedentario', giorni: 2, durata: 30, obiettivo: 'perdita_peso', ritmo: 'graduale', livello: 'principiante', limitazioni: 'protrusione L5-S1' };

test('vincoli del documento assessment: target dell\'app, sedute e nessun cardio', () => {
  const n = ctx2.CALC(CASO);
  assert.ok(n.ok);
  const v = ctx2.VINC(CASO);
  assert.ok(v.includes('mantenimento ' + n.mantenimento + ' kcal'));
  assert.ok(v.includes('giorno di allenamento ' + n.allenamento.kcal + ' kcal, giorno di riposo ' + n.riposo.kcal + ' kcal'));
  assert.ok(v.includes('Proteine totali della giornata: ' + n.allenamento.proteine + ' g'));
  assert.ok(v.includes('2 sedute a settimana da 30 minuti') && v.includes('nessun cardio richiesto'));
  assert.ok(/Non scrivere calorie, proteine, deficit o numero di sedute diversi/.test(v));
  assert.ok(/12 settimane/.test(v));
});

test('vincoli: con cardio lo dichiarano; con dati insufficienti non rompono il prompt', () => {
  assert.ok(ctx2.VINC({ ...CASO, giorni: 4, durata: 75, cardio: { tipo: 'cyclette', minuti: 20, sessioni: 2 } }).includes('cardio cyclette 20 minuti in 2 sedute'));
  assert.strictEqual(typeof ctx2.VINC({}), 'string');
  const p = ctx2.PROMPT({ peso: 82, altezza: 185, eta: 49, sesso: 'M', obiettivo: 'massa' }, { somatotipo: 'a', postura: 'b', iam: 'c' }, 'VINCOLO-X');
  assert.ok(p.includes('VINCOLI') && p.includes('VINCOLO-X') && p.includes('riga separata'));
  assert.ok(!ctx2.PROMPT({ peso: 82 }, { somatotipo: '', postura: '', iam: '' }, '').includes('VINCOLI'));
});

test('normalizzaElenchi: ripristina l\'a capo prima degli elenchi numerati', () => {
  assert.strictEqual(ctx2.NORM('10 min psoas stretch + mobilizzazione toracica5. **Gestione epicondilite:** tutore'), '10 min psoas stretch + mobilizzazione toracica\n5. **Gestione epicondilite:** tutore');
  assert.strictEqual(ctx2.NORM('1. **Deficit**\n2. **Attivazione**'), '1. **Deficit**\n2. **Attivazione**');
  assert.strictEqual(ctx2.NORM(null), '');
});

test('regola comune: piano allenamento, nutrizionale e documento assessment', () => {
  const r = html.match(/const REGOLA_AFFERMAZIONI = '([\s\S]*?)';\n/);
  assert.ok(r, 'costante mancante');
  assert.ok(/righe di controllo/.test(r[1]) && /CITAZIONI: puoi citare solo le fonti ricevute/.test(r[1]) && /niente numeri di pagina/.test(r[1]) && /mai nomi di file/.test(r[1]) && /non presentare un esercizio come sicuro/.test(r[1]));
  assert.strictEqual((html.match(/\$\{REGOLA_AFFERMAZIONI\}/g) || []).length, 2, 'piano allenamento e piano nutrizionale');
  assert.ok(ctx2.VINC(CASO).includes('righe di controllo'), 'documento assessment via vincoli');
  assert.ok(!html.includes('Non aggiungere righe di controllo come "Totale serie"'));
});
