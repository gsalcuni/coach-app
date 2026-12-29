// Pacchetto chat e fonti (29/12/2026)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC', 'INTEGRATORI', 'COACH-REGOLE'].map(b).join('\n') + ';Object.assign(this, { dosiFuoriPiano, controllaCitazioniChat, rigaFontiChat, fontiCitateInChat, CLASSIFICAZIONE_FONTI });', X);

test('dosi: la quantità scritta dall\'utente vale solo per la sostanza di cui parlava', () => {
  assert.strictEqual(X.dosiFuoriPiano('Per le articolazioni prendi 15 g di collagene al giorno.', ['Uso 15 g di olio a pasto. Il collagene serve?']).length, 1);
  assert.strictEqual(X.dosiFuoriPiano('15 g di collagene sono la dose usata in molti studi.', ['Prendo 15 g di collagene: sono troppi?']).length, 0);
});
test('dosi: caffeina oltre 200 mg per dose segnalata, il limite giornaliero di 400 mg no', () => {
  assert.strictEqual(X.dosiFuoriPiano('Prendi 500 mg di caffeina prima della seduta.', ['Quanta caffeina?']).length, 1);
  assert.strictEqual(X.dosiFuoriPiano('Prendi 300 mg di caffeina prima della seduta.', ['Quanta caffeina?']).length, 1);
  assert.strictEqual(X.dosiFuoriPiano('Con la caffeina non superare 400 mg nella giornata, sommando caffè e tè.', ['Quanta caffeina?']).length, 0);
  assert.strictEqual(X.dosiFuoriPiano('La dose di caffeina è 200 mg circa 60 minuti prima.', ['Quanta caffeina?']).length, 0);
});
test('citazione web: con il titolo di un altro articolo resta solo il sito', () => {
  const fonti = { knowledge: [], web: [{ titolo: 'Melatonin and sleep quality in athletes', sito: 'pubmed.ncbi.nlm.nih.gov', url: 'https://pubmed.ncbi.nlm.nih.gov/1/' }] };
  assert.strictEqual(X.controllaCitazioniChat('Aiuta il sonno (Magnesium for muscle cramps review, pubmed.ncbi.nlm.nih.gov).', fonti, 'melatonina?'), 'Aiuta il sonno (pubmed.ncbi.nlm.nih.gov).');
  const giusta = 'Aiuta il sonno (Melatonin and sleep quality in athletes, pubmed.ncbi.nlm.nih.gov).';
  assert.strictEqual(X.controllaCitazioniChat(giusta, fonti, 'melatonina?'), giusta);
});
test('fonti in chat: quelle citate nella risposta compaiono anche se non vengono dall\'ultima ricerca', () => {
  assert.match(X.rigaFontiChat(null, 'Gli esercizi multiarticolari reclutano il core (Behm 2024).'), /Fonti consultate dall'app[\s\S]*Behm/);
  assert.strictEqual(X.rigaFontiChat(null, 'Nessuna citazione qui.'), '');
  const c = X.CLASSIFICAZIONE_FONTI.find(x => (x[3] || []).length && (x[4] || []).length);
  const cit = 'Lo dice (' + c[3][0] + ' ' + c[4][0] + ').';
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.fontiCitateInChat(null, { knowledge: [c[0] + '.pdf', 'altro-file.pdf'] }, cit).knowledge)), [c[0] + '.pdf']);
  assert.strictEqual(X.fontiCitateInChat(null, { knowledge: [c[0] + '.pdf'] }, 'Nessuna citazione.'), null);
});
test('ricerca web: per un integratore fuori dal piano la knowledge vale solo se i brani nominano la sostanza', async () => {
  vm.runInContext('this.termini = terminiIntegratori;', X);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.termini('La melatonina e il magnesio aiutano il sonno?'))), ['melato', 'magnes']);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.termini('Serve il ferro?'))), ['iron']);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.termini('Quante serie per il petto?'))), []);
  const src = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  assert.ok(src.includes("if (contesto && termini.length && !termini.some(x => contesto.testo.toLowerCase().includes(x))) { fontiCoach.fuori_tema = termini; contesto = null; }"));
  assert.ok(src.indexOf('fontiCoach.fuori_tema = termini') < src.indexOf('const web = await cercaTavily('));
  assert.ok(html.includes('terminiChat: terminiIntegratori(testo).length ? terminiIntegratori(testo) : undefined,'));
});
