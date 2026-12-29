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
  assert.match(R, /Non citare mai studi, autori o riviste a memoria/);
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
  assert.match(html, /\$\{REGOLA_PRIORITA_CHAT\}\$\{contestoSaluteChat\(saluteSegnalateChat\)\}\$\{allergieSegnalateChat[^\n]*\}\n\n\$\{REGOLA_INTEGRATORI_CHAT\}/);
  assert.match(html, /contestoPianoChat\(r\.piano_allenamento_completo\) \+ datiCalcolatiChat\(r\.piano_allenamento_completo, p\) \+ contestoIntegratoriChat\(p,/);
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

const ctx2 = {}; vm.createContext(ctx2);
vm.runInContext(m[1] + ';this.riga=rigaFontiChat;', ctx2);

vm.runInContext('this.cl=classificaFonte;', ctx2);
test('riga fonti: gruppi, nomi leggibili, regole interne nascoste, titoli web neutralizzati', () => {
  const r = ctx2.riga({ knowledge: ['CoachApp regole interne v1.txt', 'Khatri2021_Article_TheEffectsOfCollagenPeptideSup.pdf', 'doc_1300961180824 (1).pdf', 'You Can Heal Your Life - Louise Hay.pdf', 'Nuovo file sconosciuto_2027.pdf', 'Khatri2021_Article_TheEffectsOfCollagenPeptideSup.pdf'],
    web: [{ titolo: 'Ashwagandha <script>x</script> **review**', sito: 'pubmed.ncbi.nlm.nih.gov', url: 'https://pubmed.ncbi.nlm.nih.gov/1/' }] });
  assert.strictEqual(r, "\n---\n**Fonti consultate dall'app**\n- Studi e linee guida: Revisione sistematica sul collagene (Khatri 2021)\n- Manuali tecnici: Manuale di Body Building (Bruscia 2011)\n- Libri di coaching: You Can Heal Your Life (Louise Hay 1984)\n- Altre fonti: Nuovo file sconosciuto 2027\n- Web: Ashwagandha &lt;script&gt;x&lt;/script&gt; review (pubmed.ncbi.nlm.nih.gov)");
  assert.strictEqual(ctx2.riga({ knowledge: ['CoachApp regole interne v1.txt'] }), '');
  assert.strictEqual(ctx2.riga(null), '');
  assert.strictEqual(ctx2.riga({ knowledge: [], web: [] }), '');
});

test('classificazione: nomi reali dell\'indice (spazi doppi, "(1)") e decisioni del 20/12', () => {
  const casi = [
    ['International society of sports nutrition position stand  nutritional concerns of the female athlete.pdf', 'S', /Sims 2023/],
    ['International society of sports nutrition position stand_nutritional concerns of the female athlete.pdf', 'S', /Sims 2023/],
    ['Part II. Common questions and misconceptions about creatine supplementation  what does the scientific evidence really show .pdf', 'S', /parte II/],
    ['Common questions and misconceptions about creatine supplementation_what does  the scientific evidence really show..pdf', 'S', /Antonio 2021/],
    ['EFSA Journal - 2015 -  - Scientific Opinion on the safety of caffeine.pdf', 'S', /EFSA 2015/],
    ['EFSA Journal - Scientific Opinion on the safety of caffeine.pdf', 'S', /sintesi/],
    ['sport-psychology--linking-theory-to-practice-gangyan-s-cruz-j-jaenes-jc (1).pdf', 'C', /Sport Psychology/],
    ['fnut0700082 (1).pdf', 'S', /Fruttosio/],
    ['women-06-00047.pdf', 'S', /perimenopausa/],
    ['The Stress Proof Brain.txt', 'C', /Stress-Proof/],
    ['Flow by Mihaly Csikszentmihali PDF (1).pdf', 'C', /Csikszentmihalyi/],
    ['science-and-development-of-muscle-hypertrophy-brad-schoenfeld-2933 (1).pdf', 'M', /Schoenfeld/],
    ['highintensitytrainingthemikementzerwaymikementzer2932 (1).pdf', 'M', /Mentzer/]
  ];
  casi.forEach(function (c) { const r = ctx2.cl(c[0]); assert.strictEqual(r.gruppo, c[1], c[0]); assert.match(r.nome, c[2], c[0]); });
});

test('regola: caso 3 con citazioni solo delle fonti ricevute; collegamento in chat', () => {
  // 20/12 mattina: citazioni ammesse solo per le fonti ricevute, mai nomi di file, mai a memoria
  assert.match(ctx.R, /Per il caso 3 puoi citare nel testo solo le fonti ricevute in questo messaggio, come indicato in CITAZIONI IN CHAT/);
  assert.doesNotMatch(ctx.R, /secondo le fonti della knowledge|viene dalla knowledge/, 'niente istruzioni che fanno scrivere "knowledge"');
  assert.match(html, /const REGOLA_CITAZIONI_CHAT = '[^\n]*Non scrivere mai nomi di file \(per esempio "\.pdf"\)/);
  assert.match(ctx.R, /Non citare mai studi, autori o riviste a memoria, nemmeno se li ricordi/);
  assert.doesNotMatch(ctx.R, /non scrivere nomi di autori, anni, riviste/);
  assert.doesNotMatch(ctx.R, /è un errore/);
  assert.doesNotMatch(ctx.R, /se è pertinente, citando la fonte/);
  assert.match(html, /if \(!extra\) \{ fontiChat = data\.fonti_coach \|\| null;/);
  assert.match(html, /const aggiunte = avvisoAl \+ fraseSaluteChat\(segnale\.voci, saluteSegnalateChat, saluteAssessmentChat\) \+ rigaFontiChat\(fontiCitateInChat\(fontiChat && Object\.assign\(\{\}, fontiChat, \{ web: fontiWebUsate\(risposta, fontiChat\.web\) \}\), fontiConversazioneChat, risposta\), risposta\);/);
  assert.match(html, /chatHistory\.push\(\{ role: 'assistant', content: risposta \}\);/);
});

test('proxy: restituisce le fonti knowledge e web realmente usate', () => {
  const c = proxy.costruisciContesto([
    { score: 0.6, metadata: { fonte: 'A.pdf', testo: 'a1' } }, { score: 0.55, metadata: { fonte: 'A.pdf', testo: 'a2' } },
    { score: 0.5, metadata: { fonte: 'A.pdf', testo: 'a3' } }, { score: 0.45, metadata: { fonte: 'B.pdf', testo: 'b' } },
    { score: 0.3, metadata: { fonte: 'C.pdf', testo: 'c' } }]);
  assert.deepStrictEqual(c.fonti, ['A.pdf', 'B.pdf']);
  assert.match(c.testo, /\[Fonte: A\.pdf\]\na1/);
  assert.strictEqual(proxy.costruisciContesto([{ score: 0.3, metadata: {} }]), null);
  const f = proxy.fontiTavily([{ title: 'T', url: 'https://www.ausport.gov.au/x', content: 'c' }, { title: 'N', url: 'https://negozio.it/x', content: 'c' }]);
  assert.deepStrictEqual(f, [{ titolo: 'T', sito: 'ausport.gov.au', url: 'https://www.ausport.gov.au/x', voto: null }]);
  const src = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  assert.match(src, /fonti_coach: fontiCoach/);
});

test('regole interne: mai mostrate all\'utente né nominate dal modello', () => {
  const c = proxy.costruisciContesto([
    { score: 0.6, metadata: { fonte: 'CoachApp regole interne v1.txt', testo: 'Creatina - dose: 3 g (Kreider 2017, p. 12)' } },
    { score: 0.5, metadata: { fonte: 'Kreider.pdf', testo: 'k' } }]);
  assert.deepStrictEqual(c.fonti, ['Kreider.pdf']);
  assert.doesNotMatch(c.testo, /regole interne/i);
  assert.match(c.testo, /\[Fonte: sintesi delle fonti scientifiche \(non nominarla: cita le fonti indicate tra parentesi nel testo\)\]\nCreatina - dose/);
  assert.strictEqual(proxy.costruisciContesto([{ score: 0.6, metadata: { fonte: 'CoachApp regole interne v1.txt', testo: 'x' } }]).fonti.length, 0);
  assert.match(ctx.R, /Non parlare mai di regole interne, decisioni o documenti interni dell'app/);
  assert.doesNotMatch(ctx.c({ obiettivo: 'massa', peso: 75 }, 150), /regole interne/);
});

test('proxy: variabili mancanti segnalate nel log e in fonti_coach.errore (incidente del 20/12)', () => {
  assert.deepStrictEqual(proxy.variabiliRagMancanti({ PINECONE_INDEX_HOST: 'h', MY_OPENAI_API_KEY: 'x' }), ['PINECONE_API_KEY', 'OPENAI_API_KEY']);
  assert.deepStrictEqual(proxy.variabiliRagMancanti({ PINECONE_API_KEY: 'a', PINECONE_INDEX_HOST: 'h', OPENAI_API_KEY: 'o' }), []);
  const src = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  assert.match(src, /console\.error\('RAG disattivato, variabili mancanti: '/);
  assert.match(src, /fontiCoach\.errore = String\(ragErr\.message/);
});
