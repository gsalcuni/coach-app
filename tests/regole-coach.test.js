// Voce 28: le regole del coach (Master Document 9.7.4) sono presenti nei prompt.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const src = html.match(/\/\/ COACH-REGOLE-START([\s\S]*?)\/\/ COACH-REGOLE-END/);
assert.ok(src, 'marcatori COACH-REGOLE non trovati');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src[1] + ';this.R=REGOLE_COACH;', ctx);
const R = ctx.R;

test('le cinque regole sono nel testo', () => {
  assert.ok(/fonti scientifiche[\s\S]*prevalgono sempre sui testi divulgativi/.test(R), 'fonti');
  assert.ok(/Performance luglio 2020/.test(R) && /Bodybuilding e allenamento in palestra/.test(R), 'testi divulgativi elencati');
  assert.ok(/non modulare né l'allenamento né la dieta sulle fasi del ciclo/.test(R), 'ciclo');
  assert.ok(/raccomandazioni specifiche su allenamento e dieta non esistono/.test(R), 'perimenopausa');
  assert.ok(/mai l'eliminazione della cellulite/.test(R) && /deficit calorici aggressivi/.test(R), 'cellulite');
  assert.ok(!/rimandalo al medico/.test(R), 'salute: regole separate per piani e chat (decisione A)');
  assert.match(html, /const REGOLA_SALUTE_CHAT = `[\s\S]*?disturbi alimentari, rimandalo al medico/);
});

test('le regole sono inserite nel prompt della chat e nei prompt dei piani', () => {
  // le regole entrano nei tre prompt tramite regolaPerLivello (toglie la frase dei principianti ai livelli diversi)
  assert.strictEqual(html.split('${regolaPerLivello(REGOLE_COACH,').length - 1, 3);
  assert.strictEqual(html.split('${REGOLE_COACH}').length - 1, 0, 'mai le regole grezze nei prompt');
  const i = html.indexOf('REGOLA SUI FATTI'), j = html.indexOf('${chatAssessmentContext}', i);
  assert.ok(html.slice(i, j).includes('${regolaPerLivello(REGOLE_COACH, livelloChat)}'), 'chat');
  assert.ok(/const ctxAllenamento = [^\n]*\$\{regolaPerLivello\(REGOLE_COACH, parametriSalvati\.livello\)\}\$\{REGOLA_SALUTE_PIANI\}`/.test(html), 'piano allenamento');
  assert.ok(/const ctxNutrizione = [^\n]*\$\{regolaPerLivello\(REGOLE_COACH, parametriSalvati\.livello\)\}\$\{REGOLA_SALUTE_PIANI\}`/.test(html), 'piano nutrizionale');
});

test('le regole non contengono promesse vietate né istruzioni sul ciclo', () => {
  assert.ok(!/fase luteale|fase follicolare|periodizza.*ciclo/i.test(R));
  assert.ok(!/eliminare la cellulite|eliminazione garantita/i.test(R));
});
