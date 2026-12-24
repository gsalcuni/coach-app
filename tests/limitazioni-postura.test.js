// Passo 1 (coerenza assessment/piano): regola delle limitazioni, postura nel piano, numerazione dei titoli.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const src = html.match(/\/\/ COACH-REGOLE-START([\s\S]*?)\/\/ COACH-REGOLE-END/);
assert.ok(src, 'marcatori COACH-REGOLE non trovati');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src[1] + ';this.R=REGOLE_COACH;this.A=AVVISO_LIMITAZIONE;', ctx);
const R = ctx.R, A = ctx.A;

test('la regola delle limitazioni vale per qualsiasi limitazione e ha l\'ordine di scelta', () => {
  assert.ok(/LIMITAZIONI FISICHE/.test(R));
  assert.ok(/qualsiasi limitazione, dichiarata dall'utente o emersa dall'analisi posturale/.test(R), 'dichiarate ed emerse');
  assert.ok(/esercizio a minor rischio oppure uno con beneficio documentato nei brani ricevuti; non aggiungere una citazione per giustificare la scelta di un esercizio/.test(R), 'ordine di scelta');
  assert.ok(/Non presentare mai un esercizio come sicuro/.test(R), 'mai sicuro');
  assert.ok(/Non lasciare mai la scelta vuota/.test(R), 'mai risultato vuoto');
  assert.ok(/in tutti i file e in chat/.test(R), 'coerenza tra i file');
});

test('l\'avviso al medico specialista ha un testo fisso, presente nella regola', () => {
  assert.strictEqual(A, '⚠ Da valutare con un medico specialista prima di eseguire');
  assert.ok(R.includes('"' + A + '"'), 'avviso tra virgolette nella regola');
});

test('la regola non nomina una sola limitazione (non solo la schiena)', () => {
  const i = R.indexOf('LIMITAZIONI FISICHE'), j = R.indexOf('- FONTI');
  const bloc = R.slice(i, j);
  assert.ok(/ginocchia/.test(bloc) && /spalle/.test(bloc) && /schiena/.test(bloc));
});

test('il piano riceve l\'analisi posturale', () => {
  assert.ok(/const ctxAllenamento = [^\n]*Postura[^\n]*\$\{r1\.postura\}[^\n]*\$\{regolaPerLivello\(REGOLE_COACH/.test(html));
});

test('numerazione dei titoli del piano: 1, 2, 3, 4, 5 senza salti', () => {
  const m = html.match(/const promptSchedaCompleta = `[\s\S]*?`;/);
  assert.ok(m, 'promptSchedaCompleta');
  const p = m[0];
  assert.ok(/1\)PRINCIPI/.test(p) && /2\)CORE/.test(p) && /3\)RISCALDAMENTO E MOBILITÀ/.test(p) && /4\)NOTE per limitazioni fisiche/.test(p) && /5\)RAZIONALE/.test(p));
  assert.ok(/progressiva 1, 2, 3, 4, 5/.test(html), 'formato con cinque sezioni');
});

test('le note sulle limitazioni includono quelle emerse dalla postura', () => {
  const m = html.match(/const promptSchedaCompleta = `[\s\S]*?`;/)[0];
  assert.ok(/limitazioni dichiarate e quelle emerse dalla postura/.test(m));
});

test('niente note sul tetto di serie o sul cardio sotto i titoli delle sedute', () => {
  const m = html.match(/const formatoAllenamento = `[^`]*`;/);
  assert.ok(m && /Non scrivere sotto i titoli delle sedute note sul tetto di serie o sul cardio/.test(m[0]));
});
