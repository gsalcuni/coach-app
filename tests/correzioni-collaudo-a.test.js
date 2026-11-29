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
vm.runInContext(blocco('SCHEDA-FLEX') + blocco('COACH-REGOLE') + blocco('COERENZA') + blocco('PRESC') + blocco('NUTRI-CALC') + blocco('INDICI') +
  ';this.X={AVVISO_LIMITAZIONE,REGOLE_COACH,normalizzaAvvisiLimitazione,verificaAvvisiPiano,verificaParoleDiCura,verificaCoerenzaDocumentoPiano,pianoPerChat,contestoPianoChat,pianoPerDocumento,istruzioniDocumentoDaPiano,istruzioniMobilita,validaBloccoMobilita,parseBloccoMobilita,momentoMobilita,righePiano,calcolaBMI,classeBMI,formatoDecimale,calcolaVitaFianchi,vincoloIndiciCorporei,allineaCifreSurplus,calcolaNutrizione,estraiPrescrizioni,cercaPrescrizione,parsePianoSessioni};', ctx);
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
  const chat = 'Lavora sulla postura.\n⚠ Detto questo: non ti dico che è sicuro. Con la tua postura va valutata con un medico o fisioterapista.';
  const n = X.normalizzaAvvisiLimitazione(chat);
  assert.ok(n.includes(A + '.'));
  assert.ok(!/Detto questo/.test(n));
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
  const f = html.match(/function popolaTabAllenamentoAssessment\(pianoTesto\) \{[\s\S]*?\n\}\n/);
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
  const f = html.match(/function popolaTabAllenamentoAssessment\(pianoTesto\) \{[\s\S]*?\n\}\n/)[0];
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
  assert.ok(html.includes('x = allineaCifreSurplus(x, n.delta);'));
  const n = X.calcolaNutrizione({ peso: 82, altezza: 185, eta: 49, sesso: 'M', lavoro: 'sedentario', giorni: 6, obiettivo: 'massa', livello: 'principiante' });
  assert.ok(n.ok);
  assert.ok(Math.abs(n.delta) > 0);
});

test('parole di cura: servono una fonte nella stessa frase, altrimenti forma attenuata', () => {
  assert.ok(X.verificaParoleDiCura('Iperlordosi e anteriorizzazione del bacino si correggono con rinforzo degli addominali.').length === 1);
  assert.ok(X.verificaParoleDiCura('Lo stretching risolve la lordosi lombare.').length === 1);
  assert.ok(X.verificaParoleDiCura('Questo esercizio cura il dolore alla spalla.').length === 1);
  assert.deepStrictEqual([...X.verificaParoleDiCura('Iperlordosi e anteriorizzazione del bacino si correggono con rinforzo (Autore 2019).')], []);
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
  assert.ok(html.includes('risposta = normalizzaAvvisiLimitazione(risposta);'));
  assert.ok(html.includes('const probCura = verificaParoleDiCura(risposta);'));
  assert.strictEqual((html.match(/Riscrivi la tua ultima risposta correggendo questo/g) || []).length, 1, 'un solo nuovo tentativo');
  assert.ok(html.includes('async function chiamaProxy(tentativo, extra)'));
});

test('piano e documento: controlli e normalizzazione collegati al flusso di generazione', () => {
  assert.ok(html.includes('let testoScheda = normalizzaAvvisiLimitazione(t6.trim());'));
  assert.ok(html.includes('verificaAvvisiPiano(t), verificaParoleDiCura(t)'));
  assert.ok(html.includes('const nuovoSN = normalizzaAvvisiLimitazione(nuovoS.trim());'));
  assert.ok(html.includes('let x = normalizzaAvvisiLimitazione(normalizzaElenchi(String(t).trim()));'));
  assert.ok(html.includes('verificaParoleDiCura(doc).forEach'), 'parole di cura anche nel controllo del documento');
});

test('le regole del documento e dell\'affermazione ripetono la frase fissa e il divieto di cura', () => {
  const m = html.match(/const REGOLA_AFFERMAZIONI = ('[^\n]*');/);
  assert.ok(m, 'costante trovata');
  const R = vm.runInNewContext(m[1]);
  assert.ok(R && /usa solo la frase fissa indicata nelle regole del coach/.test(R));
  assert.ok(/cura, corregge, risolve o elimina una postura o un dolore senza una fonte specifica/.test(R));
  assert.ok(!/indica prudenza/i.test(R), 'niente istruzione "indica prudenza" che genera forme alternative');
  assert.ok(!/indica prudenza e rinvia/i.test(X.REGOLE_COACH));
});
