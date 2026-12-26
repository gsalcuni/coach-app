// Fonti e citazioni nei documenti (task "Citazioni nei piani", 20/12/2026).
// Passo A: le fonti di ogni chiamata arrivano al documento e il codice scrive il blocco "FONTI CONSULTATE DALL'APP".
// Passo B: restano solo le citazioni di fonti ricevute o fisse dell'app; si toglie solo la citazione, mai la frase.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = (a, z) => html.match(new RegExp('// ' + a + '([\\s\\S]*?)// ' + z))[1];
const log = [];
const ctx = { console: { info: function (m) { log.push(m); }, warn() {}, log() {}, error() {} } };
vm.createContext(ctx);
vm.runInContext(b('SCHEDA-FLEX-START', 'SCHEDA-FLEX-END') + b('COERENZA-START', 'COERENZA-END') + b('INTEGRATORI-START', 'INTEGRATORI-END') +
  ';this.X={fontiFisseCitate,applicaFontiDocumento,senzaFontiDocumento,citazioniSicure,verificaParoleDiCura,unisciFonti,controllaCitazioni,eCitazione,citazioneAmmessa,FONTI_FISSE_APP,CLASSIFICAZIONE_FONTI,etichetteFonti,classificaFonte,togliFormulaGenerica,parsePianoSessioni,righePiano,volumePerGruppo,applicaVolumeGruppi,sezioneIntegratori,applicaSezioneIntegratori,REGOLE_COACH:typeof REGOLE_COACH!=="undefined"?REGOLE_COACH:null};', ctx);
const X = ctx.X;
const ctxP = {}; vm.createContext(ctxP);
vm.runInContext(b('PIANO-PARSE-START', 'PIANO-PARSE-END') + ';this.parse=parsePianoNutrizionale;', ctxP);
const ctxA = {}; vm.createContext(ctxA);
vm.runInContext(b('ASSESSMENT-LIB-START', 'ASSESSMENT-LIB-END') + ';this.cc=callClaudeCompleto;', ctxA);

const fx = n => fs.readFileSync(__dirname + '/fixtures/' + n, 'utf8');
const piano20 = fx('piano_allenamento_20dic.txt');
const nutri12 = fx('piano_nutrizionale_f16c.txt');
const ass20 = fx('assessment_20dic_knowledge.txt');
const FONTI = {
  knowledge: ['ISSN exercise & sports nutrition review update_research and  recommendations.pdf', 'Nutrition and Athletic Performance.pdf', 'CoachApp regole interne v1.txt'],
  web: [{ titolo: 'Protein <b>guide</b>', sito: 'nih.gov', url: 'https://ods.od.nih.gov/x' }]
};
const P = { giorni: 3, durata: 45, livello: 'intermedio', obiettivo: 'performance' };

// ---------------- Passo A ----------------
test('callClaudeCompleto restituisce le fonti della prima chiamata, non quelle delle continuazioni', async () => {
  const risposte = [
    { content: [{ text: 'Prima parte' }], stop_reason: 'max_tokens', fonti_coach: { knowledge: ['A.pdf'], web: [] } },
    { content: [{ text: ' seconda parte.' }], stop_reason: 'end_turn', fonti_coach: { knowledge: ['B.pdf'], web: [] } }
  ];
  let i = 0;
  const f = async () => ({ status: 200, json: async () => risposte[i++] });
  const r = await ctxA.cc(f, [{ role: 'user', content: 'x' }], { sleep: async () => {} });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.fonti)), { knowledge: ['A.pdf'], web: [] });
  const g = async () => ({ status: 200, json: async () => ({ content: [{ text: 'ok' }], stop_reason: 'end_turn' }) });
  assert.strictEqual((await ctxA.cc(g, [{ role: 'user', content: 'x' }], {})).fonti, null, 'senza fonti_coach: null');
});

test('blocco fonti: in fondo, senza file interno, testo semplice, idempotente; nessuna fonte nessun blocco', () => {
  const t = X.applicaFontiDocumento(piano20, FONTI);
  const blocco = t.slice(t.indexOf("## FONTI CONSULTATE DALL'APP"));
  assert.match(blocco, /^## FONTI CONSULTATE DALL'APP\n\n- Studi e linee guida: /);
  assert.match(blocco, /Kerksick 2018/);
  assert.ok(!/regole interne/i.test(blocco), 'il documento interno non si mostra');
  assert.match(blocco, /- Web: Protein bguide\/b \(nih\.gov\)/, 'niente HTML dai titoli web');
  assert.ok(!/&amp;/.test(blocco));
  assert.strictEqual(X.applicaFontiDocumento(t, FONTI), t, 'due volte = una volta');
  // senza fonti ricevute e senza fonti fisse citate: nessun blocco (dal 26/12/2026 le fonti fisse citate nel testo entrano nel blocco)
  const semplice = '# PIANO\n\nTesto senza citazioni.\n';
  assert.strictEqual(X.applicaFontiDocumento(semplice, null), semplice);
  assert.strictEqual(X.applicaFontiDocumento(semplice, { knowledge: ['CoachApp regole interne v1.txt'], web: [] }), semplice, 'solo file interno: nessun blocco');
  assert.ok(!X.applicaFontiDocumento(X.applicaFontiDocumento(semplice, FONTI), { knowledge: [], web: [] }).includes('FONTI CONSULTATE'), 'nuova generazione senza fonti toglie il blocco vecchio');
  assert.strictEqual(X.senzaFontiDocumento(t).trim(), piano20.trim());
});

test('fonti fisse dell\'app: entrano nel blocco solo se il documento le cita, senza doppioni', () => {
  const nomi = function (t) { return Array.from(X.fontiFisseCitate(t)).map(function (x) { return x.nome; }); };
  const alle = fx('piano_allenamento_25dic_f16e45.txt'), nut = fx('piano_nutrizionale_25dic_f16e45.txt');
  const b1 = X.applicaFontiDocumento(alle, FONTI).split("## FONTI CONSULTATE DALL'APP")[1];
  assert.match(b1, /ACSM, modelli di progressione/); assert.match(b1, /Iversen 2021/); assert.match(b1, /Manuali tecnici: .*Weider 1988/);
  const b2 = X.applicaFontiDocumento(nut, FONTI).split("## FONTI CONSULTATE DALL'APP")[1];
  ['EFSA 2012', 'Kerksick 2018', 'Jäger 2025', 'Australian Institute of Sport', 'NIH 2022'].forEach(function (x) { assert.ok(b2.includes(x), x); });
  assert.strictEqual(b2.split('Kerksick 2018').length, 2, 'ricevuta e citata: una volta sola');
  assert.deepStrictEqual(nomi('Proteine sufficienti e riposo (ACSM 2016).'), [], 'ACSM 2016 non è la fonte fissa');
  assert.deepStrictEqual(nomi('Mais e parmigiano. Il Kerksick ha scritto molto. Nel 2018 è cambiato.'), []);
  assert.deepStrictEqual(nomi('Più sedute possono non dare benefici (Behm et al., Minimalist Training; Granacher e Behm 2019).').sort(), ['Legge dei rendimenti decrescenti (Granacher e Behm 2019)', 'Minimalist Training, allenamento a basso volume (Behm 2024)']);
  // ogni fonte fissa ha un nome: nessuna citazione resta senza riga
  Array.from(X.FONTI_FISSE_APP).forEach(function (f) { Array.from(f.anni.length ? f.anni : [null]).forEach(function (a) {
    if (a === 2023 && f.chiavi[0] === 'behm') return;
    assert.strictEqual(nomi('Frase (' + (a ? f.chiavi[0] + ' ' + a : 'AIS') + ').').length, 1, f.chiavi[0] + ' ' + a);
  }); });
});

test('unisciFonti: generazione + riscrittura senza doppioni', () => {
  const u = X.unisciFonti({ knowledge: ['A.pdf'], web: [{ url: 'u1' }] }, { knowledge: ['A.pdf', 'B.pdf'], web: [{ url: 'u1' }, { url: 'u2' }] });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(u)), { knowledge: ['A.pdf', 'B.pdf'], web: [{ url: 'u1' }, { url: 'u2' }] });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.unisciFonti(null, null))), { knowledge: [], web: [] });
});

test('i parser del piano danno lo stesso risultato con e senza il blocco fonti', () => {
  const con = X.applicaFontiDocumento(piano20, FONTI);
  const j = v => JSON.stringify(v);
  assert.strictEqual(j(X.parsePianoSessioni(con)), j(X.parsePianoSessioni(piano20)));
  assert.strictEqual(j(X.righePiano(con)), j(X.righePiano(piano20)));
  assert.strictEqual(j(X.volumePerGruppo(con)), j(X.volumePerGruppo(piano20)));
  assert.strictEqual(X.applicaVolumeGruppi(con, P).replace(/\n*---\n\n## FONTI[\s\S]*$/, ''), X.applicaVolumeGruppi(piano20, P).replace(/\s*$/, ''));
  const n0 = ctxP.parse(nutri12), n1 = ctxP.parse(X.applicaFontiDocumento(nutri12, FONTI));
  // le righe vuote finali di una sezione non contano (il blocco aggiunge solo un a capo)
  const jn = v => j(v).replace(/(,"")+\]/g, ']');
  ['titolo', 'macro', 'timing', 'giorni', 'supp', 'note'].forEach(k => assert.strictEqual(jn(n1[k]), jn(n0[k]), k));
});

test('collegamento: fonti raccolte per scheda, nutrizione e documento, blocco come ultimo passo', () => {
  assert.ok(/if \(giro === 0\) \{\s*fonti = d\.fonti_coach \|\| null;/.test(html));
  assert.match(html, /testoScheda = applicaVolumeGruppi\(testoScheda, parametriSalvati\);\n    testoScheda = allineaSeparatoriTabella\(unisciCelleInPiu\(testoScheda\)\);\n    try \{\n      testoScheda = await controllaNoteRetroversione\([^\n]*\n    \} catch \(e\) \{[^\n]*\n    try \{\n      testoScheda = await controllaStretching\([^\n]*\n    \} catch \(e\) \{[^\n]*\n    testoScheda = applicaFontiDocumento\(testoScheda, fontiScheda\);/);
  assert.ok(html.includes('testoNutrizione = applicaSezioneIntegratori(testoNutrizione, parametriSalvati, _prot);\n    testoNutrizione = applicaBloccoAllergie(testoNutrizione, allergie);\n    testoNutrizione = applicaFontiDocumento(testoNutrizione, fontiNutrizione);'));
  assert.ok(html.split('return applicaFontiDocumento(applicaFraseSalute(applicaSezioneProiezione(x, p), p, r), fontiDoc);').length === 2 && html.split('return chiudi();').length === 3);
  assert.ok(html.includes('fontiScheda = unisciFonti(fontiScheda, fontiNuovoS)'));
  assert.ok(html.includes('fontiNutrizione = unisciFonti(fontiNutrizione, fontiTentativo)'));
  assert.ok(html.includes('testoPiano = senzaFontiDocumento(testoPiano);'), 'il documento non vede il blocco del piano');
});

// ---------------- Passo B ----------------
test('ogni fonte della classificazione ha chiavi e anni (quarto e quinto campo)', () => {
  assert.strictEqual(X.CLASSIFICAZIONE_FONTI.length, 74);
  X.CLASSIFICAZIONE_FONTI.forEach(c => { assert.ok(Array.isArray(c[3]) && Array.isArray(c[4]), c[0]); });
});

test('cosa non è una citazione: non si tocca', () => {
  ['(Giorno 1)', '(2,0 g/kg)', '(20/12/2026)', '(OMS)', '(escluso il core)', '(vedi punto 6)', '(3 x 10)'].forEach(t => {
    const s = 'Testo ' + t + ' finale.';
    assert.strictEqual(X.controllaCitazioni(s, null), s, t);
  });
});

test('regola di ammissione: fonti ricevute o fisse, parola intera, anno coerente', () => {
  const ric = { knowledge: ['ISSN exercise & sports nutrition review update_research and  recommendations.pdf'] };
  assert.strictEqual(X.controllaCitazioni('Proteine (Kerksick 2018).', ric), 'Proteine (Kerksick 2018).');
  assert.strictEqual(X.controllaCitazioni('Proteine (Kerksick 2019).', ric), 'Proteine.', 'anno diverso');
  assert.strictEqual(X.controllaCitazioni('Volume (Iversen 2021).', null), 'Volume (Iversen 2021).', 'fissa');
  assert.strictEqual(X.controllaCitazioni('Progressione (ACSM 2009).', null), 'Progressione (ACSM 2009).', 'fissa');
  assert.strictEqual(X.controllaCitazioni('Carboidrati (ACSM 2016).', null), 'Carboidrati.', 'ACSM 2016 solo se ricevuta');
  assert.strictEqual(X.controllaCitazioni('Carboidrati (ACSM 2016).', { knowledge: ['Nutrition and Athletic Performance.pdf'] }), 'Carboidrati (ACSM 2016).');
  assert.strictEqual(X.controllaCitazioni('Forza (Helmsley 2014).', null), 'Forza.', 'parola intera: Helmsley non è Helms');
  assert.strictEqual(X.controllaCitazioni('Weider (Weider 1988) insegna.', null), 'Weider (Weider 1988) insegna.', 'anno del libro (24/12)');
  assert.strictEqual(X.controllaCitazioni('Weider (Weider 1989) insegna.', null), 'Weider insegna.', 'anno sbagliato');
});

test('elenchi con ";": ogni voce valutata da sola; pagine tolte solo nelle citazioni', () => {
  assert.strictEqual(X.controllaCitazioni('Recupero (Barakat 2020; Iversen 2021).', null), 'Recupero (Iversen 2021).');
  assert.strictEqual(X.controllaCitazioni('Recupero (Barakat 2020; Lanhers 2017).', null), 'Recupero.');
  assert.strictEqual(X.controllaCitazioni('Volume (Iversen 2021, p. 31).', null), 'Volume (Iversen 2021).');
  assert.strictEqual(X.controllaCitazioni('Volume (Iversen 2021, pp. 31-33).', null), 'Volume (Iversen 2021).');
  assert.strictEqual(X.controllaCitazioni('Leggi a p. 31 del manuale.', null), 'Leggi a p. 31 del manuale.');
});

test('citazioni narrative: non si toccano, si registrano', () => {
  log.length = 0;
  const s = 'Barakat et al. (2020) mostrano un effetto.';
  assert.strictEqual(X.controllaCitazioni(s, null, 'prova'), s);
  assert.ok(log.some(m => /narrative non ammesse lasciate 1/.test(m)));
});

test('assessment reale del 20/12: via Barakat, Kerksick senza pagina, ACSM 2009 resta', () => {
  log.length = 0;
  const o = X.controllaCitazioni(ass20, { knowledge: ['ISSN exercise & sports nutrition review update_research and  recommendations.pdf'] }, 'assessment');
  assert.ok(!/Barakat/.test(o));
  assert.ok(!/Kerksick 2018, p\. 14/.test(o) && /\(Kerksick 2018\)/.test(o));
  assert.strictEqual((o.match(/\(ACSM 2009\)/g) || []).length, 3);
  assert.match(o, /apporto proteico adeguato\./, 'la frase resta, senza la citazione');
  assert.strictEqual(o.split('\n').length, ass20.split('\n').length, 'nessuna riga tolta');
  assert.ok(log.some(m => /tolte 1 .*pagine tolte 2/.test(m)));
});

test('piano nutrizionale reale del 12/12: via le citazioni a memoria, frasi intatte', () => {
  const o = X.controllaCitazioni(nutri12, { knowledge: [] }, 'nutrizione');
  ['Lanhers', 'Morton', 'Smith et al'].forEach(n => assert.ok(!o.includes(n), n));
  ['Res ', 'Moore', 'Holick', 'Branch', 'Areta'].forEach(n => assert.ok(!new RegExp('\\(' + n).test(o), n));
  assert.match(o, /per massimizzare la sintesi proteica\./);
  assert.strictEqual(o.split('\n').length, nutri12.split('\n').length);
});

test('i testi scritti dall\'app restano identici anche se passano dal controllo (fonti fisse complete)', () => {
  const sez = X.sezioneIntegratori({ sesso: 'M', eta: 40, obiettivo: 'performance', preferenze_alimentari: '' }, 164);
  assert.ok(sez && sez.length > 50, 'sezione integratori generata');
  assert.strictEqual(X.controllaCitazioni(sez, null), sez);
  const vol = X.applicaVolumeGruppi(piano20, P);
  const par = vol.match(/\*\*Volume per gruppo muscolare:\*\*\n[^\n]*\n[^\n]*/)[0];
  assert.match(par, /Iversen 2021/);
  assert.strictEqual(X.controllaCitazioni(par, null), par);
  const avvisoPrinc = '⚠ Per chi è alle prime armi le sedute in più possono non dare benefici (Behm et al., Minimalist Training; Granacher e Behm 2019).';
  assert.strictEqual(X.controllaCitazioni(avvisoPrinc, null), avvisoPrinc);
});

test('ogni citazione scritta nei prompt e nei testi dell\'app è tra le fonti fisse', () => {
  const righe = html.split('\n');
  let salta = false;
  const fuori = [];
  righe.forEach((l, i) => {
    if (/const CLASSIFICAZIONE_FONTI|const REGOLA_INTEGRATORI_CHAT/.test(l)) salta = true;
    if (salta) { if (/^\];/.test(l) || /';\s*$/.test(l) && !/^\s*\[/.test(l)) salta = false; return; }
    if (/^\s*\/\//.test(l)) return;
    (l.match(/\(([^()\n]{3,200})\)/g) || []).forEach(p => p.slice(1, -1).split(/\s*;\s*/).forEach(v => {
      // eccezione: la regola FONTI nomina la rivista divulgativa per dire che non è fonte
      if (/rivista Performance luglio 2020/.test(v)) return;
      // eccezione: frase fissa della proiezione, inserita dopo il controllo; la fonte non va aggiunta a quelle che il modello può sempre citare
      if (v === 'Colenso-Semple 2023' && /uomini e donne aumentano la forza/.test(l)) return;
      // eccezione: frasi fisse su soia e riso per chi ha escluso latte e uova, inserita dopo il controllo (26/12/2026)
      if (v === 'Jäger 2017' && /Latte e uova sono esclusi per te|quelle di riso, 48 g al giorno/.test(l)) return;
      if (X.eCitazione(v) && !X.citazioneAmmessa(v, X.FONTI_FISSE_APP)) fuori.push((i + 1) + ': ' + v);
    }));
  });
  assert.deepStrictEqual(fuori, []);
});

test('prompt allineati alla regola della chat', () => {
  assert.ok(!/citando la knowledge'/.test(html));
  assert.ok(!/scrivi l\\'effetto e cita la fonte\./.test(html));
  assert.match(html, /CITAZIONI: puoi citare solo le fonti ricevute in questo messaggio e quelle indicate nelle regole del coach/);
  // scheda: il controllo avviene appena arriva il testo, prima della validazione (parole di cura) e degli inserimenti dell'app
  assert.ok(html.includes("fontiScheda = r.fonti; logRicerche('piano allenamento', r.fonti); return citazioniSicure(r.testo, r.fonti, 'piano allenamento'); })"));
  assert.ok(html.includes("return citazioniSicure(r.testo, unisciFonti(fontiScheda, r.fonti), 'piano allenamento (riscrittura)'); })"));
  assert.ok(html.indexOf("citazioniSicure(r.testo, r.fonti, 'piano allenamento')") < html.indexOf('const probS = problemiScheda(testoScheda);'));
  assert.ok(html.indexOf("controllaCitazioni(testoNutrizione, fontiNutrizione") < html.indexOf('testoNutrizione = applicaSezioneIntegratori('));
});

test('chiavi delle fonti verificate il 20/12 (tabella di Gianluca e PDF della knowledge)', () => {
  const ric = f => ({ knowledge: [f] });
  assert.strictEqual(X.controllaCitazioni('Ipertrofia simile (Refalo 2025).', ric('Sex differences in absolute and relative changes in muscle size.pdf')), 'Ipertrofia simile (Refalo 2025).');
  assert.strictEqual(X.controllaCitazioni('VO2max (Woodward et al., 2025).', ric('Effect of physical activity on cardiorespiratory fitness and markers of cardiovascular.pdf')), 'VO2max (Woodward et al., 2025).');
  assert.strictEqual(X.controllaCitazioni('Somatotipo (Cinarli 2022).', ric('ijerph-19-11873.pdf')), 'Somatotipo (Cinarli 2022).');
  assert.strictEqual(X.controllaCitazioni('Somatotipo (Serna-Menor 2022).', ric('ijerph-19-11873.pdf')), 'Somatotipo.', 'autore sbagliato');
  assert.strictEqual(X.controllaCitazioni('Metabolismo (Frankenfield 2005).', ric('Energy needs.pdf')), 'Metabolismo (Frankenfield 2005).');
  assert.strictEqual(X.controllaCitazioni('Periodizzazione (Kumstát 2023).', ric('Nutrition_Periodization_in_Recreational_Endurance_.pdf')), 'Periodizzazione (Kumstát 2023).');
  assert.strictEqual(X.controllaCitazioni('Periodizzazione (Kumstat 2023).', ric('Nutrition_Periodization_in_Recreational_Endurance_.pdf')), 'Periodizzazione (Kumstat 2023).', 'senza accento');
  assert.strictEqual(X.controllaCitazioni('Postura (Pradhan 2014).', ric('A_CONVENIENT_PHOTO_BASED_APPROACH_FOR_AS.pdf')), 'Postura (Pradhan 2014).');
  assert.strictEqual(X.controllaCitazioni('Postura (Pradhan 2016).', ric('A_CONVENIENT_PHOTO_BASED_APPROACH_FOR_AS.pdf')), 'Postura.', 'anno sbagliato');
  const senza = X.CLASSIFICAZIONE_FONTI.filter(c => !c[3].length).map(c => c[0]);
  assert.strictEqual(JSON.stringify(senza), '["197380376","Konovalchuk","mentzer","Coaching_Methodology","Flow"]', 'senza chiavi solo il manuale interno e i testi scritti da altri (24/12)');
});

// ---------------- Peer review del 20/12/2026 ----------------
test('numeri e date non sono citazioni: kcal, UI, passi, mesi, numeri di regolamento', () => {
  ['Target (TDEE 2050 kcal).', 'Target (TDEE 2000 kcal).', 'Vitamina D (Colecalciferolo 2000 UI).', 'Camminata (Obiettivo 2000 passi).',
    'Pasto (Riso 80 g, 2000 kcal totali).', 'Aggiornato (Dicembre 2026).', 'Data (Assessment del 20 dicembre 2026).', 'Giorno di riposo (Totale 1950 kcal).',
    'Norma (Regolamento UE 2017/672).', 'Fabbisogno (Mantenimento: 2000 kcal; Allenamento: 2050 kcal).'].forEach(s => {
    assert.strictEqual(X.controllaCitazioni(s, null), s, s);
  });
});

test('elenco con virgole: ogni citazione valutata da sola', () => {
  const ric = { knowledge: ['ISSN exercise & sports nutrition review update_research and  recommendations.pdf'] };
  assert.strictEqual(X.controllaCitazioni('Proteine (Kerksick 2018, Barakat 2020).', ric), 'Proteine (Kerksick 2018).');
  assert.strictEqual(X.controllaCitazioni('Proteine (Barakat 2020, Kerksick et al., 2018).', ric), 'Proteine (Kerksick et al., 2018).');
  assert.strictEqual(X.controllaCitazioni('Proteine (Morton et al., 2018, *British Journal of Sports Medicine*).', ric), 'Proteine.');
  assert.strictEqual(X.controllaCitazioni('Carboidrati (ACSM, AND, Dietitians of Canada 2016).', { knowledge: ['Nutrition and Athletic Performance.pdf'] }), 'Carboidrati (ACSM, AND, Dietitians of Canada 2016).');
});

test('una parola di cura rimasta senza citazione viene vista dalla validazione della scheda', () => {
  const frase = 'Il face pull corregge la protrazione delle spalle (Barakat 2020).';
  assert.strictEqual(X.verificaParoleDiCura(frase).length, 1, 'una citazione non basta più a superare il controllo (decisione B)');
  assert.strictEqual(X.verificaParoleDiCura(X.citazioniSicure(frase, null, 'prova')).length, 1, 'tolta la citazione, la validazione la segnala');
  assert.strictEqual(X.citazioniSicure(null, null, 'prova'), '', 'testo assente: stringa vuota, nessun errore');
});

test('nessun testo perso sui documenti reali: cambiano solo le righe con citazioni tolte o pagine', () => {
  fs.readdirSync(__dirname + '/fixtures').forEach(f => {
    const a = fx(f), o = X.controllaCitazioni(a, { knowledge: [] }, f);
    const A = a.split('\n'), B = o.split('\n');
    assert.strictEqual(A.length, B.length, f);
    A.forEach((l, i) => { if (l !== B[i]) assert.ok(/\((?:[^()]*)(?:19|20)\d{2}[^()]*\)|secondo le fonti della knowledge/i.test(l) && B[i].length >= l.length * 0.5, f + ': ' + l.slice(0, 80)); });
  });
});
