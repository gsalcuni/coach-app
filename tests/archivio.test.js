// Archivio (29/12/2026): dopo una lettura fallita non si scrive mai; backup controllati; lettere accentate; avvisi urgenti intatti.
// Qui si esegue il codice dell'app, non se ne cerca il testo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const blocco = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const fn = n => { const m = html.match(new RegExp('\\n((?:async )?function ' + n + '\\([\\s\\S]*?\\n\\})')); assert.ok(m, n + ' non trovata'); return m[1]; };
const riga = n => '\n' + html.match(new RegExp('\\n((?:async )?function ' + n + '\\([^\\n]*\\})\\n'))[1];
const J = v => JSON.parse(JSON.stringify(v));

// Archivio finto: archivio[bin] = testo salvato; guasto(op, bin, n) decide se la chiamata n fallisce
function ambiente(archivio, guasto) {
  const c = { console: { log() {}, warn() {}, error() {} }, archivio, messaggi: [], domande: [], confirm: d => { c.domande.push(d); return c.risposta !== false; }, renderEsercizi() {}, aggiungiMessaggio: (r, x) => c.messaggi.push(x), scritture: [], letture: 0, setTimeout: f => { f(); }, BIN_ALLENAMENTO: 'allenamento', BIN_DIARIO: 'diario', BIN_MEMORIA: 'memoria', MEMORIA_USER_ID: 'u' };
  c.proxyCall = async function (q) {
    if (q.op === 'get') c.letture++;
    const g = guasto && guasto(q.op, q.bin, c.letture);
    if (g === 'rete') throw new Error('rete');
    if (g) return { status: g, data: { error: 'x' } };
    if (q.op === 'get') return { status: 200, data: { payload: archivio[q.bin] === undefined ? null : archivio[q.bin] } };
    if (q.op === 'set') { if (c.suSet) { const x = c.suSet(q); if (x) return x; } archivio[q.bin] = q.value; c.scritture.push(q); return { status: 200, data: { ok: true } }; }
    const o = JSON.parse(archivio[q.bin] || '{}'); Object.assign(o, q.entries || { [q.key]: q.value }); archivio[q.bin] = JSON.stringify(o); c.scritture.push(q);
    return { status: 200, data: { ok: true } };
  };
  vm.createContext(c);
  vm.runInContext(blocco('ARCHIVIO') + ['binSet', 'binPatch', 'binPatchMulti', 'leggiDiario', 'caricaDiario', 'leggiStorico', 'salvaStoricoLocale', 'importaBackup', 'avvisaMemoria', 'aggiungiAStorico', 'compattaAssessment', 'salvaNuovoAssessment', 'caricaMemoria', 'registraInMemoria', 'salvaMemoria'].map(fn).join('\n') + '\n' +
    blocco('MEMORIA').replace(/const MEMORIA_USER_ID[^\n]*/, '') + '\nlet storico = {}, storicoLetto = false, storicoGiro = 0, storicoLettura = null, memoria = memoriaVuota(), memoriaLetta = false, memoriaAttiva = true, memoriaInAttesa = [], avvisoMemoriaDato = false, memoriaLettura = null, memoriaCoda = Promise.resolve(); var chiamaClaude = async () => ({ testo: "P" }), promptProfilo = () => "", validaProfilo = t => ({ nuovo: 1 }), memoriaInAggiornamento = false;\n' + fn('aggiornaProfiloMemoria') + riga('assicuraStorico') +
    '\nthis.X = { binLeggi, binGet, binLeggiDati, binLeggiOggetto, motivoBackupNonValido, riepilogoArchivio, leggiDiario, caricaDiario, assicuraStorico, salvaStoricoLocale, salvaNuovoAssessment, caricaMemoria, registraInMemoria, importaBackup, leggiStorico, aggiornaProfiloMemoria, coda: () => memoriaCoda, stato: () => ({ storico, storicoLetto, memoria, memoriaLetta }), metti: (k, v) => { storico[k] = v; } };', c);
  return c;
}

test('lettura: vuoto e fallito sono due risposte diverse', async () => {
  assert.deepStrictEqual(J(await ambiente({}).X.binLeggi('diario')), { ok: true, testo: null });
  assert.deepStrictEqual(J(await ambiente({}, () => 500).X.binLeggi('diario')), { ok: false, testo: null });
  assert.deepStrictEqual(J(await ambiente({}, () => 'rete').X.binLeggi('diario')), { ok: false, testo: null });
  assert.strictEqual((await ambiente({ diario: '{rotto' }).X.binLeggiDati('diario')).ok, false, 'testo illeggibile = non si scrive');
  assert.strictEqual((await ambiente({ allenamento: '[]' }).X.binLeggiOggetto('allenamento')).ok, false);
  assert.strictEqual(await ambiente({ diario: '[1]' }).X.binGet('diario'), '[1]', 'binGet resta com\'era');
  assert.strictEqual(await ambiente({}, () => 500).X.binGet('diario'), null);
});

test('lettura: si riprova dopo un guasto passeggero, non con l\'accesso scaduto', async () => {
  const c = ambiente({ diario: '[1]' }, (op, b, n) => n < 3 ? 503 : 0);
  assert.deepStrictEqual(J(await c.X.binLeggiDati('diario', 3)), { ok: true, dati: [1] });
  assert.strictEqual(c.letture, 3);
  const s = ambiente({ diario: '[1]' }, () => 401);
  assert.strictEqual((await s.X.binLeggi('diario', 3)).ok, false);
  assert.strictEqual(s.letture, 1);
});

test('diario: elenco reale, bin nuovo, contenuto inatteso', async () => {
  for (const [raw, ok, n] of [[undefined, true, 0], ['{}', true, 0], ['[]', true, 0], ['[{"data":"2026-11-14"}]', true, 1], ['{rotto', false, 0], ['  ', false, 0], ['', true, 0], ['{"a":1}', false, 0]]) {
    const r = await ambiente({ diario: raw }).X.leggiDiario();
    assert.strictEqual(r.ok, ok, 'caso ' + raw); assert.strictEqual(r.voci.length, n, 'caso ' + raw);
  }
  assert.deepStrictEqual(J(await ambiente({}, () => 500).X.caricaDiario()), []);
});

test('diario: il pulsante Salva si ferma prima di scrivere se la lettura non è riuscita', () => {
  const p = html.slice(html.indexOf('const letto = await leggiDiario(3);'), html.indexOf('await salvaDiario(voci.slice(0, 90))'));
  assert.ok(p.indexOf('if (!letto.ok)') >= 0 && p.indexOf('return;') > p.indexOf('if (!letto.ok)') && p.indexOf('letto.voci.filter') > p.indexOf('return;'));
  assert.ok(!/=\s*await caricaDiario\(\);[\s\S]{0,200}salvaDiario\(/.test(html));
});

test('carichi: con l\'archivio non letto non si salva, poi si riprende senza perdere nulla', async () => {
  let giu = true;
  const c = ambiente({ allenamento: JSON.stringify({ Panca_PUSH: [{ ts: 1 }, { ts: 2 }] }) }, () => giu ? 500 : 0);
  c.X.metti('Panca_PUSH', [{ ts: 3 }]);
  assert.strictEqual(await c.X.assicuraStorico(), false);
  assert.strictEqual(await c.X.salvaStoricoLocale('Panca_PUSH'), false);
  assert.strictEqual(c.scritture.length, 0);
  giu = false;
  assert.strictEqual(await c.X.assicuraStorico(), true);
  assert.strictEqual(c.X.stato().storico.Panca_PUSH.length, 2, 'tornano i carichi già salvati');
  assert.strictEqual(await c.X.salvaStoricoLocale(), false, 'senza chiave non si scrive tutto l\'archivio');
});

const A = (d, x) => Object.assign({ completato: true, data: d, parametri: { peso: 82, altezza: 185, eta: 49 }, foto: { frontale: 'f' + d }, report: { somatotipo: 'x', piano_allenamento_completo: 'y' } }, x);
test('assessment: lettura fallita = nessuna scrittura; riuscita = il precedente va nello storico', async () => {
  const vecchi = { assessment: A('2026-12-01'), assessment_storico: [A('2026-11-01')], Panca_PUSH: [{ ts: 1 }] };
  let giu = true;
  const c = ambiente({ allenamento: JSON.stringify(vecchi) }, () => giu ? 502 : 0);
  assert.strictEqual(await c.X.salvaNuovoAssessment(A('2026-12-29')), false);
  assert.strictEqual(c.scritture.length, 0); assert.deepStrictEqual(JSON.parse(c.archivio.allenamento), vecchi);
  giu = false;
  assert.strictEqual(await c.X.salvaNuovoAssessment(A('2026-12-29')), true);
  let o = JSON.parse(c.archivio.allenamento);
  assert.strictEqual(o.assessment.data, '2026-12-29'); assert.deepStrictEqual(o.assessment_storico.map(x => x.data), ['2026-12-01', '2026-11-01']); assert.deepStrictEqual(o.Panca_PUSH, [{ ts: 1 }]);
  // risposta persa: riprovare non duplica
  assert.strictEqual(await c.X.salvaNuovoAssessment(A('2026-12-29')), true);
  o = JSON.parse(c.archivio.allenamento);
  assert.deepStrictEqual(o.assessment_storico.map(x => x.data), ['2026-12-01', '2026-11-01']);
});

test('memoria della chat: una lettura fallita non cancella lo storico salvato', async () => {
  const m = { userId: 'u', storico: [{ r: 'user', t: 'vecchio', ts: '2026-12-01' }, { r: 'assistant', t: 'risposta', ts: '2026-12-01' }], profilo: { a: 1 } };
  let giu = true;
  const c = ambiente({ memoria: JSON.stringify(m) }, () => giu ? 500 : 0);
  await c.X.caricaMemoria(); await c.X.registraInMemoria('d1', 'r1');
  assert.strictEqual(c.scritture.length, 0); assert.deepStrictEqual(JSON.parse(c.archivio.memoria), m);
  giu = false;
  await c.X.registraInMemoria('d2', 'r2');
  assert.deepStrictEqual(JSON.parse(c.archivio.memoria).storico.map(x => x.t), ['vecchio', 'risposta', 'd1', 'r1', 'd2', 'r2']);
  assert.deepStrictEqual(JSON.parse(c.archivio.memoria).profilo, { a: 1 });
});

test('lettura: una risposta 200 senza "payload" non è un archivio vuoto', async () => {
  const c = ambiente({ diario: '[1]' }); c.proxyCall = async () => ({ status: 200, data: { error: 'x' } });
  assert.strictEqual((await c.X.binLeggi('diario')).ok, false);
});

test('apertura lenta: importazione o salvataggio nel frattempo non vengono cancellati dalla lettura che arriva dopo', async () => {
  const vecchio = JSON.stringify({ Panca_PUSH: [{ data: '2026-12-01', peso: 60, ripetizioni: 8, ts: 1 }] });
  const c = ambiente({ allenamento: vecchio }); let libera;
  const vera = c.proxyCall; let prima = true;
  c.proxyCall = q => q.op === 'get' && prima ? (prima = false, new Promise(r => { libera = () => r({ status: 200, data: { payload: vecchio } }); })) : vera(q);
  const avvio = c.X.leggiStorico(3);
  assert.strictEqual(await c.X.importaBackup({ Panca_PUSH: [{ data: '2026-12-29', peso: 88, ripetizioni: 5, ts: 2 }] }), 'Backup importato ✓');
  libera(); await avvio;
  assert.strictEqual(c.X.stato().storicoLetto, false, 'la lettura vecchia si scarta: chi salva rilegge prima');
  await c.X.assicuraStorico(); assert.strictEqual(c.X.stato().storico.Panca_PUSH[0].peso, 88);
  // due richieste durante l'avvio: una sola lettura, entrambe riuscite
  const d = ambiente({ allenamento: vecchio });
  assert.deepStrictEqual(await Promise.all([d.X.leggiStorico(3), d.X.assicuraStorico()]), [true, true]); assert.strictEqual(d.letture, 1);
});

test('memoria: i messaggi non salvati aspettano, l\'utente è avvisato una volta sola', async () => {
  const c = ambiente({ memoria: JSON.stringify({ userId: 'u', storico: [{ r: 'user', t: 'v', ts: '2026-12-01' }], profilo: null }) }, (op, b, n) => c.giu ? 500 : 0); c.giu = true;
  await c.X.registraInMemoria('d1', 'r1'); await c.X.registraInMemoria('d2', 'r2');
  assert.strictEqual(c.messaggi.length, 1); assert.match(c.messaggi[0], /non viene salvata/);
  c.giu = false; await c.X.registraInMemoria('d3', 'r3');
  assert.deepStrictEqual(JSON.parse(c.archivio.memoria).storico.map(x => x.t), ['v', 'd1', 'r1', 'd2', 'r2', 'd3', 'r3']);
});

test('memoria: due messaggi ravvicinati dopo un guasto si salvano entrambi, anche se una conferma si perde', async () => {
  const m = { userId: 'u', storico: Array.from({ length: 8 }, (_, i) => ({ r: i % 2 ? 'assistant' : 'user', t: 'v' + i, ts: '2026-12-0' + (i + 1) })), profilo: { a: 1 } };
  const c = ambiente({ memoria: JSON.stringify(m) }, () => c.giu ? 500 : 0); c.giu = true;
  await c.X.caricaMemoria(); c.giu = false;
  await Promise.all([c.X.registraInMemoria('d1', 'r1'), c.X.registraInMemoria('d2', 'r2')]);
  assert.deepStrictEqual(JSON.parse(c.archivio.memoria).storico.map(x => x.t).slice(8), ['d1', 'r1', 'd2', 'r2']);
  const vera = c.proxyCall; c.proxyCall = async q => { await vera(q); return { status: 504, data: null }; };
  await c.X.registraInMemoria('d3', 'r3'); c.proxyCall = vera; await c.X.registraInMemoria('d4', 'r4');
  assert.deepStrictEqual(JSON.parse(c.archivio.memoria).storico.map(x => x.t).slice(8), ['d1', 'r1', 'd2', 'r2', 'd3', 'r3', 'd4', 'r4'], 'nessun doppione');
});

test('memoria: conversazione e profilo salvati nello stesso momento non si cancellano', async () => {
  const c = ambiente({ memoria: JSON.stringify({ userId: 'u', storico: Array.from({ length: 8 }, (_, i) => ({ r: i % 2 ? 'assistant' : 'user', t: 'v' + i, ts: '2026-12-0' + (i + 1) })), profilo: null }) });
  // come il proxy vero: legge, aspetta, riscrive tutto
  c.proxyCall = async q => { const o = JSON.parse(c.archivio.memoria); await new Promise(r => setImmediate(r)); if (q.op === 'get') return { status: 200, data: { payload: JSON.stringify(o) } }; Object.assign(o, q.entries); c.archivio.memoria = JSON.stringify(o); return { status: 200, data: { ok: true } }; };
  await c.X.caricaMemoria();
  await Promise.all([c.X.registraInMemoria('d1', 'r1'), c.X.aggiornaProfiloMemoria()]); await c.X.coda();
  const m = JSON.parse(c.archivio.memoria); assert.strictEqual(m.storico.length, 10); assert.deepStrictEqual(m.profilo, { nuovo: 1 });
});

const CARICO = { data: '2026-12-01', peso: 60, ripetizioni: 8, serie: 4, note: '', ts: 1 };
test('backup: si accettano quelli veri, si rifiutano vuoti e file estranei', () => {
  const X = ambiente({}).X;
  for (const ok of [{ Panca_PUSH: [CARICO] }, { assessment: A('2026-12-01'), assessment_storico: [], 'Face Pull': [] }, { assessment: null, Panca: [CARICO] }, { Trazioni: [Object.assign({}, CARICO, { peso: -20, ripetizioni: 8 })] }, { Panca: [{ data: '2026-08-15', peso: 0, ripetizioni: 0, serie: null, note: 'solo nota', ts: 1 }] }, { assessment: A('2026-12-01'), assessment_storico: [A('2026-11-01')], Panca: [CARICO, CARICO] }]) assert.strictEqual(X.motivoBackupNonValido(ok), '');
  for (const no of [[], {}, null, 5, 'x', [CARICO], { nome: 'package', version: 1 }, { assessment: 'x' }, { assessment_storico: {} }, { Panca: [1, 2] }, { contatti: [{ nome: 'Anna' }] }, { eventi: [{ data: '2026-12-01', titolo: 'x' }] }, { Panca: [] }, { assessment: { completato: true, data: '2026-12-01' } }, { assessment: { completato: true, parametri: {}, report: {} } }, { Panca: [CARICO], assessment_storico: ['x'] }, { assessment: {} }, { assessment: A('2026-12-01', { report: { iam: 5, piano_dieta: 'x' } }) }, { assessment: A('2026-99-99') }, { Panca: [Object.assign({}, CARICO, { data: '2026-02-30' })] }, { Panca: [Object.assign({}, CARICO, { peso: 'pesante' })] }, { Panca: [Object.assign({}, CARICO, { note: 7 })] }, { misure: [{ data: '2026-11-01', peso: null }] }, { eventi: [{ data: '2026-01-01', note: 'Dentista' }] }, { assessment: A('2026-12-01', { parametri: { peso: 82, altezza: 185, eta: '20 mesi' } }) }, { Panca: [Object.assign({}, CARICO, { peso: 0, ripetizioni: 0 })] }, { assessment: A('2026-12-01', { parametri: { peso: 'Infinity', altezza: '185', eta: '49' } }) }, { assessment: A('2026-12-01', { parametri: { peso: '82', altezza: '185', eta: '12' } }) }]) assert.notStrictEqual(X.motivoBackupNonValido(no), '', JSON.stringify(no));
  assert.strictEqual(X.riepilogoArchivio({ Panca_PUSH: [{}, {}], b: [], assessment: A('2026-12-26') }), '2 registrazioni di 1 esercizio (Panca), assessment del 2026-12-26');
});

test('backup: annullato, rifiutato, conferma persa, archivio muto', async () => {
  const prima = { Panca_PUSH: [CARICO], assessment: A('2026-12-26') }, file = { Squat_PUSH: [Object.assign({}, CARICO, { peso: 88 })] };
  const nuovo = async () => { const c = ambiente({ allenamento: JSON.stringify(prima) }); await c.X.assicuraStorico(); return c; };
  let c = await nuovo(); c.risposta = false;
  assert.strictEqual(await c.X.importaBackup(file), 'Importazione annullata.'); assert.deepStrictEqual(JSON.parse(c.archivio.allenamento), prima); assert.match(c.domande[0], /Ora: 1 registrazione di 1 esercizio \(Panca\)[\s\S]*Dopo: 1 registrazione di 1 esercizio \(Squat\)/);
  c = await nuovo(); c.suSet = () => ({ status: 500, data: {} });
  assert.match(await c.X.importaBackup(file), /non importato, i dati attuali restano/);
  c = await nuovo(); c.suSet = q => { c.archivio[q.bin] = q.value; return { status: 504, data: null }; };
  assert.strictEqual(await c.X.importaBackup(file), 'Backup importato ✓'); assert.strictEqual(c.X.stato().storicoLetto, false, 'i dati in memoria non valgono più');
  c = await nuovo(); c.suSet = () => ({ status: 200, data: { ok: true, da_verificare: true } });
  assert.match(await c.X.importaBackup(file), /non importato, i dati attuali restano/, 'conferma illeggibile e archivio invariato');
  c = await nuovo(); c.suSet = q => { c.archivio[q.bin] = q.value; const v = c.proxyCall; c.proxyCall = async x => x.op === 'get' ? { status: 503, data: {} } : v(x); return { status: 504, data: null }; };
  assert.match(await c.X.importaBackup(file), /^Non so se/);
  const e = await nuovo(); e.suSet = q => { e.archivio[q.bin] = JSON.stringify(Object.assign(JSON.parse(q.value), { Curl_PULL: [CARICO] })); return { status: 504, data: null }; };
  assert.match(await e.X.importaBackup(file), /^Esito incerto/); assert.strictEqual(c.X.stato().storicoLetto, false, 'il prossimo salvataggio rilegge prima');
});

const R = { console: { info() {}, warn() {}, log() {} } }; vm.createContext(R);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC', 'INTEGRATORI', 'COACH-REGOLE'].map(blocco).join('\n') + ';this.n = normalizzaAvvisiLimitazione; this.A = AVVISO_LIMITAZIONE; this.togli = togliRinviiMedicoDocumento; this.perChat = pianoPerChat; this.verifica = verificaAvvisiPiano; this.polpacci = applicaVariantePolpacci; this.progressione = applicaProgressione; this.dosi = correggiDosi; this.rimetti = rimettiAvvisi; this.emergenze = t => proteggiAvvisi(String(t).replace(/^#+ */, ""), true).salvati;', R);
test('avvisi urgenti e sanitari: restano parola per parola, in chat e nei documenti', () => {
  for (const f of ['⚠ Fermati subito e chiama il 112.', '⚠ Dolore al petto: vai al pronto soccorso.', '⚠ In gravidanza non usare la caffeina.', '⚠ Se prendi farmaci per la pressione chiedi al medico.', 'Nota. ⚠ Chiama il 118 e poi valuta con il medico. Fine.'])
    for (const chat of [false, true]) assert.strictEqual(R.n(f, chat), f);
  assert.strictEqual(R.n('| Panca | 3x8 | ⚠ Con dolore al petto chiama il 112 |'), '| Panca | 3x8 | ⚠ Con dolore al petto chiama il 112 |');
});
test('avvisi in chat: resta tutto ciò che non è solo un invito a valutare con un medico', () => {
  for (const f of ['⚠ Non superare 200 mg di caffeina per dose.', '⚠ Sei allergico alle uova: non usarle.', '⚠ Hai dormito 4 ore: oggi riduci il carico.', '⚠ Interrompi l\'esercizio se senti formicolio alla gamba.', '⚠ Con cautela: massimo 5 g al giorno.', '⚠ Per sicurezza non guidare e fatti accompagnare in ospedale.', '⚠ Fatti valutare dal medico oggi stesso.', '⚠ Con la tua asma fermati subito e consulta il medico.', '⚠ Con la tua L5-S1 valuta con il medico.', '⚠ Valuta con il medico: potrebbe essere una frattura.', '⚠ Valuta con il medico se il dolore scende nella gamba.']) assert.strictEqual(R.n(f, true), f);
  for (const f of ['⚠ Da valutare con il fisioterapista.', '⚠ Va valutato con un medico prima di eseguirlo.', '⚠ Indica prudenza.', '⚠ Consulta un medico o un fisioterapista prima di eseguire.', '⚠ Da valutare con un medico specialista prima di eseguire.']) assert.strictEqual(R.n(f, true), R.A + '.', f);
});
test('un avviso di emergenza sopravvive anche ai filtri dopo: assessment e piano passato alla chat', () => {
  const f = '⚠ Se hai dolore al petto chiama il 112 e avvisa il medico.';
  assert.strictEqual(R.togli('Riposa.\n' + f), 'Riposa.\n' + f);
  const g = '⚠ Se prendi farmaci per la pressione chiedi al medico.'; assert.strictEqual(R.togli('Riposa.\n' + g), 'Riposa.\n' + g);
  assert.strictEqual(R.togli('Riposa. Consulta il medico. ' + f).trim(), 'Riposa. ' + f, 'nella stessa riga si toglie solo il rinvio generico');
  assert.strictEqual(R.togli('Riposa. Consulta il medico.').trim(), 'Riposa.', 'il rinvio generico si toglie come prima');
  const calf = '## GIORNO 4 — Gambe\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Calf raise in piedi | 3x12 | Sali piano. ⚠ Se hai dolore al petto chiama il 112 |';
  const v = R.polpacci(calf, { limitazioni: 'protrusione L5-S1', attrezzatura: 'palestra_completa' });
  assert.ok(!/in piedi/.test(v) && /⚠ Se hai dolore al petto chiama il 112 \|/.test(v), v);
  assert.ok(!/⚠/.test(R.polpacci(calf.replace(/⚠[^|]*/, R.A + ' '), { limitazioni: 'protrusione L5-S1', attrezzatura: 'palestra_completa' })), 'l\'avviso sulle limitazioni si toglie come prima');
  const piano = '## GIORNO 1 — Push\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Panca piana | 3x8 | Scapole ⚠ Con dolore al petto chiama il 112 |\n| 2 | Stacchi con bilanciere | 3x8 | ' + R.A + ' |';
  assert.match(R.perChat(R.n(piano)), /Panca piana 3x8 \(⚠ Con dolore al petto chiama il 112\); Stacchi con bilanciere 3x8 ⚠/);
  assert.deepStrictEqual(J(R.verifica(piano.replace('Panca piana', 'Shoulder press con manubri'))), [], 'non chiede di togliere un avviso sanitario');
});
test('un avviso sanitario resta intero: parentesi, progressione, dosi in chat', async () => {
  const f = '⚠ In gravidanza puoi allenarti (solo se il medico lo autorizza).';
  assert.strictEqual(R.togli('Riposa (parere del medico). ' + f), 'Riposa. ' + f);
  const p = R.progressione('**Progressione:** aumenta di 2 kg. ⚠ Se senti dolore al petto chiama il 112.\n\nFine.', { livello: 'intermedio' });
  assert.match(p, /⚠ Se senti dolore al petto chiama il 112\./); assert.ok(!/2 kg/.test(p));
  const d = 'La melatonina aiuta. Prendi 5 mg di melatonina.\n⚠ Se hai preso 500 mg di melatonina chiama subito il 112.';
  for (const riscritta of ['La melatonina può aiutare ad addormentarsi, dicono gli studi.', null]) {
    const r = await R.dosi(d, ['la melatonina serve?'], async () => { if (riscritta === null) throw new Error('x'); return riscritta; });
    assert.match(r, /⚠ Se hai preso 500 mg di melatonina chiama subito il 112\./); assert.ok(!/Prendi 5 mg/.test(r), r);
  }
});
test('riscrittura del modello: un avviso perso torna in cima, uno presente non si ripete', () => {
  const f = '⚠ Chiama il 112 (Rossi 2020).';
  assert.strictEqual(R.rimetti('Testo.\n⚠ Chiama il 112.', [f]), 'Testo.\n⚠ Chiama il 112.', 'tolta solo la citazione: non si ripete');
  assert.strictEqual(R.rimetti('Testo.', [f]), f + '\n\nTesto.'); assert.strictEqual(R.rimetti('Testo.', []), 'Testo.');
  assert.strictEqual(R.rimetti('⚠ Fermati subito.', ['⚠ Fermati subito (chiama il 112).']), '⚠ Fermati subito (chiama il 112).\n\n⚠ Fermati subito.');
});
test('112 e 118 sono emergenze solo come numeri da chiamare', () => {
  for (const f of ['- Yogurt greco 112g + mela 150g', '- Yogurt greco 118 g', 'Il 112% del target.', 'Porta il peso al 112 kg.', 'Il totale è di 118 kcal.', 'Vita: 112 cm.', 'Arriva a 112, poi scendi.']) assert.deepStrictEqual(J(R.emergenze(f)), [], f);
  for (const f of ['Chiama il 112.', 'Chiama subito il 118!', '## ⚠ Chiama il 112', 'Contatta il numero unico 112.', 'Vai al pronto soccorso.', '⚠ Se hai dolore al petto + fiato corto chiama il 112', '⚠ Fermati subito (chiama il 112)', 'Con un braccio gonfio recati subito in pronto soccorso.']) assert.strictEqual(R.emergenze(f).length, 1, f);
});
test('dosi in chat: l\'eccezione vale solo per le emergenze', async () => {
  const r = await R.dosi('⚠ Se prendi farmaci limita la melatonina a 5 mg al giorno.', ['la melatonina serve?'], async () => { throw new Error('x'); });
  assert.ok(!/5 mg/.test(r), r);
});
test('collegamento: archivio sostituito = la pagina si ricarica, così nessuna scheda e nemmeno la chat usa i dati vecchi', () => {
  assert.ok(/if \(giro !== storicoGiro\) \{ alert\([^\n]*location\.reload\(\); \}/.test(html));
});
test('backup: elenchi al posto dei numeri rifiutati, storico degli assessment nel riepilogo', () => {
  for (const peso of [[70, 5], '70,9', true, {}]) assert.match(ambiente({}).X.motivoBackupNonValido({ assessment: A('2026-12-01', { parametri: { peso, altezza: 185, eta: 49 } }) }), /non è completo/);
  assert.match(ambiente({}).X.riepilogoArchivio({ assessment: A('2026-12-26'), assessment_storico: [A('2026-12-01')] }), /assessment del 2026-12-26, 1 nello storico$/);
});
test('emergenza solo se sanitaria; trattino dopo il numero', async () => {
  for (const f of ['Come spuntino di emergenza scegli uno yogurt greco.', 'In caso di emergenza tieni una barretta in borsa.', 'Il carico arriva a 112, poi scendi.', 'Per ridurre il rischio di ictus mangia yogurt greco ogni giorno.', 'Omega-3 2 g al giorno contro l\'infarto.']) assert.deepStrictEqual(J(R.emergenze(f)), [], f);
  for (const f of ['⚠ Se hai preso 500 mg di melatonina chiama il 112 – non aspettare', 'Chiama il numero di emergenza.', 'Chiama il 118 - subito.']) assert.strictEqual(R.emergenze(f).length, 1, f);
  const f = '⚠ Se hai preso 500 mg di melatonina chiama il 112 – non aspettare';
  assert.ok((await R.dosi(f, ['ho preso melatonina'], async () => { throw new Error('x'); })).includes(f));
  const riga = '| Melatonina 5 mg | se respiri male chiama il 112 |';
  assert.ok((await R.dosi(riga, ['ho preso melatonina'], async () => { throw new Error('x'); })).includes(riga), 'due colonne della stessa riga');
});
test('storico del backup: con la sola data non è un assessment', () => {
  const X = ambiente({}).X;
  assert.match(X.motivoBackupNonValido({ assessment: A('2026-12-26'), assessment_storico: [{ data: '2026-12-01' }] }), /storico degli assessment/);
  assert.strictEqual(X.motivoBackupNonValido({ assessment: A('2026-12-26'), assessment_storico: [A('2026-12-01')] }), '');
});
test('collegamento: all\'avvio l\'assessment letto si applica subito a tutte le schede', () => {
  assert.ok(/async function caricaStorico\(\) \{[\s\S]{0,700}  applicaAssessmentLetto\(\);\n\}/.test(html));
});
test('assessment salvato mentre la lettura d\'avvio è ancora in corso: vale il nuovo', async () => {
  const c = ambiente({ allenamento: JSON.stringify({ assessment: A('2026-12-01'), Panca_PUSH: [CARICO] }) }); let libera; const vera = c.proxyCall; let prima = true;
  c.proxyCall = q => q.op === 'get' && prima ? (prima = false, new Promise(r => { libera = () => r({ status: 200, data: { payload: JSON.stringify({ assessment: A('2026-12-01') }) } }); })) : vera(q);
  const avvio = c.X.leggiStorico(3);
  assert.strictEqual(await c.X.salvaNuovoAssessment(A('2026-12-29')), true); libera(); await avvio;
  assert.strictEqual(c.X.stato().storico.assessment.data, '2026-12-29'); assert.ok(c.X.stato().storicoLetto && c.X.stato().storico.Panca_PUSH);
});
test('backup: allergie in un formato sconosciuto rifiutate, assenti o normali accettate', () => {
  const X = ambiente({}).X, B = al => X.motivoBackupNonValido({ assessment: A('2026-12-26', { parametri: Object.assign({ peso: 82, altezza: 185, eta: 49 }, al === undefined ? {} : { allergie: al }) }) });
  for (const ok of [undefined, null, { voci: [], altro: '' }, { voci: ['latte'], altro: 'kiwi', interpretate: { kiwi: ['kiwi'] } }]) assert.strictEqual(B(ok), '');
  for (const no of [{ voci: 'latte' }, 'latte', ['latte'], { altro: 'latte' }, { voci: [1] }]) assert.match(B(no), /non è completo/);
});
test('dosi in chat: consiglio di dose e invito urgente nella stessa frase', async () => {
  const no = async () => { throw new Error('x'); };
  const r = await R.dosi('Prendi 5 mg di melatonina ogni sera e se respiri male chiama il 112.', ['la melatonina serve?'], no);
  assert.strictEqual(r, 'Prendi melatonina ogni sera e se respiri male chiama il 112.');
  const f = 'Se hai preso 500 mg di melatonina chiama il 112.'; assert.strictEqual(await R.dosi(f, ['melatonina'], no), f, 'una quantità già presa resta: serve a chi risponde');
});
