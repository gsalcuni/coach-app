// Difetto 2 (25/12/2026): la chat già aperta usava il piano vecchio dopo un nuovo assessment.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const fn = n => { const a = html.indexOf('async function ' + n + '('); return html.slice(a, html.indexOf('\n}\n', a) + 3); };
function ambiente(risposta) {
  const c = { console: { warn() {}, log() {} }, BIN_ALLENAMENTO: 'a', storicoLetto: false, storico: {}, binLeggiOggetto: async () => { const r = risposta(); if (r instanceof Error || r === null) return { ok: false, dati: null }; try { return { ok: true, dati: JSON.parse(r) }; } catch (e) { return { ok: false, dati: null }; } }, dichiarazioniSalute: () => [], pianoPerChat: () => '', contestoPianoChat: () => '', datiCalcolatiChat: () => '' };
  vm.createContext(c);
  // le funzioni non definite qui restituiscono testo vuoto: interessa solo quale assessment viene usato
  const corpo = fn('caricaContextoAssessment'); (corpo.match(/\b[a-z][A-Za-z]+(?=\()/g) || []).forEach(f => { if (!(f in c) && !['function', 'if', 'catch', 'test', 'parse', 'isArray', 'warn', 'map', 'join', 'filter'].includes(f)) c[f] = () => ''; });
  vm.runInContext("var chatAssessmentContext='', livelloChat='', saluteAssessmentChat=[], chatSenzaDati=true;" + corpo + ';this.f=caricaContextoAssessment;', c);
  return c;
}
const dati = ob => JSON.stringify({ assessment: { completato: true, data: '2026-12-25', parametri: { peso: '82', altezza: '185', eta: '49', obiettivo: ob }, report: { salute_dichiarata: [] } } });

test('rilettura: il nuovo assessment sostituisce il vecchio; se la lettura fallisce resta quello già caricato', async () => {
  let r = dati('performance'); const c = ambiente(() => r);
  await c.f(); assert.match(c.chatAssessmentContext, /Obiettivo: performance/);
  r = dati('definizione'); await c.f(); assert.match(c.chatAssessmentContext, /Obiettivo: definizione/); assert.doesNotMatch(c.chatAssessmentContext, /performance/);
  for (const guasto of [null, '{rotto', new Error('rete')]) { r = guasto; await c.f(); assert.match(c.chatAssessmentContext, /Obiettivo: definizione/); }
  r = '{}'; await c.f(); assert.doesNotMatch(c.chatAssessmentContext, /ASSESSMENT ATTUALE/, 'letto bene ma senza assessment: non resta quello vecchio');
});

test('si rilegge a ogni apertura e un messaggio inviato subito aspetta la lettura', () => {
  const p = fn('preparaChat'); assert.ok(p.indexOf('caricaContextoAssessment()') < p.indexOf('chatHistory.length === 0'));
  assert.doesNotMatch(p.slice(0, p.indexOf('chatHistory.length === 0')), /caricaMemoria|chatHistory =/);
  const i = fn('inviaMessaggioChat'); assert.ok(i.indexOf('await Promise.race([chatInCaricamento') > 0 && i.indexOf('chatInCaricamento') < i.indexOf('chatHistory.push'));
});
