// Assessment: niente inviti liberi al medico o al fisioterapista; assessment e piani senza il file delle regole interne (20/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const m = html.match(/\/\/ COERENZA-START([\s\S]*?)\/\/ COERENZA-END/);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(m[1] + ';this.togli=togliRinviiMedicoDocumento;', ctx);
const proxy = require('../netlify/functions/claude-proxy.js');

test('assessment del 20/12: tolti il rinvio al medico/fisioterapista e la riga ⚠ finale, resto intatto', () => {
  const doc = fs.readFileSync(__dirname + '/fixtures/assessment_20dic_knowledge.txt', 'utf8');
  assert.match(doc, /consultare il medico o il fisioterapista/);
  const out = ctx.togli(doc);
  assert.doesNotMatch(out, /consultare il medico o il fisioterapista/);
  assert.doesNotMatch(out, /⚠ Da valutare con un medico specialista/);
  assert.doesNotMatch(out, /professionista della salute abilitato/);
  assert.match(out, /Il core \(Dead Bug, Bird Dog, Pallof Press, Plank TRX nel riscaldamento\) supporta la stabilità lombo-pelvica\./);
  assert.match(out, /non sostituiscono il parere del medico\. Non tengono conto di patologie/);
  assert.match(out, /## 6 · PROIEZIONE/);
  assert.match(out, /\| Peso corporeo \| 82,0 kg \| ~82,0 kg \|/);
});

test('assessment del 12/12: tolto "consulta un fisioterapista", la riga resta se ha altro testo', () => {
  const doc = fs.readFileSync(__dirname + '/fixtures/assessment_f16c.txt', 'utf8');
  const out = ctx.togli(doc);
  assert.doesNotMatch(out, /consulta un fisioterapista/);
  assert.doesNotMatch(out, /Raccomandazione:\*\* per anteroversione/);
  assert.doesNotMatch(out, /⚠ Da valutare con un medico specialista/, 'niente avviso ⚠ rimasto orfano');
  assert.match(out, /non sostituiscono il parere del medico/);
});

test('casi limite: elenchi, frasi senza invito, tabelle e titoli non toccati', () => {
  assert.strictEqual(ctx.togli('- Allena i glutei. Rivolgiti a un ortopedico se senti dolore.'), '- Allena i glutei.');
  assert.strictEqual(ctx.togli('1. Prenota una visita dal fisiatra.'), '');
  assert.strictEqual(ctx.togli('Il medico non è necessario per iniziare.'), 'Il medico non è necessario per iniziare.');
  assert.strictEqual(ctx.togli('| Esercizio | consulta il medico |'), '| Esercizio | consulta il medico |');
  assert.strictEqual(ctx.togli('## Chiedi al medico'), '## Chiedi al medico');
  assert.strictEqual(ctx.togli('*⚠ Da valutare con un medico specialista prima di eseguire.*'), '');
  assert.strictEqual(ctx.togli('Testo finale.\n\n---\n\n*⚠ Da valutare con un medico specialista prima di eseguire.*'), 'Testo finale.\n');
  assert.strictEqual(ctx.togli('Stacco rumeno con manubri ⚠ Da valutare con un medico specialista prima di eseguire.'), 'Stacco rumeno con manubri ⚠ Da valutare con un medico specialista prima di eseguire.');
});

test('collegamento: il documento passa dal nuovo controllo; le chiamate non della chat escludono le fonti interne', () => {
  assert.match(html, /x = togliRinviiMedicoDocumento\(normalizzaAvvisiLimitazione\(togliRimandiInterni\(normalizzaElenchi\(x\)/);
  assert.match(html, /body\.escludiFontiInterne = true;/);
  const src = fs.readFileSync(__dirname + '/../netlify/functions/claude-proxy.js', 'utf8');
  assert.match(src, /filtraFontiInterne\(trovati, body\.escludiFontiInterne === true\)/);
});

test('proxy: filtro delle fonti interne solo quando richiesto', () => {
  const mm = [{ score: 0.6, metadata: { fonte: 'CoachApp regole interne v1.txt' } }, { score: 0.5, metadata: { fonte: 'Kreider.pdf' } }];
  assert.deepStrictEqual(proxy.filtraFontiInterne(mm, true).map(x => x.metadata.fonte), ['Kreider.pdf']);
  assert.strictEqual(proxy.filtraFontiInterne(mm, false).length, 2);
  assert.deepStrictEqual(proxy.filtraFontiInterne(undefined, true), []);
});

test('peer review: abbreviazioni, falsi positivi, avviso orfano, elenco rinumerato', () => {
  // la frase si toglie intera anche con "es." e parentesi: nessun moncone
  assert.strictEqual(ctx.togli('Mobilità buona. Per sintomi, consultare il medico (es. ortopedico) prima di proseguire. Riprendi con gradualità.'),
    'Mobilità buona. Riprendi con gradualità.');
  // non sono inviti: restano
  ['Consulta il piano di allenamento per gli esercizi con la palla medica.',
   'Dopo la seduta dovresti sentirti stanco ma non esausto; il medico sportivo non è richiesto.',
   'Non serve il parere del medico per camminare.',
   "L'apporto proteico supporta la massa magra (Kerksick 2018, p. 14)."].forEach(function (f) { assert.strictEqual(ctx.togli(f), f, f); });
  // sono inviti: si tolgono
  ['Chiedi al medico di controllare il ferro.', 'Senti il medico prima di iniziare.', 'Prenota una visita specialistica.',
   'Per il dolore alla spalla fatti vedere da un ortopedico.'].forEach(function (f) { assert.strictEqual(ctx.togli(f), '', f); });
  // l'avviso ⚠ non resta da solo dopo aver tolto la frase prima, e il grassetto non resta aperto
  assert.strictEqual(ctx.togli('**Raccomandazione:** per la postura, consulta un fisioterapista. ⚠ Da valutare con un medico specialista prima di eseguire'), '');
  assert.strictEqual(ctx.togli('**Nota: consulta il medico.** Prosegui con il piano.'), 'Prosegui con il piano.');
  // elenco numerato: tolta la voce 3, le successive si rinumerano (anche con una riga vuota in mezzo)
  assert.strictEqual(ctx.togli('1. Uno.\n2. Due.\n3. Rivolgiti a uno specialista.\n\n4. Quattro.\n5. Cinque.\n\nTesto.\n1. Altro elenco.'),
    '1. Uno.\n2. Due.\n\n3. Quattro.\n4. Cinque.\n\nTesto.\n1. Altro elenco.');
});

test('peer review: la chat non chiede di escludere le fonti interne', () => {
  assert.strictEqual((html.match(/escludiFontiInterne/g) || []).length, 1, 'il flag è impostato in un solo punto');
  const i = html.indexOf('body.escludiFontiInterne = true;');
  const blocco = html.slice(html.lastIndexOf('async function', i), i);
  assert.match(blocco, /async function unaChiamata/);
});
