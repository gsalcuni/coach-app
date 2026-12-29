// Decisione A (24/12/2026): il modello riconosce ciò che l'utente dichiara, la frase sul medico la scrive il codice.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const ctx = {}; vm.createContext(ctx);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('COACH-REGOLE') + ';this.X={togliRinviiMedicoDocumento,dichiarazioniSalute,applicaFraseSalute,estraiSegnaleSalute,fraseSaluteChat,contestoSaluteChat,nienteDaDichiarare,istruzioniDocumentoDaPiano,REGOLE_COACH,REGOLA_SALUTE_PIANI,REGOLA_SALUTE_CHAT,REGOLA_PRIORITA_CHAT};', ctx);
const X = ctx.X, arr = v => JSON.parse(JSON.stringify(v));
const fx = f => fs.readFileSync(__dirname + '/fixtures/' + f, 'utf8');
const FIG = /medico|fisioterapist|professionista sanitario|⚠/i;

test('assessment veri del 24/12: tolti "rimanda al professionista" e "porta il referto", resto intatto', () => {
  [['assessment_24dic_f16c.txt', /McKenzie/], ['assessment_24dic_f16e.txt', /Porta il referto/]].forEach(([f, via]) => {
    const corpo = fx(f).split(/\n={20,}\nI piani sono/)[0];
    assert.match(corpo, via);
    const out = X.togliRinviiMedicoDocumento(corpo);
    assert.doesNotMatch(out, via); assert.doesNotMatch(out, FIG);
    const perse = corpo.split('\n').filter(l => l.trim() && !out.includes(l));
    assert.ok(perse.length <= 2, 'righe cambiate: ' + perse.join('\n'));
    assert.match(out, /BMI: 24,0/); assert.match(out, /PROIEZIONE/);
  });
  const e = X.togliRinviiMedicoDocumento(fx('assessment_24dic_f16e.txt'));
  assert.match(e, /La mobilità toracica con foam roller \*prima\* dell'allenamento supporta/, 'tolto solo l\'avviso ⚠, non la frase');
  assert.match(e, /non sostituiscono il parere del medico/, 'l\'avvertenza finale non cambia');
});

test('filtro: qualunque verbo, rinvio tra parentesi, nessun falso positivo', () => {
  const t = X.togliRinviiMedicoDocumento;
  ['Senti cosa ne pensa il fisioterapista.', 'Serve un parere clinico prima di iniziare.', 'Meglio una visita medica.', 'Affidati a un professionista sanitario.'].forEach(f => assert.strictEqual(t(f), '', f));
  assert.strictEqual(t('Fai il Glute Bridge prima di ogni seduta (consulta un fisioterapista).'), 'Fai il Glute Bridge prima di ogni seduta.');
  ['Lancio della palla medica 3x10.', 'Valori tipici degli atleti professionisti.', 'Lavoro specialistico sui glutei (Du 2023).', 'Una valutazione della postura ogni 4 settimane.', 'Controllo del bacino in ogni ripetizione.']
    .forEach(f => assert.strictEqual(t(f), f, f));
});

test('riconoscimento: campo compilato = frase sempre; il modello può aggiungere, mai togliere né inventare', () => {
  const D = (l, a, r) => arr(X.dichiarazioniSalute({ limitazioni: l, preferenze_alimentari: a }, r));
  assert.deepStrictEqual(D('protrusione L5-S1', '', 'NESSUNA'), ['protrusione L5-S1'], 'il modello non può toglierla');
  assert.deepStrictEqual(D('protrusione L5-S1', '', ''), ['protrusione L5-S1'], 'nemmeno se non risponde');
  assert.deepStrictEqual(D('', 'non mangio carne, sono diabetico', 'sono diabetico'), ['sono diabetico']);
  assert.deepStrictEqual(D('Protrusione L5-S1.', 'sono diabetico', 'protrusione l5-s1 | sono diabetico'), ['Protrusione L5-S1', 'sono diabetico'], 'niente doppioni');
  assert.deepStrictEqual(D('', 'amo la pizza', 'iperlordosi lombare'), [], 'non inventa e non usa le foto');
  assert.deepStrictEqual(D('', 'mangio carne', 'arne'), [], 'solo parole intere');
  ['', 'nessuna', 'Nessuna.', 'no', 'NO!', '-', 'n/a', 'nessuna limitazione', 'nessun problema fisico', 'niente di particolare', 'non ho limitazioni', 'tutto ok'].forEach(x => assert.deepStrictEqual(D(x, '', 'NESSUNA'), [], x));
  ['nessuna protrusione, ma dolore al ginocchio', 'no squat per dolore', 'ernia'].forEach(x => assert.strictEqual(D(x, '', '').length, 1, x));
});

test('frase nel documento: una sola, prima della sezione 1, dopo il filtro', () => {
  const p = { limitazioni: 'protrusione L5-S1' };
  const out = X.applicaFraseSalute('# TITOLO\n\n---\n\n## 1 · SOMATOTIPO\nTesto.', p, { salute_dichiarata: ['protrusione L5-S1'] });
  assert.strictEqual(out, "# TITOLO\n\n---\n\n**Nota sulla salute:** Hai dichiarato: protrusione L5-S1. L'app non valuta patologie e non sostituisce il medico: confrontati con lui prima di iniziare.\n\n---\n\n## 1 · SOMATOTIPO\nTesto.");
  assert.strictEqual(X.applicaFraseSalute('## 1\nTesto', { limitazioni: 'nessuna' }, { salute_dichiarata: [] }), '## 1\nTesto');
  assert.match(X.applicaFraseSalute('## 1\nTesto', p, {}), /Hai dichiarato: protrusione L5-S1/, 'assessment salvati prima del 24/12');
  assert.match(html, /salute_dichiarata: dichiarazioniSalute\(parametriSalvati, getVal\(lines1, 'SALUTE:'\)\)/);
  assert.match(html, /3\. SALUTE: \$\{ISTRUZIONE_SALUTE_ASSESSMENT\}/);
});

test('chat: segnale letto e mai mostrato, frase una volta per limitazione', () => {
  const E = (r, u) => arr(X.estraiSegnaleSalute(r, u));
  const u = 'Da ieri mi fa male il ginocchio, posso allenarmi?';
  assert.deepStrictEqual(E('[[SALUTE: mi fa male il ginocchio]]\nVediamo.', u), { testo: 'Vediamo.', voci: ['mi fa male il ginocchio'] });
  assert.deepStrictEqual(E('[[SALUTE: protrusione]]\nVediamo.', u), { testo: 'Vediamo.', voci: [] }, 'parole non dette dall\'utente');
  ['[[salute : mi fa male il ginocchio]\nOk.', '[[SALUTE: mi fa male il ginocchio\nOk.', '[[ SALUTE: mi fa male il ginocchio ]] Ok.', 'Ok.\n[[SALUTE: mi fa male il ginocchio]]'].forEach(r => {
    assert.strictEqual(E(r, u).testo, 'Ok.', r); assert.strictEqual(E(r, u).voci.length, 1, r); });
  assert.deepStrictEqual(E('Niente segnale. La SALUTE: conta.', u), { testo: 'Niente segnale. La SALUTE: conta.', voci: [] });
  const s = [];
  const f1 = X.fraseSaluteChat(['mi fa male il ginocchio'], s, ['protrusione L5-S1']);
  assert.match(f1, /Hai segnalato: mi fa male il ginocchio\. L'app non valuta patologie e non sostituisce il medico: confrontati con lui\. Se vuoi che la scelta degli esercizi la consideri, aggiungila all'assessment\./);
  assert.strictEqual(X.fraseSaluteChat(['mi fa male il ginocchio'], s, []), '', 'non si ripete');
  assert.doesNotMatch(X.fraseSaluteChat(['protrusione'], s, ['protrusione L5-S1']), /aggiungila/);
  assert.match(X.contestoSaluteChat(s), /mi fa male il ginocchio; protrusione/);
  assert.strictEqual(X.contestoSaluteChat([]), '');
});

test('chat: i rinvii del modello restano e non passano dal filtro dell\'assessment', () => {
  const i = html.indexOf('const segnale = estraiSegnaleSalute(risposta, testo);');
  const fine = html.indexOf('registraInMemoria(testo, risposta, tsInvio, aggiunte);', i);
  assert.ok(i > 0 && fine > i);
  assert.ok(!html.slice(i, fine).includes('togliRinviiMedicoDocumento'));
  assert.match(X.REGOLA_SALUTE_CHAT, /chiamare i soccorsi \(112\)/);
  assert.ok(html.slice(i, fine).indexOf('chatHistory.push') > 0, 'lo storico riceve il testo senza segnale e senza frase');
});

test('coerenza dei prompt: nessuna istruzione che chieda ad assessment e piani di rinviare al medico', () => {
  const R = html.match(/const REGOLA_AFFERMAZIONI = '([^\n]*)';/)[1];
  const invito = /(?:^|[^n]\s)(?:rinvia|rimanda|rimandalo|consiglia di consultare)[^.]{0,20}\b(?:medico|fisioterapista)/i;
  [R, X.REGOLE_COACH.replace(/\(per esempio "rinvia al medico[^)]*\)/, ''), X.REGOLA_SALUTE_PIANI, X.istruzioniDocumentoDaPiano('', { livello: 'intermedio' })].forEach((t, k) => assert.doesNotMatch(t, invito, 'testo ' + k));
  assert.match(X.istruzioniDocumentoDaPiano('', {}), /non riportare l'avviso ⚠ del piano/);
  assert.match(X.REGOLA_PRIORITA_CHAT, /LIMITAZIONI SEGNALATE DALL'UTENTE IN QUESTA CONVERSAZIONE/);
});
