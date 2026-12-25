// Difetti 10, 13 e 15 (25/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const c = { console: { info() {}, warn() {} } }; vm.createContext(c);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('INTEGRATORI') + ';this.X={d:togliNessoPosturaDisco,v:verificaCoerenzaDocumentoPiano,f:fontiConsultate,chat:controllaCitazioniChat,R:REGOLA_CITAZIONI_CHAT};', c);
const X = c.X, D = __dirname + '/fixtures/', fx = f => fs.readFileSync(D + f, 'utf8');

test('10: la pancia, il capo e le spalle restano; i nessi con il disco si tolgono ancora', () => {
  ['La protrusione addominale è legata alla lordosi lombare accentuata.', 'Lordosi lombare accentuata, associata a protrusione addominale anteriore.', 'La protrusione del capo è associata alla cifosi dorsale.',
    'La protrusione anteriore dell\'addome è dovuta alla postura.', 'La protrusione delle spalle è legata alla cifosi.', 'La protrusione dell’addome è collegata alla lordosi.'].forEach(t => assert.strictEqual(X.d(t), t));
  assert.strictEqual(X.d('Iperlordosi lombare con anteroversione del bacino, coerente con la protrusione L5-S1.'), 'Iperlordosi lombare con anteroversione del bacino.');
  ['La protrusione L5-S1 è legata alla postura.', 'Le protrusioni discali sono dovute alla lordosi.', 'La protrusione del disco è legata alla lordosi.', 'La protrusione della vertebra è legata alla postura.'].forEach(t => assert.strictEqual(X.d(t).trim(), '', t));
});

test('15: "stretching … dopo" è corretto; gli errori veri si segnalano ancora', () => {
  const y = fx('piano_allenamento_25dic_f16e45.txt'), n = (d, p) => X.v(d, p).problemi.filter(q => /stretching|due momenti/i.test(q)).length;
  [['assessment_25dic_f16e45.txt', 'piano_allenamento_25dic_f16e45.txt'], ['assessment_24dic_f16e.txt', 'piano_allenamento_24dic_f16e.txt'], ['assessment_f16b.txt', 'piano_allenamento_f16b_bis.txt']].forEach(([a, p]) => assert.strictEqual(n(fx(a), fx(p)), 0, a));
  ['Fai lo stretching dei flessori prima di ogni seduta.', 'Esegui stretching prima di ogni seduta, dopo un caffè.', 'Il blocco riscaldamento e mobilità si fa prima di ogni seduta.', 'Fai stretching prima di ogni seduta, non dopo.', 'Stretching prima dell\'allenamento.'].forEach(f => assert.ok(n('## 5\n\n' + f, y) > 0, f));
});

test('13: "fonti ricevute" diventa "fonti consultate", il resto della chat non cambia', () => {
  assert.strictEqual(X.f('Aggiungo quello che arriva dalle fonti ricevute ora.'), 'Aggiungo quello che arriva dalle fonti consultate.');
  assert.strictEqual(X.f('Le fonti che ho ricevuto dicono altro.'), 'Le fonti che ho consultato dicono altro.');
  ['Le fonti ricevute dal medico contano.', 'Hai ricevuto il referto?', 'Ti ho già risposto prima.', 'Lo studio ricevuto dall\'ospedale'].forEach(t => assert.strictEqual(X.f(t), t));
  const t = fx('chat_25dic.txt'), o = X.f(t).split('\n'); let n = 0; t.split('\n').forEach((l, i) => { if (l !== o[i]) { n++; assert.match(l, /ricevut/); } }); assert.strictEqual(n, 4); assert.strictEqual(X.f(fx('chat_24dic.txt')), fx('chat_24dic.txt'));
  assert.strictEqual(X.chat('Le fonti ricevute ora non aiutano.', { knowledge: [], web: [] }, ''), 'Le fonti consultate non aiutano.');
  assert.match(X.R, /le fonti consultate/);
});
