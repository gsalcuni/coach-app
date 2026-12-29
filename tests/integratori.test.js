// Sezione Supplementazione scritta dall'app (regole interne v1, 15/12/2026). Il modello non scrive integratori.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const blocco = (a, b) => { const m = html.match(new RegExp('// ' + a + '([\\s\\S]*?)// ' + b)); assert.ok(m, 'marcatori ' + a + ' non trovati'); return m[1]; };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(blocco('INTEGRATORI-START', 'INTEGRATORI-END') + blocco('PIANO-PARSE-START', 'PIANO-PARSE-END') +
  ';this.regole=regoleIntegratori;this.sezione=sezioneIntegratori;this.rimuovi=rimuoviSupplementazioneModello;this.applica=applicaSezioneIntegratori;this.parse=parsePianoNutrizionale;this.AVV=AVVERTENZA_INTEGRATORI;', ctx);

const F16C = { sesso: 'M', eta: 49, peso: 82, giorni: 3, obiettivo: 'performance', livello: 'intermedio', attrezzatura: 'palestra_completa' };
const DONNA_PP = { sesso: 'F', eta: 35, peso: 60, giorni: 3, obiettivo: 'perdita_peso', attrezzatura: 'palestra_completa', faseVita: 'ciclo_regolare' };

test('F16-C (performance, 82 kg): creatina per obiettivo, caffeina 200 mg, proteine 164 g', () => {
  const r = ctx.regole(F16C, 164);
  assert.strictEqual(r.creatina, true);
  assert.strictEqual(r.creatinaMotivo, 'obiettivo');
  assert.strictEqual(r.caffeinaMg, 200);
  assert.strictEqual(r.proteineGiorno, 164);
  assert.strictEqual(r.dimagrimento, false);
  const s = ctx.sezione(F16C, 164);
  assert.match(s, /3 g al giorno, tutti i giorni/);
  assert.match(s, /200 mg circa 60 minuti prima/);
  assert.match(s, /non raggiungi 164 g di proteine al giorno/);
  assert.doesNotMatch(s, /Integratori per dimagrire/);
});

test('caffeina: 3 mg/kg arrotondati per difetto ai 10 mg, mai oltre 200 mg; solo con obiettivo performance', () => {
  assert.strictEqual(ctx.regole({ ...F16C, peso: 55 }).caffeinaMg, 160);
  assert.strictEqual(ctx.regole({ ...F16C, peso: 66 }).caffeinaMg, 190);
  assert.strictEqual(ctx.regole({ ...F16C, peso: 120 }).caffeinaMg, 200);
  ['massa', 'ricomposizione', 'definizione', 'perdita_peso'].forEach(function (ob) {
    assert.strictEqual(ctx.regole({ ...F16C, obiettivo: ob }).caffeinaMg, 0, ob);
    assert.doesNotMatch(ctx.sezione({ ...F16C, obiettivo: ob }, 150), /\*\*Caffeina\*\*/, ob);
  });
});

test('creatina: niente per perdita_peso e definizione sotto i 55 anni', () => {
  assert.strictEqual(ctx.regole(DONNA_PP).creatina, false);
  assert.strictEqual(ctx.regole({ ...F16C, obiettivo: 'definizione' }).creatina, false);
  assert.doesNotMatch(ctx.sezione(DONNA_PP, 132), /Creatina monoidrato/);
});

test('creatina per età: 55+ o menopausa, con pesi e almeno 3 sedute (Reg. UE 2017/672)', () => {
  const over = { ...F16C, eta: 58, obiettivo: 'perdita_peso' };
  assert.strictEqual(ctx.regole(over).creatinaMotivo, 'eta');
  assert.match(ctx.sezione(over, 180), /dopo i 55 anni \(Regolamento UE 2017\/672\)/);
  assert.strictEqual(ctx.regole({ ...over, attrezzatura: 'corpo_libero' }).creatina, false);
  assert.strictEqual(ctx.regole({ ...over, giorni: 2 }).creatina, false);
  const meno = { ...DONNA_PP, eta: 52, faseVita: 'menopausa' };
  assert.strictEqual(ctx.regole(meno).creatinaMotivo, 'eta');
  assert.strictEqual(ctx.regole({ ...meno, faseVita: 'perimenopausa' }).creatina, false);
});

test('perdita peso: nessun integratore dimagrante; donna: controllo del ferro dal medico', () => {
  const s = ctx.sezione(DONNA_PP, 132);
  assert.match(s, /\*\*Integratori per dimagrire\*\*\n- Nessuno/);
  assert.match(s, /controllare il ferro/);
  assert.doesNotMatch(ctx.sezione(F16C, 164), /ferro:|controllare il ferro/);
});

test('vitamina D: solo rinvio al medico dai 75 anni, mai dosi', () => {
  assert.match(ctx.sezione({ ...F16C, eta: 76 }, 164), /Chiedi al medico se ti serve la vitamina D/);
  assert.doesNotMatch(ctx.sezione(F16C, 164), /se ti serve la vitamina D/);
  assert.doesNotMatch(ctx.sezione({ ...F16C, eta: 76 }, 164), /\bUI\b|microgrammi/);
});

test('decisioni: niente carico, niente 6 g, niente beta-alanina con dose, avvertenza e "non usare" sempre presenti (opzione B)', () => {
  [F16C, DONNA_PP, { ...F16C, eta: 76 }].forEach(function (p) {
    const s = ctx.sezione(p, 150);
    assert.doesNotMatch(s, /\b6 g\b|20 g al giorno|4-6 g/);
    assert.match(s, /Niente fase di carico|Beta-alanina, BCAA/);
    assert.match(s, /Beta-alanina, BCAA, HMB/);
    assert.ok(s.includes('⚠ ' + ctx.AVV));
    assert.match(s, /Non usarle se: hai una malattia renale/);
  });
  assert.match(ctx.sezione(F16C, 164), /Non usarla se: sei in gravidanza o allatti, hai una malattia renale/);
  assert.match(ctx.sezione(F16C, 164), /Non usarla se: sei in gravidanza o allatti, hai malattie del cuore o pressione alta/);
});

test('la sezione del modello viene tolta, quella dell\'app va prima delle note (fixture F16-C)', () => {
  const piano = fs.readFileSync(__dirname + '/fixtures/piano_nutrizionale_f16c.txt', 'utf8');
  assert.match(piano, /## 4 · SUPPLEMENTAZIONE/);
  const out = ctx.applica(piano, F16C, 164);
  assert.doesNotMatch(out, /4 · SUPPLEMENTAZIONE/);
  assert.strictEqual((out.match(/^## SUPPLEMENTAZIONE$/gm) || []).length, 1);
  assert.ok(out.indexOf('## SUPPLEMENTAZIONE') < out.indexOf('NOTE PRATICHE'));
  assert.ok(out.indexOf('## SUPPLEMENTAZIONE') > out.indexOf('GIORNO RIPOSO'));
  const P = ctx.parse(out);
  assert.ok(P.supp, 'la sezione è riconosciuta dal parser');
  const corpo = P.supp.righe.join('\n');
  assert.match(corpo, /Creatina monoidrato/);
  assert.match(corpo, /Solo su indicazione del medico/);
  assert.ok(P.note, 'le note restano');
  assert.ok(P.giorni.allenamento && P.giorni.riposo);
});

test('senza note: la sezione va in fondo; il resto del piano non cambia', () => {
  const t = '# PIANO\n\n## 1) TIMING NUTRIENTI\n- Pre: carboidrati\n\n## 2) INTEGRAZIONE\n- Creatina 5 g\n- Omega-3 2 g\n';
  const out = ctx.applica(t, F16C, 164);
  assert.doesNotMatch(out, /5 g|Omega-3 2 g|INTEGRAZIONE/);
  assert.match(out, /- Pre: carboidrati\n\n## SUPPLEMENTAZIONE/);
});

test('prompt: il modello non scrive più la supplementazione e l\'app aggiunge la sezione dopo i controlli kcal', () => {
  assert.doesNotMatch(html, /SUPPLEMENTAZIONE: cosa e quando/);
  assert.match(html, /4\)NOTE pratiche\. Non scrivere integratori/);
  assert.match(html, /applicaAvvisoKcalOpzioni\(testoNutrizione\);\n[^\n]*applicaNoteMenu[^\n]*\n\s*testoNutrizione = applicaSezioneIntegratori\(testoNutrizione, parametriSalvati, _prot\);/);
});

test('caso di controllo: uomo 45 anni, 75 kg, massa, 4 sedute → creatina sì, caffeina no, proteine 150 g', () => {
  const p = { sesso: 'M', eta: 45, peso: 75, giorni: 4, obiettivo: 'massa', attrezzatura: 'palestra_completa' };
  const r = ctx.regole(p, 150);
  assert.strictEqual(r.creatinaMotivo, 'obiettivo');
  assert.strictEqual(r.caffeinaMg, 0);
  const s = ctx.sezione(p, 150);
  assert.match(s, /Creatina monoidrato/);
  assert.doesNotMatch(s, /\*\*Caffeina\*\*|Integratori per dimagrire|controllare il ferro|vitamina D \(/);
  assert.match(s, /non raggiungi 150 g di proteine al giorno/);
});
