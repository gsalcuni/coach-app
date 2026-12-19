// Regola chat sugli integratori (19/12/2026) e ricerca web Tavily limitata ai siti attendibili.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const m = html.match(/\/\/ INTEGRATORI-START([\s\S]*?)\/\/ INTEGRATORI-END/);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(m[1] + ';this.R=REGOLA_INTEGRATORI_CHAT;this.c=contestoIntegratoriChat;', ctx);
process.env.TAVILY_API_KEY = 'chiave-finta';
const proxy = require('../netlify/functions/claude-proxy.js');

test('regola chat: tre casi, dosi della sezione, niente prescrizioni fuori tabella, web citato', () => {
  const R = ctx.R;
  assert.match(R, /1\) Creatina, caffeina e proteine in polvere/);
  assert.match(R, /stesse dosi e condizioni, senza cambiarle, spiega sempre a cosa serve e perché/);
  assert.match(R, /2\) Integratori esclusi dal piano/);
  ['Beta-alanina', 'BCAA', 'HMB', 'Glutammina', 'Carnitina', 'Tribulus', 'Brucia grassi', 'Omega-3', 'Vitamina D'].forEach(function (x) { assert.ok(R.includes(x), x); });
  assert.match(R, /3\) Qualunque altro integratore: di' che non è nel piano/);
  assert.match(R, /citando titolo e sito e dicendo che vengono dal web/);
  assert.match(R, /singolo studio chiamalo prova preliminare/);
  assert.match(R, /non prescrivere e non aggiungere al piano integratori che non ci sono/);
  assert.match(R, /dolore o da un infortunio, rinvia al medico specialista/);
});

test('collaudo 20/12: niente citazioni a memoria, niente dosi da studi, creatina con perché e avvisi', () => {
  const R = ctx.R;
  assert.match(R, /cita solo fonti presenti nella KNOWLEDGE BASE o nei RISULTATI WEB di questo messaggio/);
  assert.match(R, /non aggiungere autori, anni o riviste che non sono scritti lì e non citare studi a memoria/);
  assert.match(R, /Se una fonte riporta una dose di un integratore che non è nella sezione, non riportarla/);
  assert.match(R, /spiega sempre a cosa serve e perché/);
  assert.match(R, /il peso che sale di 1-2 kg nel primo mese e la creatinina/);
});

test('contesto chat: stessa sezione del piano, con le dosi del profilo', () => {
  const s = ctx.c({ sesso: 'M', eta: 49, peso: 82, giorni: 3, obiettivo: 'performance', attrezzatura: 'palestra_completa' }, 164);
  assert.match(s, /INTEGRATORI DEL PIANO/);
  assert.match(s, /200 mg circa 60 minuti prima/);
  assert.match(s, /non raggiungi 164 g/);
  assert.strictEqual(ctx.c({}, 0), '');
});

test('la regola e il contesto sono collegati alla chat', () => {
  assert.match(html, /\$\{REGOLA_PRIORITA_CHAT\}\n\n\$\{REGOLA_INTEGRATORI_CHAT\}/);
  assert.match(html, /contestoPianoChat\(r\.piano_allenamento_completo\) \+ contestoIntegratoriChat\(p,/);
});

test('Tavily: ricerca limitata alla lista di siti attendibili', () => {
  const b = proxy.corpoTavily('collagene tendini', 'k');
  assert.deepStrictEqual(b.include_domains, proxy.DOMINI_ATTENDIBILI);
  ['pubmed.ncbi.nlm.nih.gov', 'ods.od.nih.gov', 'efsa.europa.eu', 'salute.gov.it', 'ausport.gov.au', 'sinu.it'].forEach(function (d) { assert.ok(proxy.DOMINI_ATTENDIBILI.includes(d), d); });
  assert.ok(!proxy.DOMINI_ATTENDIBILI.some(function (d) { return /examine|mayoclinic|wikipedia/.test(d); }));
});

test('Tavily: titolo e indirizzo davanti al testo, scarta i siti non ammessi', () => {
  const out = proxy.formattaRisultatiTavily([
    { title: 'Collagen review', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8521576/', content: 'COL improves joint pain' },
    { title: 'Negozio', url: 'https://www.negozio-integratori.it/collagene', content: 'compra ora' },
    { title: 'AIS', url: 'https://www.ausport.gov.au/ais/x', content: 'Group B' },
    { title: 'Falso', url: 'https://pubmed.ncbi.nlm.nih.gov.truffa.com/x', content: 'no' }
  ]);
  assert.match(out, /\[Fonte web: Collagen review — https:\/\/pmc\.ncbi\.nlm\.nih\.gov\/articles\/PMC8521576\/\]\nCOL improves joint pain/);
  assert.match(out, /\[Fonte web: AIS — https:\/\/www\.ausport\.gov\.au\/ais\/x\]/);
  assert.doesNotMatch(out, /negozio|compra ora|truffa/);
  assert.strictEqual(proxy.formattaRisultatiTavily(undefined), '');
});

test('proxy: il prompt dei risultati web chiede di citare titolo e sito', () => {
  const src = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  assert.match(src, /RISULTATI WEB \(solo da siti attendibili\)/);
  assert.match(src, /cita titolo e sito e di' che vengono dal web/);
});
