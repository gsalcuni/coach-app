// Correzioni dopo il collaudo A (29/11): frase ⚠ fissa e avviso solo senza alternativa, momenti della mobilità uguali in piano/documento/tab,
// BMI e vita/fianchi calcolati dall'app per qualsiasi input, surplus calcolato, piano nella chat, parole di cura con fonte.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const blocco = function (nome) {
  const m = html.match(new RegExp('// ' + nome + '-START([\\s\\S]*?)// ' + nome + '-END'));
  assert.ok(m, 'marcatori ' + nome + ' non trovati');
  return m[1];
};
const ctx = {};
vm.createContext(ctx);
vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') + blocco('PRESC') + blocco('NUTRI-CALC') + blocco('INDICI') + blocco('ALIMENTI-KCAL') +
  ';this.X={equilibraOpzioniPasto,analizzaOpzione,trovaAlimento,nomiAlimentiAmmessi,ALIMENTI_KCAL,applicaAvvisoKcalOpzioni,AVVISO_KCAL_GIORNO,AVVISO_KCAL_NOTE,allineaSeparatoriTabella,riparaTabellaProiezione,valutaIAM,statoDiarioIAM,titoloIAM,applicaTitoloIAM,vincoloIAM,ESITI_IAM,regolaPerLivello,REGOLA_PROGRESSIONE,AVVISO_LIMITAZIONE,REGOLE_COACH,REGOLA_PRIORITA_CHAT,riepilogoScheda,normalizzaAvvisiLimitazione,fineFraseAvviso,volumeRealePiano,applicaVolumeReale,totaleSurplus12Settimane,formatoMigliaia,allineaTotaleSurplus,togliRimandiInterni,testoProgressione,applicaProgressione,haLimitazioniNelPiano,verificaVarianteUnica,avvisoPrincipiante,applicaAvvisoPrincipiante,verificaAvvisiPiano,verificaParoleDiCura,verificaCoerenzaDocumentoPiano,pianoPerChat,contestoPianoChat,pianoPerDocumento,istruzioniDocumentoDaPiano,istruzioniMobilita,validaBloccoMobilita,parseBloccoMobilita,momentoMobilita,righePiano,calcolaBMI,classeBMI,formatoDecimale,calcolaVitaFianchi,vincoloIndiciCorporei,allineaCifreSurplus,calcolaNutrizione,estraiPrescrizioni,cercaPrescrizione,parsePianoSessioni};', ctx);
const X = ctx.X;
const A = X.AVVISO_LIMITAZIONE;

const PIANO = `## 1) PRINCIPI DI ALLENAMENTO
**Progressione:** parti dal minimo.

## 2) CORE
| # | Esercizio | Serie x Rip | Note Tecniche |
|---|-----------|-------------|---------------|
| 1 | Dead Bug | 2×10 | Lombare a contatto |
| 2 | Plank TRX | 3×30 sec | Spalle in retrazione |

## 3) RISCALDAMENTO E MOBILITÀ
| # | Esercizio | Durata / Serie×Rip | Note Tecniche |
|---|-----------|-------------------|---------------|
| 1 | Glute Bridge isometrico | 2×15 | Attivazione dei glutei. Prima dell'allenamento |
| 2 | Stretching psoas (affondo basso) | 2×30 sec per lato | Dopo l'allenamento |
| 3 | Rotazione toracica in quadrupedia | 2×10 per lato | Prima dell'allenamento |
| 4 | Stretching pettorale al muro | 2×30 sec | Dopo l'allenamento. ⚠ Eseguire con cautela; valutare con un fisioterapista |

## GIORNO 1 — Push A
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Panca piana con bilanciere | 4×6-8 | Scapole addotte |
| 2 | Ellittica 30 min | — | A fine seduta |

## GIORNO 2 — Pull A
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Rematore con bilanciere (busto inclinato) | 4×6-8 | Schiena neutra. ⚠ Da valutare con un medico specialista prima di eseguire se compare dolore lombare |
| 2 | Face pull ai cavi | 3×8 | Retrazione scapolare |

## GIORNO 3 — Legs A
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Squat al multipower | 4×6-8 | Schiena neutra. ⚠ Indica prudenza: valutare con un fisioterapista la posizione lombare |
| 2 | Romanian deadlift con manubri | 3×8 | Cerniera all'anca. ⚠ Indica prudenza |
| 3 | Stacchi rumeni con bilanciere | 3×8 | Cerniera. ⚠ ${A} |
| 4 | Affondi con manubri | 4×6-8 | Busto eretto. ⚠ ${A} |

## GIORNO 4 — Pull B
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Rematore ai cavi seduto | 4×6-8 | Schiena neutra |

## 4) NOTE PER LIMITAZIONI FISICHE
- Per il rematore con bilanciere: ⚠ Da valutare con un medico specialista prima di eseguire se compare dolore. Il parere del fisioterapista resta necessario.
`;

test('l\'avviso diventa sempre la frase fissa, senza parole in più, nelle tabelle e nel testo', () => {
  const n = X.normalizzaAvvisiLimitazione(PIANO);
  const righe = n.split('\n').filter(function (l) { return l.includes('⚠'); });
  assert.ok(righe.length >= 6);
  righe.forEach(function (l) {
    assert.ok(l.includes(A), 'frase fissa in: ' + l);
    const dopo = l.slice(l.indexOf(A) + A.length);
    assert.ok(/^\s*(\||\.|$)/.test(dopo) && !/se compare|prudenza|fisioterapista la|valutare con un fisioterapista/i.test(dopo.split('|')[0]), 'niente parole dopo la frase fissa: ' + l);
    assert.ok(!/Indica prudenza|valutare con un fisioterapista|Eseguire con cautela/.test(l.slice(l.indexOf('⚠'))), 'niente forme alternative: ' + l);
  });
  // le colonne delle tabelle restano intatte
  assert.strictEqual(n.split('\n').filter(function (l) { return l.includes('Rematore con bilanciere'); })[0].split('|').length, 6);
  // il testo prima dell'avviso e la frase dopo restano
  assert.ok(n.includes('Schiena neutra. ' + A + ' |'));
  assert.ok(n.includes('Per il rematore con bilanciere: ' + A + '. Il parere del fisioterapista resta necessario.'));
});

test('la normalizzazione è idempotente e non tocca le righe senza avviso', () => {
  const n1 = X.normalizzaAvvisiLimitazione(PIANO);
  assert.strictEqual(X.normalizzaAvvisiLimitazione(n1), n1);
  const senza = '| 1 | Panca | 4×8 | Scapole addotte |\nTesto normale senza avviso.';
  assert.strictEqual(X.normalizzaAvvisiLimitazione(senza), senza);
  assert.strictEqual(X.normalizzaAvvisiLimitazione('⚠ ' + A.replace('⚠ ', '')), A);
});

test('risposta di chat: la frase ⚠ libera diventa la frase fissa', () => {
  // 29/12/2026: in chat diventa fissa solo la frase che dice soltanto di valutare con un medico, il resto non si tocca (archivio.test.js)
  const chat = 'Lavora sulla postura.\n⚠ Va valutata con un medico o fisioterapista. Con la tua postura va valutata.';
  const n = X.normalizzaAvvisiLimitazione(chat, true);
  assert.ok(n.includes(A + '.'));
  assert.ok(n.includes('Con la tua postura va valutata'), 'il resto del testo resta');
});

test('avviso solo senza alternativa: segnala la variante rischiosa con l\'alternativa nel piano e la variante già meno rischiosa', () => {
  const p = X.verificaAvvisiPiano(PIANO).join(' | ');
  assert.match(p, /"Squat al multipower" è già la variante a minor rischio/);
  assert.match(p, /"Romanian deadlift con manubri" è già la variante a minor rischio/);
  assert.match(p, /"Rematore con bilanciere \(busto inclinato\)" ha già una variante a minor rischio nel piano/);
  assert.match(p, /"Stacchi rumeni con bilanciere" ha già una variante a minor rischio nel piano/);
  assert.ok(!/Affondi/.test(p), 'affondi: nessuna alternativa nota, l\'avviso resta ammesso');
  assert.ok(!/Stretching pettorale/.test(p));
});

test('avviso ammesso quando l\'alternativa a minor rischio non c\'è nel piano', () => {
  const solo = `## GIORNO 1 — Pull
| # | Esercizio | Serie×Rip | Note Tecniche |
|---|-----------|-----------|---------------|
| 1 | Rematore con bilanciere | 4×6-8 | ⚠ ${A} |
| 2 | Lat machine | 3×8 | Presa prona |
`;
  assert.deepStrictEqual([...X.verificaAvvisiPiano(solo)], []);
  assert.deepStrictEqual([...X.verificaAvvisiPiano('## GIORNO 1 — X\n| 1 | Panca | 4×8 | ok |')], []);
});

test('la regola del coach dice quando compare l\'avviso e vieta le forme alternative', () => {
  const R = X.REGOLE_COACH;
  assert.match(R, /L'avviso compare SOLO quando per quell'esercizio non esiste, o non puoi riportare nel piano, una variante a minor rischio/);
  assert.match(R, /usala al posto di quella più rischiosa in tutte le sedute e non scrivere l'avviso né sull'una né sull'altra/);
  assert.match(R, /senza altre parole dopo nella stessa nota/);
  assert.ok(R.includes('"' + A + '"'));
});

test('momento della mobilità: stretching dopo, attivazione e mobilità prima, uguale ovunque', () => {
  assert.strictEqual(X.momentoMobilita('Stretching psoas'), 'dopo');
  assert.strictEqual(X.momentoMobilita('Allungamento dei pettorali'), 'dopo');
  assert.strictEqual(X.momentoMobilita('Glute Bridge isometrico'), 'prima');
  assert.strictEqual(X.momentoMobilita('Rotazione toracica'), 'prima');
  const b = X.parseBloccoMobilita(PIANO);
  assert.deepStrictEqual([...b.map(function (x) { return x.quando; })], ['prima', 'dopo', 'prima', 'dopo']);
  assert.match(X.istruzioniMobilita({ durata: 90 }), /attivazione e mobilità si fanno PRIMA dell'allenamento, lo stretching statico DOPO/);
});

test('la validazione segnala una nota che contraddice il momento', () => {
  const sbagliato = PIANO.replace('Dopo l\'allenamento |\n| 3', 'Prima dell\'allenamento |\n| 3').replace('Attivazione dei glutei. Prima dell\'allenamento', 'Dopo l\'allenamento');
  const p = X.validaBloccoMobilita(sbagliato, 'iperlordosi protrazione', { durata: 90 }).join(' | ');
  assert.match(p, /Lo stretching "Stretching psoas \(affondo basso\)" va fatto DOPO/);
  assert.match(p, /"Glute Bridge isometrico" è attivazione o mobilità e va fatto PRIMA/);
  assert.deepStrictEqual([...X.validaBloccoMobilita(PIANO, 'iperlordosi protrazione', { durata: 90 })], []);
});

test('il documento riceve i momenti dal piano e il controllo segnala "tutto prima di ogni seduta"', () => {
  assert.match(X.pianoPerDocumento(PIANO), /Riscaldamento e mobilità, PRIMA dell'allenamento: Glute Bridge isometrico; Rotazione toracica in quadrupedia\. DOPO l'allenamento: Stretching psoas \(affondo basso\); Stretching pettorale al muro/);
  assert.match(X.istruzioniDocumentoDaPiano(PIANO), /MOMENTI DEL BLOCCO MOBILITÀ/);
  const male = 'Postura: iperlordosi. **Raccomandazioni:** eseguire sistematicamente gli esercizi del blocco Riscaldamento e mobilità (stretching psoas, rotazione toracica, glute bridge isometrico) e del blocco Core prima di ogni seduta.';
  const c = X.verificaCoerenzaDocumentoPiano(male, PIANO);
  assert.ok(!c.ok);
  assert.ok(c.problemi.some(function (x) { return /Lo stretching si fa dopo l'allenamento/.test(x); }));
  assert.ok(c.problemi.some(function (x) { return /due momenti/.test(x); }));
  const bene = 'Postura: iperlordosi. Il blocco Riscaldamento e mobilità si esegue con attivazione e mobilità prima dell\'allenamento e stretching dopo l\'allenamento, come nel piano. Core nel riscaldamento.';
  assert.ok(X.verificaCoerenzaDocumentoPiano(bene, PIANO).ok, X.verificaCoerenzaDocumentoPiano(bene, PIANO).problemi.join(' | '));
});

test('il tab Allenamento riceve la mobilità come il core: prima in testa, stretching in coda', () => {
  const f = html.match(/function popolaTabAllenamentoAssessment\(pianoTesto, params\) \{[\s\S]*?\n\}\n/);
  assert.ok(f, 'funzione trovata');
  const c2 = {};
  vm.createContext(c2);
  vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') + blocco('PRESC') +
    'const SCHEDA = {}; const SESSIONE_ID = {}; let giornoCorrente, esercizioAperto, PRESCRIZIONI; const document = { querySelector: function () { return null; } };\n' + f[0] +
    ';popolaTabAllenamentoAssessment(' + JSON.stringify(PIANO) + ');this.R={SCHEDA,PRESCRIZIONI,SESSIONE_ID};', c2);
  const sc = c2.R.SCHEDA;
  const g1 = sc.giorno1.esercizi;
  assert.deepStrictEqual([...g1.slice(0, 2)], ['Glute Bridge isometrico', 'Rotazione toracica in quadrupedia'], 'attivazione e mobilità in testa');
  assert.deepStrictEqual([...g1.slice(2, 4)], ['Dead Bug', 'Plank TRX'], 'poi il core');
  assert.deepStrictEqual([...g1.slice(-2)], ['Stretching psoas (affondo basso)', 'Stretching pettorale al muro'], 'stretching in coda');
  assert.ok(g1.includes('Panca piana con bilanciere'));
  Object.keys(sc).forEach(function (k) { assert.ok(sc[k].esercizi.includes('Stretching psoas (affondo basso)'), 'mobilità in ogni seduta: ' + k); });
  // serie e ripetizioni anche per la mobilità
  const pr = c2.R.PRESCRIZIONI;
  assert.ok(pr.MOB['Glute Bridge isometrico'] && /2×15/.test(pr.MOB['Glute Bridge isometrico'].sr));
  assert.ok(X.cercaPrescrizione(pr, 'giorno1', 'Stretching psoas (affondo basso)'));
});

test('il tab senza blocco mobilità (piani vecchi) resta come prima', () => {
  const f = html.match(/function popolaTabAllenamentoAssessment\(pianoTesto, params\) \{[\s\S]*?\n\}\n/)[0];
  const c2 = {};
  vm.createContext(c2);
  const vecchio = PIANO.replace(/## 3\) RISCALDAMENTO E MOBILITÀ[\s\S]*?## GIORNO 1/, '## GIORNO 1');
  vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') + blocco('PRESC') +
    'const SCHEDA = {}; const SESSIONE_ID = {}; let giornoCorrente, esercizioAperto, PRESCRIZIONI; const document = { querySelector: function () { return null; } };\n' + f +
    ';popolaTabAllenamentoAssessment(' + JSON.stringify(vecchio) + ');this.R={SCHEDA};', c2);
  assert.deepStrictEqual([...c2.R.SCHEDA.giorno1.esercizi.slice(0, 2)], ['Dead Bug', 'Plank TRX']);
});

test('BMI: un decimale arrotondato, classe coerente col numero, per qualsiasi input', () => {
  assert.strictEqual(X.calcolaBMI(82, 185), 24);
  assert.strictEqual(X.formatoDecimale(X.calcolaBMI(82, 185), 1), '24,0');
  assert.strictEqual(X.classeBMI(X.calcolaBMI(82, 185)), 'normopeso');
  assert.strictEqual(X.calcolaBMI(60, 165), 22);
  assert.strictEqual(X.calcolaBMI(100, 170), 34.6);
  assert.strictEqual(X.classeBMI(34.6), 'obesità');
  assert.strictEqual(X.calcolaBMI(50, 175), 16.3);
  assert.strictEqual(X.classeBMI(16.3), 'sottopeso');
  assert.strictEqual(X.calcolaBMI(80.9, 180), 25, '24,97 arrotonda a 25,0');
  assert.strictEqual(X.classeBMI(25), 'sovrappeso', 'numero e classe non si contraddicono');
  assert.strictEqual(X.classeBMI(24.9), 'normopeso');
  assert.strictEqual(X.classeBMI(18.5), 'normopeso');
  assert.strictEqual(X.calcolaBMI(0, 170), null);
  assert.strictEqual(X.calcolaBMI('abc', 170), null);
  assert.strictEqual(X.calcolaBMI('70', '175'), 22.9, 'stringhe numeriche dal form');
});

test('vita/fianchi: calcolato dall\'app, le misure inserite si considerano vere (nessuna soglia di plausibilità)', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.calcolaVitaFianchi(85, 100))), { stato: 'ok', vita: 85, fianchi: 100, rapporto: 0.85 });
  assert.strictEqual(X.calcolaVitaFianchi(62, 100).stato, 'ok', 'anche 0,62: nessuna soglia, si usa il dato dell\'utente');
  assert.strictEqual(X.calcolaVitaFianchi(62, 100).rapporto, 0.62);
  assert.strictEqual(X.calcolaVitaFianchi(300, 100).stato, 'ok');
  assert.strictEqual(X.calcolaVitaFianchi(0, 100).stato, 'mancante');
  assert.strictEqual(X.calcolaVitaFianchi(85, 0).stato, 'mancante');
  assert.strictEqual(X.calcolaVitaFianchi('', '').stato, 'mancante');
  assert.strictEqual(X.calcolaVitaFianchi('85', '100').rapporto, 0.85, 'stringhe numeriche dal form');
  assert.strictEqual(X.calcolaVitaFianchi(80, 96).rapporto, 0.83, 'rapporto a due decimali');
  assert.ok(!/implausibil|plausibil/.test(html.slice(html.indexOf('// INDICI-START'), html.indexOf('// INDICI-END')).replace(/\/\/[^\n]*\n/g, '')), 'nessuna soglia di plausibilità nel codice');
});

test('vincoli per il documento: valori calcolati, mai lasciati al modello', () => {
  const ok = X.vincoloIndiciCorporei({ peso: 82, altezza: 185, vita: 85, fianchi: 100, sesso: 'M' }).join('\n');
  assert.match(ok, /BMI: 24,0 kg\/m² \(normopeso, categorie OMS\)\. Usa questo valore senza ricalcolarlo/);
  assert.match(ok, /Rapporto vita\/fianchi: 0,85 \(vita 85 cm, fianchi 100 cm\)\. Usa questo valore senza ricalcolarlo/);
  const strano = X.vincoloIndiciCorporei({ peso: 82, altezza: 185, vita: 62, fianchi: 100, sesso: 'M' }).join('\n');
  assert.match(strano, /Rapporto vita\/fianchi: 0,62 \(vita 62 cm, fianchi 100 cm\)/, 'il dato dell\'utente è usato com\'è');
  const manca = X.vincoloIndiciCorporei({ peso: 70, altezza: 170, vita: 0, fianchi: 0, sesso: 'F' }).join('\n');
  assert.match(manca, /non indicate: non scrivere il rapporto vita\/fianchi/);
  assert.ok(html.includes('vincoloIndiciCorporei(p).forEach'), 'collegato ai vincoli del documento');
});

test('BMI unico nell\'app: nutrizione e form usano la stessa funzione', () => {
  assert.ok(html.includes('const bmi = calcolaBMI(peso, altezza);'));
  assert.ok(html.includes('const bmi = calcolaBMI(peso, alt) || 0;'));
  assert.ok(html.includes('BMI:${formatoDecimale(calcolaBMI(parametriSalvati.peso, parametriSalvati.altezza) || 0, 1)}'), 'anche nei prompt dei piani');
  assert.ok(!html.includes('.toFixed(1)}'), 'nessun BMI calcolato a mano nei prompt');
  assert.ok(!/peso \/ Math\.pow\(altezza \/ 100, 2\)/.test(html.replace(/function calcolaBMI[\s\S]*?\n\}/, '')), 'nessun altro calcolo manuale del BMI');
});

test('surplus: la cifra sbagliata del modello è sostituita da quella calcolata', () => {
  const t = 'Lieve accumulo adiposo: il surplus calorico moderato (+~350 kcal) limita l\'eccesso.\n**Colazione — 704 kcal**\n| Allenamento (3201 kcal) | Riposo (2851 kcal) |\n- Pre-workout (–2 h)';
  const n = X.allineaCifreSurplus(t, 286);
  assert.ok(n.includes('(+286 kcal)'));
  assert.ok(!n.includes('350'));
  assert.ok(n.includes('Colazione — 704 kcal') && n.includes('3201 kcal') && n.includes('2851 kcal') && n.includes('–2 h'), 'gli altri numeri restano');
  assert.strictEqual(X.allineaCifreSurplus('il surplus (+286 kcal) è moderato', 286), 'il surplus (+286 kcal) è moderato');
  assert.strictEqual(X.allineaCifreSurplus('il surplus (+287 kcal)', 286), 'il surplus (+287 kcal)', 'tolleranza di arrotondamento');
  assert.strictEqual(X.allineaCifreSurplus('il deficit di −350 kcal è moderato', -420), 'il deficit di −420 kcal è moderato');
  assert.strictEqual(X.allineaCifreSurplus('un deficit di -500 kcal', -420), 'un deficit di −420 kcal');
  assert.strictEqual(X.allineaCifreSurplus('surplus (+350 kcal)', 0), 'surplus (+350 kcal)', 'con variazione zero non si modifica');
  assert.strictEqual(X.allineaCifreSurplus('Pranzo – 960 kcal', 286), 'Pranzo – 960 kcal', 'senza contesto di surplus non si modifica');
});

test('il surplus calcolato entra nel prompt del piano nutrizionale e nel documento', () => {
  assert.ok(html.includes('Variazione calorica media rispetto al mantenimento (${_nut.mantenimento} kcal)'));
  assert.ok(html.includes('usa solo questa cifra e non inventarne altre'));
  assert.ok(html.includes('testoNutrizione = allineaCifreSurplus(testoNutrizione, _nut.delta);'));
  assert.ok(html.includes('allineaCifreSurplus(x, n.delta)'));
  const n = X.calcolaNutrizione({ peso: 82, altezza: 185, eta: 49, sesso: 'M', lavoro: 'sedentario', giorni: 6, obiettivo: 'massa', livello: 'principiante' });
  assert.ok(n.ok);
  assert.ok(Math.abs(n.delta) > 0);
});

test('parole di cura: servono una fonte nella stessa frase, altrimenti forma attenuata', () => {
  assert.ok(X.verificaParoleDiCura('Iperlordosi e anteriorizzazione del bacino si correggono con rinforzo degli addominali.').length === 1);
  assert.ok(X.verificaParoleDiCura('Lo stretching risolve la lordosi lombare.').length === 1);
  assert.ok(X.verificaParoleDiCura('Questo esercizio cura il dolore alla spalla.').length === 1);
  assert.strictEqual(X.verificaParoleDiCura('Iperlordosi e anteriorizzazione del bacino si correggono con rinforzo (Autore 2019).').length, 1, 'una citazione qualsiasi non basta più (decisione B)');
  assert.deepStrictEqual([...X.verificaParoleDiCura('La postura può aiutare a migliorare con il rinforzo dei glutei.')], []);
  assert.deepStrictEqual([...X.verificaParoleDiCura('Il piano non corregge la postura: serve il parere medico.')], [], 'negazione');
  assert.deepStrictEqual([...X.verificaParoleDiCura('Correggi la tecnica se perdi la forma.')], [], 'correggere la tecnica non è una cura');
  assert.match(X.REGOLE_COACH, /PAROLE DI CURA: non scrivere che un esercizio, il piano o il coach cura, corregge, risolve o elimina/);
  assert.match(X.REGOLE_COACH, /può aiutare a migliorare/);
});

test('piano nella chat: esercizi, serie x rip e avvisi, senza note tecniche; livello nel contesto', () => {
  const c = X.pianoPerChat(X.normalizzaAvvisiLimitazione(PIANO));
  assert.match(c, /^CORE: Dead Bug 2×10; Plank TRX 3×30 sec/m);
  assert.match(c, /MOBILITÀ: Glute Bridge isometrico 2×15 \[prima\]; Stretching psoas \(affondo basso\) 2×30 sec per lato \[dopo\]/);
  assert.match(c, /GIORNO 2 — Pull A: Rematore con bilanciere \(busto inclinato\) 4×6-8 ⚠; Face pull ai cavi 3×8/);
  assert.match(c, /GIORNO 1 — Push A: Panca piana con bilanciere 4×6-8; Ellittica 30 min/);
  assert.ok(!/Schiena neutra|Scapole addotte|Retrazione scapolare/.test(c), 'nessuna nota tecnica');
  const ctxChat = X.contestoPianoChat(PIANO);
  assert.match(ctxChat, /PIANO DI ALLENAMENTO ATTUALE DELL'UTENTE/);
  assert.ok(ctxChat.includes('⚠ = Da valutare con un medico specialista prima di eseguire'));
  assert.match(ctxChat, /se consigli un esercizio che nel piano non c'è, dillo apertamente/);
  assert.strictEqual(X.contestoPianoChat(''), '');
  assert.strictEqual(X.contestoPianoChat('testo senza tabelle'), '');
  assert.ok(html.includes("Livello: ${p.livello||'non indicato'}"));
  assert.ok(html.includes('contestoPianoChat(r.piano_allenamento_completo)'));
});

test('la chat normalizza l\'avviso e ritenta una volta sulle parole di cura', () => {
  assert.ok(html.includes('risposta = normalizzaAvvisiLimitazione(risposta, true);'));
  assert.ok(html.includes('const probCura = verificaParoleDiCura(risposta);'));
  assert.strictEqual((html.match(/Riscrivi la tua ultima risposta correggendo questo/g) || []).length, 1, 'un solo nuovo tentativo');
  assert.ok(html.includes('async function chiamaProxy(tentativo, extra, senzaRicerca)'));
});

test('piano e documento: controlli e normalizzazione collegati al flusso di generazione', () => {
  assert.ok(html.includes('let testoScheda = normalizzaAvvisiLimitazione(t6.trim());'));
  assert.ok(html.includes('verificaAvvisiPiano(t, parametriSalvati.limitazioni), verificaVarianteUnica(t, parametriSalvati), verificaParoleDiCura(t)'));
  assert.ok(html.includes('const nuovoSN = normalizzaAvvisiLimitazione(nuovoS.trim());'));
  assert.ok(html.includes('normalizzaAvvisiLimitazione(togliRimandiInterni(normalizzaElenchi(x)))'));
  assert.ok(html.includes('verificaParoleDiCura(doc).forEach'), 'parole di cura anche nel controllo del documento');
});

test('le regole del documento e dell\'affermazione ripetono la frase fissa e il divieto di cura', () => {
  const m = html.match(/const REGOLA_AFFERMAZIONI = ('[^\n]*');/);
  assert.ok(m, 'costante trovata');
  const R = vm.runInNewContext(m[1]);
  assert.ok(R && /Non scrivere con parole tue inviti a consultare medico/.test(R) && !/rinvia al medico/.test(R));
  assert.ok(/cura, corregge, risolve o elimina una postura o un dolore, neanche con una citazione/.test(R));
  assert.ok(!/indica prudenza/i.test(R), 'niente istruzione "indica prudenza" che genera forme alternative');
  assert.ok(!/indica prudenza e rinvia/i.test(X.REGOLE_COACH));
});

// ---- Avviso per il principiante (F16-A, 29/11): il normalizzatore non lo tocca e lo scrive l'app ----
const PRINC6 = { livello: 'principiante', giorni: 6, durata: 90 };
test('normalizzatore: non taglia una frase con "et al." né altri avvisi con ⚠', () => {
  assert.strictEqual(X.fineFraseAvviso('Per chi è alle prime armi (Behm et al.). Il piano'), 'Per chi è alle prime armi (Behm et al.)'.length);
  const altro = '⚠ Per chi è alle prime armi le sedute in più possono non dare benefici (Behm et al.). Il piano è costruito con meno serie.';
  assert.strictEqual(X.normalizzaAvvisiLimitazione(altro), altro, 'un ⚠ di altro tipo (principiante, tempo) resta com\'è');
  const tempo = '⚠ Il tempo a disposizione non permette 8 serie settimanali per gruppo muscolare. Privilegia i multiarticolari.';
  assert.strictEqual(X.normalizzaAvvisiLimitazione(tempo), tempo);
});
test('normalizzatore: sostituisce l\'avviso sulle limitazioni anche con "et al." e con più ⚠ nella riga', () => {
  const t = '⚠ Valuta con il fisioterapista (Smith et al.). Poi altro testo. ⚠ Indica prudenza e rinvia al medico.';
  assert.strictEqual(X.normalizzaAvvisiLimitazione(t), A + '. Poi altro testo. ' + A + '.');
  assert.strictEqual(X.normalizzaAvvisiLimitazione('Nota ⚠ Rinvia al medico se compare dolore'), 'Nota ' + A);
});
test('avviso principiante: solo principiante con 5-6 giorni, testo fisso con fonte e numero di giorni', () => {
  const a = X.avvisoPrincipiante(PRINC6);
  assert.ok(a.startsWith('**Volume e principiante:**'));
  assert.ok(!a.includes('⚠'));
  assert.ok(/Behm et al\., Minimalist Training; Granacher e Behm 2019/.test(a));
  assert.ok(/quanti di questi 6 giorni/.test(a));
  assert.ok(/check mensile, in cui si ricalibra il piano/.test(a));
  assert.ok(/quanti di questi 5 giorni/.test(X.avvisoPrincipiante({ livello: 'principiante', giorni: 5, durata: 60 })));
  assert.strictEqual(X.avvisoPrincipiante({ livello: 'principiante', giorni: 4, durata: 60 }), '');
  assert.strictEqual(X.avvisoPrincipiante({ livello: 'intermedio', giorni: 6, durata: 90 }), '');
});
test('avviso principiante: aggiunto in fondo, sostituito se il modello lo ha scritto, assente negli altri casi', () => {
  const piano = '## 5) RAZIONALE\n\n**Cardio:**\nEllittica a fine seduta.';
  const aggiunto = X.applicaAvvisoPrincipiante(piano, PRINC6);
  assert.ok(aggiunto.startsWith(piano) && /\n\n\*\*Volume e principiante:\*\*\nper chi è alle prime armi/.test(aggiunto));
  const scritto = piano + '\n\n**Volume e principiante:**\n⚠ Da valutare con un medico specialista prima di eseguire.). Testo rovinato.\n\n**Somatotipo:**\nMesomorfo.';
  const sost = X.applicaAvvisoPrincipiante(scritto, PRINC6);
  assert.ok(!sost.includes('Testo rovinato') && !sost.includes('⚠'));
  assert.ok(sost.includes('**Somatotipo:**\nMesomorfo.'), 'il paragrafo seguente resta');
  assert.strictEqual((sost.match(/Volume e principiante/g) || []).length, 1);
  assert.strictEqual(X.applicaAvvisoPrincipiante(aggiunto, PRINC6), aggiunto, 'idempotente');
  assert.strictEqual(X.applicaAvvisoPrincipiante(piano, { livello: 'intermedio', giorni: 6, durata: 90 }), piano);
});
test('prompt e flusso: il modello non scrive l\'avviso principiante e l\'app lo applica prima del documento', () => {
  assert.ok(/li aggiunge l\\'app/.test(html) && !html.includes("'AVVISO DA DARE (principiante"));
  assert.ok(html.includes('Il simbolo ⚠ è riservato all'));
  const i = html.indexOf('testoScheda = applicaAvvisoPrincipiante(testoScheda, parametriSalvati);');
  assert.ok(i > 0 && i < html.indexOf('generaDocumentoAssessment(parametriSalvati'));
});

// ---- Variante a minor rischio in tutte le sedute quando c'è una limitazione, dichiarata o emersa dalla postura (decisione 29/11) ----
const RIGHE_REM = '## GIORNO 2 — Pull A\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Rematore con manubrio (un braccio) | 3x6-8 | neutro |\n\n## GIORNO 5 — Pull B\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Rematore con bilanciere (Yates row) | 3x6-8 | schiena neutra |\n';
const SEZ4_POSTURA = '\n## 4) NOTE\n**Limitazioni dichiarate:** nessuna.\n**Limitazioni emerse dall\'analisi posturale:**\n\n**Iperlordosi lombare:**\nVarianti a minor rischio.\n';
test('variante unica: con evidenze posturali nelle note il rematore con bilanciere va sostituito dove c\'è il rematore con manubrio', () => {
  const pr = X.verificaVarianteUnica(RIGHE_REM + SEZ4_POSTURA, { limitazioni: '' });
  assert.strictEqual(pr.length, 1);
  assert.ok(/Rematore con bilanciere \(Yates row\)/.test(pr[0]) && /Rematore con manubrio/.test(pr[0]) && /in tutte le sedute/.test(pr[0]));
});
test('variante unica: con limitazione dichiarata scatta anche senza note posturali', () => {
  assert.strictEqual(X.verificaVarianteUnica(RIGHE_REM, { limitazioni: 'dolore alla spalla destra' }).length, 1);
});
test('variante unica: senza limitazioni dichiarate né evidenze posturali (postura neutra) non chiede nulla', () => {
  assert.deepStrictEqual([...X.verificaVarianteUnica(RIGHE_REM, { limitazioni: '' })], []);
  assert.deepStrictEqual([...X.verificaVarianteUnica(RIGHE_REM, { limitazioni: 'nessuna' })], []);
  const neutra = RIGHE_REM + '\n## 4) NOTE\n**Limitazioni dichiarate:** nessuna.\n**Limitazioni emerse dall\'analisi posturale:** nessuna.\n';
  assert.deepStrictEqual([...X.verificaVarianteUnica(neutra, { limitazioni: '' })], []);
});
test('variante unica: nessun problema se nel piano c\'è solo una delle due varianti, o già solo la meno rischiosa', () => {
  const solo = '## GIORNO 5 — Pull B\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n| 1 | Rematore con bilanciere | 3x6-8 | x |\n' + SEZ4_POSTURA;
  assert.deepStrictEqual([...X.verificaVarianteUnica(solo, { limitazioni: '' })], []);
  const ok = RIGHE_REM.replace('Rematore con bilanciere (Yates row)', 'Rematore ai cavi (seduto)') + SEZ4_POSTURA;
  assert.deepStrictEqual([...X.verificaVarianteUnica(ok, { limitazioni: '' })], []);
});
test('variante unica: il controllo è nel flusso di validazione della scheda', () => {
  assert.ok(html.includes('verificaVarianteUnica(t, parametriSalvati)'));
});

// ---- Riga Progressione scritta dall'app dalla regola unica (F16-A punto 8) ----
const PIANO_PROG = '## 1) PRINCIPI DI ALLENAMENTO\n\n**TUT:** 3-1-0.\n**Progressione:** metodo Weider; parti dal minimo delle ripetizioni. Nessun aumento di carico prima della quarta settimana.\n**RIR:** 2-3.\n';
test('progressione: la riga abbreviata dal modello diventa la regola unica, con la frase sulle ripetizioni fisse', () => {
  const r = X.applicaProgressione(PIANO_PROG, { livello: 'principiante' });
  assert.ok(/\*\*Progressione:\*\* Parti dal minimo delle ripetizioni previste\./.test(r));
  assert.ok(/Con ripetizioni fisse \(per esempio 3x8\), aumenta il carico quando riesci a fare 1-2 ripetizioni oltre il target in tutte le serie \(ACSM 2009\)\./.test(r));
  assert.ok(/2-10%, ACSM 2009/.test(r) && /metodo di Weider/.test(r));
  assert.ok(r.includes('**TUT:** 3-1-0.') && r.includes('**RIR:** 2-3.'), 'le altre righe restano');
  assert.ok(!/Non indicare valori in kg/.test(r) && !/\bkg\b/.test(r.split('**Progressione:**')[1].split('\n')[0]));
});
test('progressione: la nota sulla quarta settimana solo per i principianti; idempotente; senza riga resta com\'è', () => {
  const nota = /Per i principianti non aggiungere peso prima della quarta settimana \(Weider\)\./;
  assert.ok(nota.test(X.applicaProgressione(PIANO_PROG, { livello: 'principiante' })));
  assert.ok(!nota.test(X.applicaProgressione(PIANO_PROG, { livello: 'intermedio' })));
  assert.ok(!/quarta settimana/.test(X.applicaProgressione(PIANO_PROG, { livello: 'intermedio' })));
  const una = X.applicaProgressione(PIANO_PROG, { livello: 'principiante' });
  assert.strictEqual(X.applicaProgressione(una, { livello: 'principiante' }), una);
  assert.strictEqual(X.applicaProgressione('## 2) CORE\nniente', { livello: 'principiante' }), '## 2) CORE\nniente');
});
test('progressione: applicata nel flusso dopo l\'avviso principiante e prima del documento', () => {
  const i = html.indexOf('testoScheda = applicaProgressione(testoScheda, parametriSalvati);');
  assert.ok(i > html.indexOf('testoScheda = applicaAvvisoPrincipiante(') && i < html.indexOf('generaDocumentoAssessment(parametriSalvati'));
});

// ---- Surplus totale, rimandi interni, blocco mobilità e giunzione delle continuazioni (F16-A, 29/11) ----
test('surplus totale: 286 kcal al giorno per 84 giorni sono 24.024 kcal, non 3.432', () => {
  assert.strictEqual(X.totaleSurplus12Settimane(286), 24024);
  assert.strictEqual(X.totaleSurplus12Settimane(-250), 21000);
  assert.strictEqual(X.totaleSurplus12Settimane(0), 0);
  assert.strictEqual(X.formatoMigliaia(24024), '24.024');
  assert.strictEqual(X.formatoMigliaia(950), '950');
});
test('surplus totale: la cifra sbagliata del modello viene riscritta, il resto del testo resta', () => {
  const doc = '**Surplus totale stimato:** ~3 432 kcal sopra mantenimento (286 kcal/giorno × 84 giorni).\n**Variazione di peso teorica:** +3,1 kg in 12 settimane.';
  const r = X.allineaTotaleSurplus(doc, 286);
  assert.ok(r.startsWith('**Surplus totale stimato:** ~24.024 kcal sopra mantenimento (286 kcal/giorno × 84 giorni).'));
  assert.ok(r.includes('+3,1 kg in 12 settimane'));
  assert.strictEqual(X.allineaTotaleSurplus(r, 286), r, 'idempotente');
  assert.strictEqual(X.allineaTotaleSurplus('Deficit totale: circa 9 999 kcal', -250), 'Deficit totale: circa 21.000 kcal');
  assert.strictEqual(X.allineaTotaleSurplus(doc, 0), doc, 'senza variazione calorica non tocca nulla');
});
test('surplus totale: il vincolo del documento riporta il totale calcolato e il rimando ai "Vincoli" viene tolto', () => {
  assert.ok(html.includes("Surplus o deficit totale in 12 settimane (84 giorni): '"));
  assert.ok(html.includes('allineaTotaleSurplus(allineaCifreSurplus(x, n.delta), n.delta)'));
  assert.strictEqual(X.togliRimandiInterni('distribuzione calorica tra giorni di allenamento e riposo (vedi valori al punto Vincoli), e monitoraggio'), 'distribuzione calorica tra giorni di allenamento e riposo, e monitoraggio');
  assert.strictEqual(X.togliRimandiInterni('Vedi la proiezione al punto 6 (vedi sezione 6).'), 'Vedi la proiezione al punto 6 (vedi sezione 6).');
  assert.ok(/punto Vincoli/.test(html.match(/Non rimandare a punti o sezioni[^']*/)[0]));
});
test('blocco mobilità: "attivazione del core" riferita al blocco senza esercizi per il core viene segnalata', () => {
  const piano = '## 3) RISCALDAMENTO E MOBILITÀ\n| # | Esercizio | Durata o Serie x Rip | Note Tecniche |\n|---|---|---|---|\n| 1 | Glute Bridge | 2x12 | Attiva i glutei; Prima dell\'allenamento |\n| 2 | Stretching pettorali | 1x45sec | Dopo l\'allenamento |\n\n## GIORNO 1 — Push\n| # | Esercizio | Serie x Rip | Note Tecniche |\n|---|---|---|---|\n| 1 | Panca piana | 4x8 | x |\n';
  const doc = 'Il blocco di attivazione e mobilità lavora sul pattern di attivazione del core e sulla mobilità toracica.';
  const r = X.verificaCoerenzaDocumentoPiano(doc, piano);
  assert.ok(r.problemi.some(function (m) { return /Glute Bridge: glutei/.test(m); }));
  const ok = X.verificaCoerenzaDocumentoPiano('Il blocco di attivazione e mobilità lavora sull\'attivazione dei glutei e sulla mobilità toracica.', piano);
  assert.ok(!ok.problemi.some(function (m) { return /core/.test(m); }));
  assert.ok(/Glute Bridge: glutei, non core/.test(X.istruzioniDocumentoDaPiano(piano)));
});

// ---- Razionale: serie reali del piano al posto dei tetti (F16-A, 29/11) ----
const sedutaV = function (n, righe, cardio) { return '## GIORNO ' + n + ' — T' + n + '\n| # | Esercizio | Serie x Rip | Note |\n|---|---|---|---|\n' + righe.map(function (r, i) { return '| ' + (i + 1) + ' | ' + r + ' | note |'; }).join('\n') + (cardio ? '\n| Cardio | Ellittica | 30 min | x |' : '') + '\n\n'; };
const PIANO_VOL = sedutaV(1, ['Panca | 4x6-8', 'Press | 3x6-8', 'Croci | 3x12', 'Dip | 3x8'], true) + sedutaV(2, ['Lat | 4x6-8', 'Row | 3x6-8', 'Face | 3x12', 'Curl | 3x8'], false) +
  '## 5) RAZIONALE\n\n**Distribuzione:**\nIl volume per seduta è contenuto (10-16 serie) per rispettare il tetto, con un totale settimanale entro le 120 serie.\n**Cardio:**\nNelle sedute con cardio il volume di serie è ridotto a 16 per rispettare la durata.\n';
test('volume reale: somma delle serie per seduta, senza cardio né core', () => {
  assert.deepStrictEqual({ ...X.volumeRealePiano(PIANO_VOL) }, { min: 13, max: 13, totale: 26 });
  assert.strictEqual(X.volumeRealePiano('testo senza sedute'), null);
});
test('razionale: "10-16 serie per seduta", "entro le 120 serie" e "ridotto a 16" diventano i numeri reali', () => {
  const r = X.applicaVolumeReale(PIANO_VOL, { giorni: 2, durata: 90, cardio: { tipo: 'ellittica', minuti: 30, sessioni: 1 } });
  assert.ok(r.includes('per seduta è contenuto (13 serie)') && !r.includes('10-16'));
  assert.ok(X.applicaVolumeReale(PIANO_VOL.replace('(10-16 serie)', 'di 10-16 serie per seduta'), { giorni: 2, durata: 90 }).includes('di 13 serie per seduta'));
  assert.ok(r.includes('totale settimanale di 26 serie') && !r.includes('120'));
  assert.ok(r.includes('Nelle sedute con cardio il tetto scende a 16 serie') && !r.includes('ridotto a 16') && !/il il/.test(r));
  assert.ok(r.startsWith(PIANO_VOL.slice(0, PIANO_VOL.indexOf('## 5) RAZIONALE'))), 'le sedute non cambiano');
  assert.strictEqual(X.applicaVolumeReale(r, { giorni: 2, durata: 90, cardio: { tipo: 'ellittica', minuti: 30, sessioni: 1 } }), r, 'idempotente');
});
test('razionale: un massimo riferito a un muscolo non diventa il totale della scheda', () => {
  const frase = 'Per il petto esegui al massimo 10 serie a settimana.';
  const r = X.applicaVolumeReale(PIANO_VOL + '\n' + frase, { giorni: 2, durata: 90 });
  assert.ok(r.includes(frase), r.slice(-200));
});
test('razionale: senza sezione razionale o senza sedute il testo resta uguale; il prompt non fa citare il tetto come volume', () => {
  const senza = sedutaV(1, ['Panca | 4x8'], false);
  assert.strictEqual(X.applicaVolumeReale(senza, { giorni: 2, durata: 60 }), senza);
  assert.ok(html.includes('non citare il tetto di serie come volume del piano e non scrivere totali settimanali di serie'));
  assert.ok(!/tetto complessivo è ' \+ r\.serieSettimana/.test(html), 'F16-C: il massimo settimanale non si passa più al modello');
  assert.ok(html.indexOf('testoScheda = applicaVolumeReale(testoScheda, parametriSalvati);') > html.indexOf('testoScheda = applicaProgressione('));
});

test('F16-A bis: separatore di tabella allineato alle colonne dell\'intestazione', () => {
  const rotto = '## GIORNO 2 — Pull A\n\n| # | Esercizio | Serie x Rip | Note Tecniche |\n|---|-------------|---------------|\n| 1 | Lat machine | 4 x 6-8 | Tira verso il petto |\n';
  const r = X.allineaSeparatoriTabella(rotto);
  assert.ok(r.includes('\n|---|---|---|---|\n'), r);
  assert.ok(r.includes('| 1 | Lat machine | 4 x 6-8 | Tira verso il petto |'));
  assert.strictEqual(X.allineaSeparatoriTabella(r), r, 'idempotente');
  const ok = '| # | A | B |\n|---|---|---|\n| 1 | x | y |';
  assert.strictEqual(X.allineaSeparatoriTabella(ok), ok, 'tabella corretta intatta');
  const troppi = '| A | B |\n|---|---|---|\n| x | y |';
  assert.ok(X.allineaSeparatoriTabella(troppi).includes('\n|---|---|\n'));
  assert.strictEqual(X.allineaSeparatoriTabella('Testo senza tabelle\n---\nAltro'), 'Testo senza tabelle\n---\nAltro');
  assert.ok(html.includes('testoScheda = allineaSeparatoriTabella(unisciCelleInPiu(testoScheda));'), 'applicata nel flusso del piano');
});

test('F16-A bis: avviso fisso sulle kcal delle opzioni, senza rompere i parser del piano nutrizionale', () => {
  const pianoNutri = fs.readFileSync(__dirname + '/fixtures/piano_nutrizionale_f16a_bis.txt', 'utf8');
  const r = X.applicaAvvisoKcalOpzioni(pianoNutri);
  assert.strictEqual(r.split(X.AVVISO_KCAL_GIORNO).length - 1, 2, 'una riga sotto ciascun giorno');
  assert.ok(/## 2 · GIORNO ALLENAMENTO — 2974 kcal\n\n\*Le kcal di ogni pasto/.test(r));
  assert.ok(/## 3 · GIORNO RIPOSO — 2624 kcal\n\n\*Le kcal di ogni pasto/.test(r));
  assert.ok(!/Pesa gli alimenti a crudo per maggiore precisione/.test(r), 'nota del modello sostituita');
  assert.strictEqual(r.split('Kcal indicative:').length - 1, 1);
  assert.ok(r.includes('minestrone di verdure') && r.includes('legumi cotti e sgocciolati'));
  const iNote = r.indexOf('Kcal indicative:'), iDisc = r.indexOf('I piani sono indicazioni generali');
  assert.ok(iNote > r.indexOf('## 5 · NOTE PRATICHE') && iNote < iDisc, 'dentro la sezione note pratiche');
  assert.strictEqual(X.applicaAvvisoKcalOpzioni(r), r, 'idempotente');
  assert.ok(r.includes('- Monitora il peso corporeo settimanalmente'), 'le altre note restano');
  assert.ok(html.includes('testoNutrizione = applicaAvvisoKcalOpzioni(testoNutrizione);'));
  assert.ok(html.includes('legumi cotti e sgocciolati; carne e pesce a crudo'), 'regola dei pesi nel prompt');
  // il controllo delle somme kcal e i parser leggono ancora lo stesso piano
  const c2 = {}; vm.createContext(c2);
  vm.runInContext(blocco('PIANO-PARSE') + ';this.v=verificaSommeKcal;', c2);
  assert.strictEqual(c2.v(r, 2974, 2624).ok, true);
  assert.strictEqual(c2.v(pianoNutri, 2974, 2624).ok, true);
});

const NUTRI_FIX = fs.readFileSync(__dirname + '/fixtures/piano_nutrizionale_f16a_bis.txt', 'utf8');
const scartiOpzioni = function (testo) {
  const out = []; let tgt = null, inG = false;
  testo.split('\n').forEach(function (l) {
    if (/^#{1,3}\s/.test(l)) { inG = /GIORNO/.test(l); tgt = null; return; }
    if (!inG) return;
    const h = /^\*\*([^*]+?)\s*[—–-]\s*(\d{2,4})\s*kcal\*\*/.exec(l.trim());
    if (h) { tgt = +h[2]; return; }
    if (tgt && /^\s*-\s/.test(l)) { const a = X.analizzaOpzione(l); out.push({ riga: l, target: tgt, kcal: a.totale, ignoto: a.quotaNonRiconosciuta, scarto: (a.totale - tgt) / tgt }); }
  });
  return out;
};
test('Tabella alimenti USDA: voci tracciabili, nomi unici, alias principali', () => {
  const T = X.ALIMENTI_KCAL;
  assert.ok(T.length >= 70);
  assert.strictEqual(new Set(T.map(function (a) { return a.k; })).size, T.length, 'chiavi uniche');
  T.forEach(function (a) {
    assert.ok(a.kc > 0, a.k);
    assert.ok(/^(SR|FF) (?:\d+|"[A-Z][^"]{5,}")/.test(a.ft) || /^derivato/.test(a.ft), 'fonte tracciata: ' + a.k);   // ID FDC o descrizione USDA esatta
    assert.ok(a.p >= 0 && a.p * 4 <= a.kc * 1.15, 'proteine plausibili: ' + a.k); if (a.kcc != null) assert.ok(a.pc > 0, 'proteine da cotto: ' + a.k);
    if (a.kcc != null) assert.ok(/ \/ (SR|FF) \d+/.test(a.ft), 'ID cotto: ' + a.k);
  });
  const k = function (n) { const a = X.trovaAlimento(n); return a && a.k; };
  assert.strictEqual(k('riso basmati'), 'riso bianco');
  assert.strictEqual(k('riso integrale'), 'riso integrale');
  assert.strictEqual(k('riso soffiato'), 'riso soffiato');
  assert.strictEqual(k('pasta integrale'), 'pasta integrale');
  assert.strictEqual(k('gallette di riso'), 'gallette di riso');
  assert.strictEqual(k('latte p.s.'), 'latte parzialmente scremato');
  assert.strictEqual(k('fiocchi di latte'), 'fiocchi di latte');
  assert.strictEqual(k('petto di pollo'), 'petto di pollo');
  assert.strictEqual(k('legumi misti'), 'legumi misti (lenticchie)');
  assert.strictEqual(k('verdure grigliate'), 'verdure miste');
  assert.strictEqual(k('melanzane grigliate'), 'melanzane');
  assert.strictEqual(k('minestrone di verdure'), null, 'piatto composto fuori tabella');
  assert.ok(X.nomiAlimentiAmmessi().includes('riso bianco') && !X.nomiAlimentiAmmessi().includes('riso basmati'));
});
test('Opzioni dei pasti: kcal calcolate dalla tabella USDA sul piano reale del 29/11', () => {
  const kc = function (riga) { return Math.round(X.analizzaOpzione(riga).totale); };
  assert.ok(Math.abs(kc('- 150 g pasta integrale + 150 g petto di pollo + 200 g verdure grigliate + 15 ml olio EVO') - 873) <= 3);
  assert.ok(Math.abs(kc('- 200 g riso basmati + 150 g salmone al forno + insalata mista + 15 ml olio EVO') - 1180) <= 5);
  assert.ok(Math.abs(kc("- 100 g fiocchi d'avena + 200 ml latte parzialmente scremato + 2 uova strapazzate + 1 banana") - 730) <= 5);
  assert.ok(kc('- 150 g riso bianco cotto') < kc('- 150 g riso bianco'), 'la variante cotta ha meno kcal');
});
test('Equilibrio opzioni: porta le opzioni al target del pasto scalando prima il carboidrato principale', () => {
  const r = X.equilibraOpzioniPasto(NUTRI_FIX);
  assert.strictEqual(r.modifiche.length, 19);
  assert.strictEqual(r.modifiche.filter(function (m) { return m.modo === 'carboidrato'; }).length, 17, 'il primo passaggio resta quello di prima');
  assert.ok(r.testo.includes('- 120 g riso basmati + 150 g salmone al forno + insalata mista + 15 ml olio EVO'));
  assert.ok(r.testo.includes('- 135 g farro + 150 g legumi misti + 100 g tofu + 200 g zucchine + 10 ml olio EVO'));
  assert.ok(r.testo.includes('- 120 g riso integrale + 180 g manzo magro + 200 g broccoli + 15 ml olio EVO'));
  assert.ok(r.testo.includes('- 150 g pasta integrale + 150 g merluzzo al vapore + 300 g verdure miste + 15 ml olio EVO'));
  assert.ok(r.testo.includes('- 135 g pane integrale + 40 g ricotta magra + 30 g miele + 200 ml latte p.s. + 1 arancia'));
  assert.ok(r.testo.includes('- 150 g pasta integrale + 150 g petto di pollo + 200 g verdure grigliate + 15 ml olio EVO'), 'opzione gia in tolleranza invariata');
  const noOpz = function (t) { return t.split('\n').filter(function (l) { return !/^- \d/.test(l); }).join('\n'); };
  assert.strictEqual(noOpz(r.testo), noOpz(NUTRI_FIX), 'titoli, macro, supplementi e note identici');
  const sc = scartiOpzioni(r.testo);
  assert.strictEqual(sc.length, 30);
  sc.forEach(function (o) { assert.strictEqual(o.ignoto, 0, o.riga); });
  // Due delle tre opzioni che il carboidrato non correggeva rientrano con il passaggio proporzionale; resta quella che richiederebbe un fattore fuori da 0,5-1,5.
  assert.ok(r.testo.includes("- 180 g yogurt greco 0% + 20 g mandorle"));
  assert.ok(r.testo.includes("- 20 g fiocchi d'avena + 90 ml latte p.s. + 1 mela"));
  const fuoriTolleranza = sc.filter(function (o) { return Math.abs(o.scarto) > 0.085; }).map(function (o) { return o.riga.trim(); });
  assert.deepStrictEqual([...fuoriTolleranza], ["- 2 gallette di riso + 30 g tonno al naturale + 1 kiwi"]);
  assert.strictEqual(X.equilibraOpzioniPasto(r.testo).modifiche.length, 0, 'idempotente');
});
test('Equilibrio opzioni: opzioni non leggibili o non scalabili restano intatte, nessuna rigenerazione', () => {
  const base = '## 2 · GIORNO ALLENAMENTO — 2974 kcal\n\n**Pranzo — 892 kcal**\n';
  const fuori = base + '- 300 g minestrone di verdure + 80 g pane integrale + 150 g petto di pollo\n';
  assert.strictEqual(X.equilibraOpzioniPasto(fuori).testo, fuori, 'molte kcal fuori tabella');
  const senzaAmido = base + '- 150 g petto di pollo + 200 g broccoli + 10 ml olio EVO\n';
  assert.strictEqual(X.equilibraOpzioniPasto(senzaAmido).testo, senzaAmido, 'nessun carboidrato e fattore proporzionale oltre 1,5');
  const troppoPoco = "## 3 · GIORNO RIPOSO — 2624 kcal\n\n**Metà Mattina — 110 kcal**\n- 30 g fiocchi d'avena + 150 ml latte p.s. + 1 mela\n";
  assert.strictEqual(X.equilibraOpzioniPasto(troppoPoco).testo, troppoPoco, 'anche dimezzando resta lontana dal target (+73%): non si tocca');
  const soloPezzi = base + '- 2 uova + 1 banana + 1 mela\n';
  assert.strictEqual(X.equilibraOpzioniPasto(soloPezzi).testo, soloPezzi, 'solo pezzi interi: niente da scalare');
  const fuoriSezione = '## 4 · SUPPLEMENTAZIONE\n\n**Pranzo — 892 kcal**\n- 500 g riso basmati\n';
  assert.strictEqual(X.equilibraOpzioniPasto(fuoriSezione).testo, fuoriSezione, 'solo nelle sezioni dei giorni');
  assert.strictEqual(X.equilibraOpzioniPasto('').testo, '');
  assert.ok(html.includes('equilibraOpzioniPasto(testoNutrizione)'), 'applicata nel flusso, senza rigenerazione');
  assert.ok(html.includes("${alimentiPer(allergie).join(', ')}"), 'elenco chiuso di alimenti nel prompt');
});

// ---- Correzioni dopo il collaudo F16-B (29/11/2026) ----
const NUTRI_B = fs.readFileSync(__dirname + '/fixtures/piano_nutrizionale_f16b.txt', 'utf8');
const ASSESS_B = fs.readFileSync(__dirname + '/fixtures/assessment_f16b.txt', 'utf8');

test('F16-B parser kcal: legge "90 g avena" e "avena 90g" con lo stesso risultato', () => {
  const a = X.analizzaOpzione('- 90 g fiocchi d\'avena + 250 ml latte parzialmente scremato + 15 g miele + 100 g mirtilli');
  const b = X.analizzaOpzione('- Fiocchi d\'avena 90g + latte parzialmente scremato 250ml + miele 15g + mirtilli 100g');
  const c = X.analizzaOpzione('- Fiocchi d\'avena 90 g + latte parzialmente scremato 250 ml + miele 15 g + mirtilli 100 g');
  assert.strictEqual(b.componenti.length, 4);
  assert.ok(Math.abs(a.kcal - b.kcal) < 0.01 && Math.abs(a.kcal - c.kcal) < 0.01, 'stesse kcal nei tre formati');
  assert.ok(b.kcal > 400 && b.kcal < 700);
  assert.strictEqual(b.quotaNonRiconosciuta, 0);
});

test('F16-B parser kcal: "banana 1 (120g)" usa il peso scritto, "Yogurt greco 0% 200g" legge 200 g', () => {
  const b = X.analizzaOpzione('- Banana 1 (120g)');
  assert.strictEqual(b.componenti[0].g, 120);
  assert.strictEqual(b.componenti[0].pezzi, 1);
  assert.ok(b.kcal > 90 && b.kcal < 125, 'kcal di una banana da 120 g: ' + b.kcal);
  const y = X.analizzaOpzione('- Yogurt greco 0% 200g');
  assert.strictEqual(y.componenti[0].g, 200);
  assert.ok(y.componenti[0].a, 'yogurt riconosciuto');
  assert.strictEqual(X.analizzaOpzione('- 1 banana (120g)').componenti[0].g, 120);
});

test('F16-B parser kcal: piano reale con alimento prima della quantità, 16 opzioni riportate al target, il resto invariato', () => {
  const r = X.equilibraOpzioniPasto(NUTRI_B);
  assert.strictEqual(r.modifiche.length, 16);   // 15 fino a F16-B bis; con il fattore minimo 0,5 rientra anche lo spuntino a +71%
  assert.strictEqual(r.modifiche.filter(function (m) { return /carboidrato/.test(m.modo); }).length, 7);
  const righe = r.testo.split('\n'), orig = NUTRI_B.split('\n');
  assert.strictEqual(righe.length, orig.length);
  let diverse = 0;
  righe.forEach(function (l, i) { if (l !== orig[i]) diverse++; });
  assert.strictEqual(diverse, 16, 'cambiano solo le 16 righe modificate');
  // il formato resta quello del modello: nome prima, quantità dopo
  const riso = r.modifiche.find(function (m) { return /Riso bianco 110g/.test(m.prima); });
  assert.ok(riso && /Riso bianco 90g \+ salmone 160g/.test(riso.dopo), riso && riso.dopo);
  r.modifiche.forEach(function (m) {
    const an = X.analizzaOpzione(m.dopo);
    assert.ok(Math.abs(an.totale - m.target) / m.target <= 0.08 + 0.005, m.dopo + ' ' + Math.round(an.totale) + ' vs ' + m.target);
  });
});

test('F16-B: gli spuntini senza carboidrato da scalare rientrano con il passaggio proporzionale; sotto 0,5 si applica 0,5 se basta per rientrare', () => {
  const r = X.equilibraOpzioniPasto(NUTRI_B);
  assert.ok(r.testo.includes('Gallette di riso 15g + ricotta magra 50g + miele 5g + kiwi 1 (100g)'), 'spuntino +71%: con il fattore minimo 0,5 rientra (+6%)');
  const m = r.modifiche.find(function (x) { return /Fiocchi di latte 120g/.test(x.prima); });
  assert.strictEqual(m.modo, 'proporzionale');
  assert.strictEqual(m.kcalPrima > m.target * 1.3 && Math.abs(m.kcalDopo - m.target) / m.target <= 0.08, true, 'spuntino +37% riportato al target');
  assert.match(m.dopo, /banana 1 \(120g\)/, 'i pezzi interi non cambiano');
});

test('F16-B parser kcal: il formato "90 g avena" continua a funzionare sul piano di F16-A bis', () => {
  const r = X.equilibraOpzioniPasto(NUTRI_FIX);
  assert.strictEqual(r.modifiche.filter(function (m) { return m.modo === 'carboidrato'; }).length, 17);
});

test('F16-B proiezione: tabella spezzata riparata, una sola intestazione e un solo separatore', () => {
  const x = X.riparaTabellaProiezione(ASSESS_B);
  const i = x.indexOf('## 6'), sez = x.slice(i, x.indexOf('La perdita teorica', i));
  const righe = sez.split('\n').filter(function (r) { return r.trim(); });
  const tab = righe.filter(function (r) { return /^\s*\|/.test(r); });
  assert.strictEqual(tab.length, 7, 'intestazione, separatore e 5 righe');
  assert.ok(tab.every(function (r) { return /\|\s*$/.test(r); }), 'ogni riga chiusa da |');
  assert.strictEqual(tab.filter(function (r) { return /^\s*\|[\s:|-]+\|\s*$/.test(r) && /-{3}/.test(r); }).length, 1);
  assert.ok(!/\|\n\n\|/.test(sez), 'nessuna riga vuota dentro la tabella');
  assert.strictEqual(X.riparaTabellaProiezione(x), x, 'idempotente');
});

test('F16-B proiezione: il resto del documento non cambia e le altre tabelle non vengono toccate', () => {
  const x = X.riparaTabellaProiezione(ASSESS_B);
  const prima = ASSESS_B.slice(0, ASSESS_B.indexOf('## 6')), dopo = x.slice(0, x.indexOf('## 6'));
  assert.strictEqual(dopo, prima);
  const altra = '## 3 · ALTRO\n\n| A | B |\n|---|---|\n| 1 | 2\n\n| C | D |\n|---|---|\n| 3 | 4 |\n';
  assert.strictEqual(X.riparaTabellaProiezione(altra), altra, 'fuori dalla sezione Proiezione nulla cambia');
});

test('F16-B deficit totale: 88.400 diventa 8.400 anche in una riga di tabella; i formati con ":" restano validi', () => {
  const x = X.allineaTotaleSurplus(ASSESS_B, -100);
  assert.match(x, /\| Deficit totale \| 8\.400 kcal in 84 giorni/);
  assert.ok(!/88\.400/.test(x));
  assert.strictEqual(X.allineaTotaleSurplus('Deficit totale: 99.999 kcal', -100), 'Deficit totale: 8.400 kcal');
  assert.strictEqual(X.allineaTotaleSurplus('| **Surplus totale** | ~ 1.000 kcal |', 286), '| **Surplus totale** | ~ 24.024 kcal |');
  assert.strictEqual(X.allineaTotaleSurplus('| Peso | 80 kg |', -100), '| Peso | 80 kg |');
});

test('F16-B progressione: la frase dei principianti c\'è solo per i principianti, in documento e chat', () => {
  const frase = /principianti non aggiungere peso prima della quarta settimana/;
  const PIANO_MIN = '## GIORNO 1 — Push A\n| # | Esercizio | Serie×Rip | Note Tecniche |\n|---|---|---|---|\n| 1 | Panca piana con bilanciere | 4×6-8 | Scapole addotte |\n';
  assert.match(X.istruzioniDocumentoDaPiano(PIANO_MIN, { livello: 'principiante' }), frase);
  assert.ok(!frase.test(X.istruzioniDocumentoDaPiano(PIANO_MIN, { livello: 'intermedio' })));
  assert.ok(!frase.test(X.istruzioniDocumentoDaPiano(PIANO_MIN, { livello: 'avanzato' })));
  assert.match(X.istruzioniDocumentoDaPiano(PIANO_MIN), frase, 'livello non noto: la frase resta (è già condizionata ai principianti)');
  assert.match(X.regolaPerLivello(X.REGOLE_COACH, ''), frase);
  assert.match(X.regolaPerLivello(X.REGOLE_COACH, undefined), frase);
  assert.match(X.istruzioniDocumentoDaPiano(PIANO_MIN, { livello: 'intermedio' }), /Con ripetizioni fisse/);
  assert.match(X.regolaPerLivello(X.REGOLE_COACH, 'principiante'), frase);
  assert.ok(!frase.test(X.regolaPerLivello(X.REGOLE_COACH, 'intermedio')));
  assert.match(X.regolaPerLivello(X.REGOLE_COACH, 'intermedio'), /Con ripetizioni fisse/);
  assert.ok(X.regolaPerLivello(X.REGOLE_COACH, 'intermedio').includes('PAROLE DI CURA'), 'il resto delle regole resta');
});

test('F16-B progressione: riga del piano e documento hanno la stessa frase sui principianti per lo stesso livello', () => {
  const frase = /principianti non aggiungere peso prima della quarta settimana/;
  ['principiante', 'intermedio', 'avanzato'].forEach(function (liv) {
    const nelPiano = X.testoProgressione({ livello: liv });
    const nelDoc = X.istruzioniDocumentoDaPiano('## GIORNO 1 — A\n| # | Esercizio | Serie×Rip | Note Tecniche |\n|---|---|---|---|\n| 1 | Panca piana | 4×6-8 | x |\n', { livello: liv });
    assert.strictEqual(frase.test(nelPiano), frase.test(nelDoc), 'coerenti per ' + liv);
    assert.strictEqual(frase.test(nelPiano), liv === 'principiante');
  });
});

// ---- Revisione delle correzioni F16-B: casi limite e regressioni ----
test('revisione parser: testo dopo la quantità ("160g alla griglia", "100g (2 fette)", "90gr") letto e riscritto senza perdere il testo', () => {
  const a = X.analizzaOpzione('- Petto di pollo 160g alla griglia + pane integrale 100g (2 fette) + avena 90gr');
  assert.strictEqual(a.illeggibile, false);
  assert.deepStrictEqual([...a.componenti.map(function (c) { return c.g; })], [160, 100, 90]);
  assert.strictEqual(a.componenti[1].riscrivi(55), 'pane integrale 55g (2 fette)');
  assert.strictEqual(a.componenti[0].riscrivi(55), 'Petto di pollo 55g alla griglia');
  const y = X.analizzaOpzione('- Yogurt greco 0% 200g');
  assert.strictEqual(y.componenti[0].riscrivi(150), 'Yogurt greco 0% 150g', 'la percentuale nel nome non viene toccata');
});

test('revisione parser: un componente con una cifra non capita blocca la modifica dell\'opzione (niente carboidrati gonfiati)', () => {
  const riga = '- Riso bianco 60g + petto di pollo (150-160 g) + olio EVO 10ml';
  assert.strictEqual(X.analizzaOpzione(riga).illeggibile, true);
  const piano = '## GIORNO ALLENAMENTO — 2000 kcal\n**Pranzo — 600 kcal**\n' + riga + '\n';
  const r = X.equilibraOpzioniPasto(piano);
  assert.strictEqual(r.modifiche.length, 0);
  assert.strictEqual(r.testo, piano);
  assert.strictEqual(X.analizzaOpzione('- Riso bianco 60g + insalata + yogurt greco 0% 100g').illeggibile, false, 'senza cifre (o solo percentuale) non è illeggibile');
});

test('revisione proiezione: due tabelle legittime nella sezione non vengono fuse', () => {
  const due = '## 6 · PROIEZIONE 12 SETTIMANE\n\n| Parametro | Valore |\n|---|---|\n| Peso | 80 kg |\n\n| Esercizio | Oggi | 12 sett. |\n|---|---|---|\n| Squat | 60 | 70 |\n\nTesto.\n';
  assert.strictEqual(X.riparaTabellaProiezione(due), due);
  // riga aperta ma la tabella dopo ha colonne diverse: si chiude la riga, non si fonde
  const diverse = due.replace('| Peso | 80 kg |', '| Peso | 80 kg');
  assert.strictEqual(X.riparaTabellaProiezione(diverse), due);
});

test('revisione totale: non tocca valori al giorno o alla settimana; corregge grassetto e "deficit calorico totale"', () => {
  const f = function (t) { return X.allineaTotaleSurplus(t, -100); };
  ['| Deficit totale | 100 kcal/giorno × 84 giorni = 8.400 kcal |', 'Deficit totale giornaliero: 100 kcal', '| Deficit totale settimanale | 700 kcal |', 'Deficit totale: 100 kcal al giorno'].forEach(function (t) { assert.strictEqual(f(t), t); });
  assert.strictEqual(f('| Deficit calorico totale | 88.400 kcal |'), '| Deficit calorico totale | 8.400 kcal |');
  assert.strictEqual(f('| **Deficit totale** | **88.400 kcal** |'), '| **Deficit totale** | **8.400 kcal** |');
  assert.strictEqual(f('Deficit totale in 12 settimane (84 giorni): 88.400 kcal'), 'Deficit totale in 12 settimane (84 giorni): 8.400 kcal');
});

// ---- Difetto 3 di F16-B: IAM (Indice di Aderenza Mentale) calcolato dall'app: carico rispetto al livello + diario ----
const ORA = Date.parse('2026-11-30T12:00:00Z');
const voci = function (n, energia, emotivo, giorniFa) {
  const out = [];
  for (let k = 0; k < n; k++) out.push({ ts: ORA - ((giorniFa || 0) + k) * 86400000, energia: energia, stato_emotivo: emotivo });
  return out;
};

test('IAM carico: esito da livello e sedute (ACSM 2009: 2-3, 3-4, 4-5), solo tre valori ammessi', () => {
  const e = function (liv, g) { return X.valutaIAM({ livello: liv, giorni: g, durata: 60 }).esito; };
  assert.deepStrictEqual([2, 3, 4, 5, 6].map(function (g) { return e('principiante', g); }), ['sostenibile', 'sostenibile', 'impegnativo', 'non sostenibile', 'non sostenibile']);
  assert.deepStrictEqual([2, 3, 4, 5, 6].map(function (g) { return e('intermedio', g); }), ['sostenibile', 'sostenibile', 'sostenibile', 'impegnativo', 'non sostenibile']);
  assert.deepStrictEqual([2, 3, 4, 5, 6].map(function (g) { return e('avanzato', g); }), ['sostenibile', 'sostenibile', 'sostenibile', 'sostenibile', 'impegnativo']);
  ['principiante', 'intermedio', 'avanzato', '', undefined, 'boh'].forEach(function (l) { ['2', 6, '', undefined, 'x'].forEach(function (g) { assert.ok(X.ESITI_IAM.includes(X.valutaIAM({ livello: l, giorni: g }).esito)); }); });
  assert.strictEqual(X.valutaIAM({ giorni: '5' }).esito, 'impegnativo', 'livello non noto: intermedio');
  assert.deepStrictEqual([...X.ESITI_IAM], ['sostenibile', 'impegnativo', 'non sostenibile']);
});

test('IAM diario: medie solo sui valori presenti, solo ultimi 30 giorni, minimo 7 voci', () => {
  let d = X.statoDiarioIAM(voci(10, '2', '4'), ORA);
  assert.strictEqual(d.energia, 2); assert.strictEqual(d.emotivo, 4); assert.strictEqual(d.sufficiente, true); assert.strictEqual(d.basso, true);
  d = X.statoDiarioIAM(voci(6, '1', '1'), ORA);
  assert.strictEqual(d.sufficiente, false, '6 voci non bastano'); assert.strictEqual(d.basso, false);
  d = X.statoDiarioIAM(voci(10, '1', '1', 31), ORA);
  assert.strictEqual(d.voci, 0, 'voci più vecchie di 30 giorni escluse'); assert.strictEqual(d.sufficiente, false);
  // valori mancanti: non contano come 3
  d = X.statoDiarioIAM(voci(7, '2', '').concat(voci(5, '', '', 8)), ORA);
  assert.strictEqual(d.energia, 2); assert.strictEqual(d.emotivo, null); assert.strictEqual(d.sufficiente, true);
  // voci con la sola data (senza ts)
  d = X.statoDiarioIAM([1, 2, 3, 4, 5, 6, 7].map(function (k) { return { data: '2026-11-2' + k, energia: '4', stato_emotivo: '3' }; }), ORA);
  assert.strictEqual(d.energia, 4); assert.strictEqual(d.basso, false);
  [null, undefined, {}, 'x', []].forEach(function (v) { assert.strictEqual(X.statoDiarioIAM(v, ORA).sufficiente, false); });
});

test('IAM: il diario basso peggiora l\'esito di un gradino, non lo migliora mai, e senza dati non incide', () => {
  const p4 = { livello: 'intermedio', giorni: 4, durata: 60 }, p5 = { livello: 'intermedio', giorni: 5, durata: 60 }, p6 = { livello: 'intermedio', giorni: 6, durata: 60 };
  const basso = X.statoDiarioIAM(voci(10, '2', '2'), ORA), alto = X.statoDiarioIAM(voci(10, '5', '5'), ORA), pochi = X.statoDiarioIAM(voci(3, '1', '1'), ORA);
  assert.strictEqual(X.valutaIAM(p4, basso).esito, 'impegnativo');
  assert.strictEqual(X.valutaIAM(p4, basso).carico, 'sostenibile');
  assert.strictEqual(X.valutaIAM(p5, basso).esito, 'non sostenibile');
  assert.strictEqual(X.valutaIAM(p6, basso).esito, 'non sostenibile');
  assert.strictEqual(X.valutaIAM(p6, alto).esito, 'non sostenibile', 'un diario ottimo non migliora l\'esito');
  assert.strictEqual(X.valutaIAM(p4, alto).esito, 'sostenibile');
  assert.strictEqual(X.valutaIAM(p4, pochi).esito, 'sostenibile');
  assert.match(X.valutaIAM(p4, pochi).descrizione, /dati del diario insufficienti/);
  assert.match(X.valutaIAM(p4, null).descrizione, /dati del diario insufficienti/);
  // soglia: 2,5 non è "basso"
  assert.strictEqual(X.valutaIAM(p4, { sufficiente: true, basso: false, energia: 2.5, emotivo: 2.5 }).esito, 'sostenibile');
});

test('IAM: titolo e descrizione scritti dal codice', () => {
  const v = X.valutaIAM({ livello: 'intermedio', giorni: '4', durata: '60' }, X.statoDiarioIAM(voci(10, '2', '4'), ORA));
  assert.strictEqual(v.titolo, 'IAM — INDICE DI ADERENZA MENTALE: IMPEGNATIVO');
  assert.strictEqual(v.descrizione, 'Carico: sostenibile — 4 sedute a settimana da 60 minuti, entro le 3-4 raccomandate per il livello intermedio (ACSM 2009).\nDiario (ultimi 30 giorni): energia media 2 su 5, stato emotivo medio 4 su 5; valori bassi (sotto 2,5): l\'indice peggiora di un gradino.');
  assert.strictEqual(X.valutaIAM({ livello: 'principiante', giorni: 6, durata: 90 }).titolo, 'IAM — INDICE DI ADERENZA MENTALE: NON SOSTENIBILE');
  assert.match(X.valutaIAM({ livello: 'principiante', giorni: 6, durata: 90 }).descrizione, /oltre le 2-3 raccomandate/);
});

test('IAM: il titolo della sezione nel documento è quello calcolato, il resto non cambia', () => {
  const x = X.applicaTitoloIAM(ASSESS_B, 'sostenibile');
  assert.ok(x.includes('\n## 4 · IAM — INDICE DI ADERENZA MENTALE: SOSTENIBILE\n'));
  assert.strictEqual(x.replace('## 4 · IAM — INDICE DI ADERENZA MENTALE: SOSTENIBILE', '## 4 · IAM'), ASSESS_B);
  assert.strictEqual(X.applicaTitoloIAM(x, 'sostenibile'), x, 'idempotente');
  assert.strictEqual(X.applicaTitoloIAM('## 4) IAM: livello alto\ntesto', 'non sostenibile'), '## 4) IAM — INDICE DI ADERENZA MENTALE: NON SOSTENIBILE\ntesto');
  assert.strictEqual(X.applicaTitoloIAM('Nessuna sezione', 'sostenibile'), 'Nessuna sezione');
  assert.strictEqual(X.applicaTitoloIAM(ASSESS_B, 'giorniminsostenibile'), ASSESS_B, 'valore non ammesso (vecchi assessment): nessuna modifica');
});

test('IAM: il modello riceve l\'esito calcolato e non decide più il livello', () => {
  const v0 = X.valutaIAM({ livello: 'principiante', giorni: 6, durata: 90 });
  const v = X.vincoloIAM({ iam: v0.esito, iam_desc: v0.descrizione });
  assert.match(v, /IAM — INDICE DI ADERENZA MENTALE: NON SOSTENIBILE/);
  assert.match(v, /Non cambiare l'esito/);
  assert.match(v, /Priorità:/);
  assert.match(v, /dati del diario insufficienti/);
  assert.match(v, /piano nutrizionale va aggiornato/);
  assert.match(v, /non è un diario alimentare/);
  assert.match(v, /non scrivere "calcolato dall'app"/);
  assert.ok(!/Esito calcolato dall'app/.test(v), 'nessuna frase interna che il modello possa copiare');
  assert.strictEqual(X.vincoloIAM({ iam: 'giorniminsostenibile' }), '');
  assert.ok(!/3\. IAM: sostenibile|IAM_DESC/.test(html), 'la chiamata 1 non chiede più l\'IAM al modello');
  assert.ok(/iam: iamCalcolato\.esito/.test(html) && /vincoloIAM\(r\)/.test(html) && /applicaTitoloIAM\(x, r && r\.iam\)/.test(html) && /statoDiarioIAM\(await caricaDiario\(\)\)/.test(html));
  assert.ok(!/v\.emotivo \|\| 3/.test(html), 'niente più medie con il valore finto 3');
});

// ---- Correzioni dopo il collaudo F16-B bis (30/11/2026) ----
const NUTRI_BBIS = fs.readFileSync(__dirname + '/fixtures/piano_nutrizionale_f16b_bis.txt', 'utf8');
const PIANO_BBIS = fs.readFileSync(__dirname + '/fixtures/piano_allenamento_f16b_bis.txt', 'utf8');

test('F16-B bis spuntini: le opzioni sopra il titolo rientrano entro la tolleranza con la scalatura proporzionale', () => {
  const prima = scartiOpzioni(NUTRI_BBIS).filter(function (o) { return Math.abs(o.scarto) > 0.08; });
  assert.strictEqual(prima.length, 11, 'nel file reale 11 opzioni fuori tolleranza, tutte spuntini');
  const r = X.equilibraOpzioniPasto(NUTRI_BBIS);
  assert.strictEqual(r.modifiche.length, 11);
  r.modifiche.forEach(function (m) {
    assert.strictEqual(m.modo, 'proporzionale');
    assert.ok(/Metà/.test(m.pasto), 'solo spuntini: ' + m.pasto);
    assert.ok(m.fattore >= 0.5 && m.fattore <= 1.5);
    assert.ok(Math.abs(m.kcalDopo - m.target) / m.target <= 0.08, m.dopo);
  });
  assert.ok(r.testo.includes("- Yogurt greco 0% 150 g + fiocchi d'avena 25 g + miele 10 g + noci 10 g"));
  assert.ok(r.testo.includes("- Gallette di riso 25 g + burro d'arachidi 15 g + mela 1 (150 g)"), 'la mela intera non cambia');
  const dopo = scartiOpzioni(r.testo).filter(function (o) { return Math.abs(o.scarto) > 0.08; });
  assert.deepStrictEqual([...dopo.map(function (o) { return o.riga.trim(); })], [], 'F16-C: anche quella con fattore sotto 0,5 rientra con il minimo');
  assert.ok(r.testo.includes('- Gallette di riso 15 g + ricotta magra 50 g + mela 1 (150 g)'));
  const noOpz = function (t) { return t.split('\n').filter(function (l) { return !/^- [A-ZÀ-Ù]/.test(l) || /\*\*/.test(l); }).join('\n'); };
  assert.strictEqual(noOpz(r.testo), noOpz(NUTRI_BBIS), 'titoli, macro, supplementi e note identici');
  assert.strictEqual(X.equilibraOpzioniPasto(r.testo).modifiche.length, 0, 'idempotente');
});

test('F16-B bis spuntini: il giorno calcolato con le opzioni torna vicino al target', () => {
  const media = function (t) {
    const perPasto = {}; let giorno = '';
    let target = 0;
    t.split('\n').forEach(function (l) {
      if (/^## .*GIORNO/.test(l)) { giorno = /ALLENAMENTO/.test(l) ? 'A' : 'R'; return; }
      if (/^## /.test(l)) { giorno = ''; return; }
      const h = /^\*\*([^*]+?) — (\d+) kcal\*\*/.exec(l);
      if (h && giorno) { target = giorno + h[1]; perPasto[target] = []; return; }
      if (giorno && /^- /.test(l) && perPasto[target]) perPasto[target].push(X.analizzaOpzione(l).totale);
    });
    const tot = { A: 0, R: 0 };
    Object.keys(perPasto).forEach(function (k) { const v = perPasto[k]; tot[k[0]] += v.reduce(function (a, x) { return a + x; }, 0) / v.length; });
    return tot;
  };
  const prima = media(NUTRI_BBIS), dopo = media(X.equilibraOpzioniPasto(NUTRI_BBIS).testo);
  assert.ok(prima.A - 2741 > 140 && prima.R - 2391 > 95, 'prima: giorni sopra il target');
  assert.ok(Math.abs(dopo.A - 2741) < 40, 'allenamento ' + Math.round(dopo.A));
  assert.ok(Math.abs(dopo.R - 2391) < 70, 'riposo ' + Math.round(dopo.R));
});

test('F16-B bis progressione: la riga scritta come voce di elenco ("- **Progressione**: …") viene sostituita dalla regola unica', () => {
  assert.match(PIANO_BBIS, /^- \*\*Progressione\*\*: metodo di Weider/m, 'nel file reale la riga è del modello');
  const x = X.applicaProgressione(PIANO_BBIS, { livello: 'intermedio' });
  const riga = x.split('\n').find(function (l) { return /Progressione/.test(l); });
  assert.strictEqual(riga, '- **Progressione:** ' + X.testoProgressione({ livello: 'intermedio' }));
  assert.strictEqual(x.split('\n').length, PIANO_BBIS.split('\n').length);
  assert.strictEqual(X.applicaProgressione('**Progressione:** x', { livello: 'principiante' }), '**Progressione:** ' + X.testoProgressione({ livello: 'principiante' }), 'la forma senza trattino resta valida');
  assert.strictEqual(X.applicaProgressione(x, { livello: 'intermedio' }), x, 'idempotente');
});

// ---- F16-C (12/12): 3×45, performance, nessuna limitazione ----
const NUTRI_C = fs.readFileSync(__dirname + '/fixtures/piano_nutrizionale_f16c.txt', 'utf8');
const PIANO_C = fs.readFileSync(__dirname + '/fixtures/piano_allenamento_f16c.txt', 'utf8');
const PROFILO_C = { giorni: 3, durata: 45, livello: 'intermedio', obiettivo: 'performance' };

test('F16-C spuntini: le due opzioni a +68% e +58% rientrano con il fattore minimo 0,5; tutte le 30 opzioni entro la tolleranza', () => {
  const prima = scartiOpzioni(NUTRI_C).filter(function (o) { return Math.abs(o.scarto) > 0.085; });
  assert.strictEqual(prima.length, 2, 'nel file reale 2 spuntini del giorno di riposo fuori tolleranza');
  const r = X.equilibraOpzioniPasto(NUTRI_C);
  assert.strictEqual(r.modifiche.length, 2);
  r.modifiche.forEach(function (m) { assert.strictEqual(m.fattore, 0.5); assert.ok(Math.abs(m.kcalDopo - m.target) / m.target <= 0.08, m.dopo); });
  assert.ok(r.testo.includes('- Gallette di riso 15 g + ricotta magra 40 g + miele 5 g + arancia 1 (180 g)'), 'la frutta intera non cambia');
  assert.ok(r.testo.includes("- Gallette di riso 15 g + burro d'arachidi 10 g + pera 1 (150 g)"));
  assert.strictEqual(scartiOpzioni(r.testo).filter(function (o) { return Math.abs(o.scarto) > 0.085; }).length, 0);
  assert.strictEqual(X.equilibraOpzioniPasto(r.testo).modifiche.length, 0, 'idempotente');
});

test('F16-C scalatura: in aumento oltre 1,5 l\'opzione resta come scritta', () => {
  const t = '## 2 · GIORNO ALLENAMENTO — 2974 kcal\n\n**Pranzo — 892 kcal**\n- 150 g petto di pollo + 200 g broccoli + 10 ml olio EVO\n';
  assert.strictEqual(X.equilibraOpzioniPasto(t).testo, t);
});

test('F16-C razionale: "il tetto di 33 serie complessive" diventa il volume reale del piano; il tetto per seduta resta', () => {
  const r = X.riepilogoScheda(PROFILO_C);
  assert.strictEqual(r.capPieno, 11);
  assert.strictEqual(r.serieSettimana, 33);
  assert.strictEqual(X.volumeRealePiano(PIANO_C).totale, 31);
  const dopo = X.applicaVolumeReale(PIANO_C, PROFILO_C);
  assert.ok(!/33 serie/.test(dopo), 'il massimo settimanale non compare più');
  assert.ok(dopo.includes('rispettando un volume di 31 serie complessive e il minimo di 4 serie'));
  assert.strictEqual(dopo.split('## 5) RAZIONALE')[0], PIANO_C.split('## 5) RAZIONALE')[0], 'fuori dal razionale non cambia niente');
  const perSeduta = PIANO_C.replace('il tetto di 33 serie complessive', 'il tetto di 11 serie per seduta');
  assert.ok(X.applicaVolumeReale(perSeduta, PROFILO_C).includes('il tetto di 11 serie per seduta'));
  assert.strictEqual(X.applicaVolumeReale(dopo, PROFILO_C), dopo, 'idempotente');
});

test('F16-C avvertenze: nei piani e nei documenti l\'unico rinvio al medico è la frase fissa con ⚠', () => {
  assert.ok(!X.REGOLE_COACH.includes('non scrivere che lo è e rinvia al medico o al fisioterapista'), 'la vecchia regola faceva scrivere rinvii a parole');
  assert.match(X.REGOLE_COACH, /l'unico rinvio al medico è l'avviso qui sotto/);
  // la parte della chat sta in REGOLA_SALUTE_CHAT, che non arriva ai piani (decisione A)
  assert.ok(!/rinvia al medico specialista/.test(X.REGOLE_COACH));
  assert.match(html, /const REGOLA_SALUTE_CHAT = `[\s\S]*?Se chiede se un esercizio è adatto a lui, non dirlo sicuro e rinvia al medico specialista/);
  const istr = X.istruzioniDocumentoDaPiano(PIANO_C, PROFILO_C);
  assert.ok(!/e al medico o al fisioterapista\./.test(istr));
  assert.match(istr, /Non scrivere inviti a consultare il medico o altri professionisti e non riportare l'avviso ⚠ del piano/);
});

test('F16-C chat: l\'assessment attuale prevale su memoria e storico, che restano nel contesto', () => {
  assert.match(X.REGOLA_PRIORITA_CHAT, /prevalgono sulla memoria sul cliente e sui messaggi precedenti/);
  assert.match(X.REGOLA_PRIORITA_CHAT, /parti dagli esercizi e dalle varianti del piano attuale/);
  assert.ok(html.includes('${testoProfiloPerPrompt(memoria.profilo)}\n\n${chatDiarioContext}\n\n${REGOLA_PRIORITA_CHAT}'), 'la regola è nel prompt della chat, dopo memoria e diario');
  assert.ok(html.includes("const messages = [{ role: 'user', content: systemPrompt }, { role: 'assistant', content: 'Sono il tuo Coach. Cosa vuoi affrontare oggi?' }, ...chatHistory]"), 'lo storico della conversazione resta tutto');
  assert.ok(html.includes("ASSESSMENT ATTUALE${data.assessment.data ? ' (del ' + data.assessment.data + ')' : ''}"));
});
