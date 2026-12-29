// Pacchetto allergie (29/12/2026): stesse esclusioni ovunque, nessuna voce persa, controllo su ciò che la frase propone, avvisi conservati, chat senza profilo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const X = { console: { log() {}, info() {}, warn() {} } }; vm.createContext(X);
vm.runInContext(['SCHEDA-FLEX', 'COERENZA', 'ALIMENTI-KCAL', 'ALLERGIE', 'NUTRI-CALC', 'INTEGRATORI', 'COACH-REGOLE', 'MEMORIA'].map(b).join('\n') +
  ';Object.assign(this, { allergieDi, propostaVietata, trovaAllergeni, controllaAllergeni, sezioneIntegratori, bloccoAllergie, avvisoAllergeniChat, titoloSenzaVietati, aggiungiMessaggioMemoria, messaggiDaMostrare, messaggiPerModello, memoriaVuota, normalizzaMemoria });', X);
const J = v => JSON.parse(JSON.stringify(v));
const al = (altro, voci) => X.allergieDi({ allergie: { voci: voci || [], altro: altro || '' } });
const integratori = a => X.sezioneIntegratori({ obiettivo: 'massa', peso: 80, altezza: 180, eta: 35, sesso: 'M', allergie: a }, 150);

test('nessuna voce dichiarata si perde, con o senza virgole', () => {
  const casi = {
    'kiwi, banana, pera, mela, ceci, avocado, pollo, piselli, arachidi': 9, 'latte uova soia kiwi': 4, 'kiwi banana pera': 3, 'soia nichel': 2,
    'noci brasiliane': 1, 'patate dolci': 1, 'petto di pollo': 1, 'burro di arachidi': 1, 'latte e derivati': 1, 'allergia grave a gamberi e crostacei crudi': 1, nessuna: 0
  };
  for (const k in casi) assert.strictEqual(al(k).testi.length, casi[k], k + ' -> ' + al(k).testi.join(', '));
  assert.ok(al('latte uova soia kiwi').testi.includes('kiwi'));
  assert.match(html, /id="p-allergie-altro" maxlength="400"/);
});
test('latte di mucca è latte, latte di soia è soia, sgombro è pesce', () => {
  assert.deepStrictEqual(J(al('latte di mucca').voci), ['latte']); assert.deepStrictEqual(J(al('latte di capra').voci), ['latte']);
  assert.deepStrictEqual(J(al('latte di soia').voci), ['soia']); assert.deepStrictEqual(J(al("latte d'avena").voci), ['glutine']);
  assert.deepStrictEqual(J(al('intollerante al latte di mucca').voci), ['lattosio']); assert.deepStrictEqual(J(al('sgombro').voci), ['pesce']);
});
test('integratori: stesse esclusioni del menu; senza allergie il testo non cambia', () => {
  assert.doesNotMatch(integratori({ voci: [], altro: 'latte di mucca' }), /complete: latte|siero di latte, caseina/);
  assert.doesNotMatch(integratori({ voci: [], altro: 'sgombro' }), /\(salmone, sgombro/);
  assert.match(integratori(undefined), /complete: latte, siero di latte, caseina o uovo/); assert.match(integratori(undefined), /\(salmone, sgombro, sardine\)/);
});
test('si controlla ciò che la frase propone, non ciò che dice di evitare', () => {
  const si = [['Sostituisci il tonno con tofu.', 'soia'], ['Evita le uova e usa yogurt greco.', 'latte'], ['Mangia yogurt greco invece del tofu.', 'latte'], ['Se sei allergico al latte prendi whey isolate.', 'latte']];
  const no = ['Evita latte, yogurt e formaggi freschi.', 'Non usare latte o yogurt.', 'Al posto dello yogurt greco usa tofu.', 'Al posto del latte, bevi latte di soia.', 'Sostituisci il latte con una bevanda di riso.',
    'Lo yogurt contiene latte: non usarlo.', 'Evita di usare latte.', 'Non puoi mangiare yogurt, ma puoi usare tofu.', 'Usa tofu al posto di yogurt, latte e formaggi.'];
  si.forEach(([f, k]) => { assert.ok(X.propostaVietata(f, al('', [k])).length, f); assert.match(X.avvisoAllergeniChat(f, al('', [k])), /Non usarli/); });
  no.forEach(f => assert.strictEqual(X.propostaVietata(f, al('', ['latte'])).length, 0, f));
});
test('titoli: si toglie solo la parte con il cibo vietato', async () => {
  const uova = al('', ['uova']);
  assert.strictEqual(X.titoloSenzaVietati('## Colazione con uova', uova), '## Colazione'); assert.strictEqual(X.titoloSenzaVietati('## Colazione', uova), '## Colazione');
  assert.strictEqual(X.titoloSenzaVietati('## ALLERGIE E INTOLLERANZE: uova', uova), '## ALLERGIE E INTOLLERANZE: uova');
  const t = await X.controllaAllergeni('## Colazione con uova\nBevi acqua.', uova, null); assert.strictEqual(t, '## Colazione\nBevi acqua.');
  assert.strictEqual(X.trovaAllergeni(t, uova).length, 0);
});
test('riquadro: affettati, e avviso se un cibo vietato resta', () => {
  assert.match(X.bloccoAllergie(al('', ['latte'])), /Tacchino affettato e altri affettati/); assert.doesNotMatch(X.bloccoAllergie(al('kiwi')), /affettati/);
  const a = al('', ['latte']); a.restano = ['yogurt']; assert.match(X.bloccoAllergie(a), /possono comparire ancora yogurt\. Non usarli/);
});
test('storico della chat: l\'avviso resta con il consiglio, non va al modello, e si ricalcola per i messaggi vecchi', () => {
  let m = X.aggiungiMessaggioMemoria(X.memoriaVuota(), 'user', 'spuntino?', '1');
  m = X.aggiungiMessaggioMemoria(m, 'assistant', 'Mangia arachidi.', '2', '\n\n---\n**Attenzione:** hai dichiarato arachidi. Non usarli.\nFonti: X');
  m = X.normalizzaMemoria(J(m));
  assert.match(X.messaggiDaMostrare(m, () => ' RICALCOLATO')[1].content, /^Mangia arachidi\.[\s\S]*Non usarli[\s\S]*Fonti: X$/);
  assert.deepStrictEqual(J(X.messaggiPerModello(m)), [{ role: 'user', content: 'spuntino?' }, { role: 'assistant', content: 'Mangia arachidi.' }]);
  let v = X.aggiungiMessaggioMemoria(X.aggiungiMessaggioMemoria(X.memoriaVuota(), 'user', 'spuntino?', '1'), 'assistant', 'Mangia arachidi.', '2');
  assert.match(X.messaggiDaMostrare(v, t => X.avvisoAllergeniChat(t, al('', ['arachidi'])))[1].content, /Non usarli/);
});
test('chat senza profilo: regole sempre inviate, avviso all\'utente e niente consigli personali', () => {
  assert.ok(html.includes("const messages = [{ role: 'user', content: systemPrompt }"));
  assert.ok(html.includes('${chatSenzaDati ? REGOLA_SENZA_DATI : \'\'}') && html.includes("(chatSenzaDati ? AVVISO_SENZA_DATI + '\\n\\n' : '') + risposta + aggiunte"));
  assert.match(html, /REGOLA_SENZA_DATI = '[^\n]*Non proporre alimenti, ricette, integratori, esercizi o carichi/);
});
