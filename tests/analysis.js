// Prüft die Kompetenzübersicht: Fehlermuster über echte Eingaben (MU.checkAnswer) und die Ampel-Regeln.
// Aufruf: node tests/analysis.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['core/base.js', 'core/check.js', 'core/analysis.js', 'topics/k5.js', 'topics/k6.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../app/js', f), 'utf8'), ctx, { filename: f });
const MU = ctx.MU;
let fails = 0, checks = 0;
function eq(a, b, what) { checks++; if (JSON.stringify(a) !== JSON.stringify(b)) { fails++; if (fails < 30) console.log('FEHLER', what, '→', JSON.stringify(a), 'erwartet', JSON.stringify(b)); } }

// Eingabe wie in der App: Ziffern rechtsbündig in Kästchen
const cells = (s, n) => { const a = Array(Math.max(n, s.length)).fill(''); for (let i = 0; i < s.length; i++) a[a.length - s.length + i] = s[i]; return a; };
function rawFor(spec, text) { // text: "-12", "3,5", "-7/4"
  const neg = text[0] === '-'; if (neg) text = text.slice(1);
  if (spec.kind === 'int') return { sign: neg ? '-' : '', a: cells(text, spec.cells) };
  if (spec.kind === 'dec') { const [i, d = ''] = text.split(','); const b = Array(Math.max(spec.decCells, d.length)).fill(''); for (let k = 0; k < d.length; k++) b[k] = d[k]; return { sign: neg ? '-' : '', a: cells(i, spec.intCells), b }; }
  if (!text.includes('/')) return { sign: neg ? '-' : '', a: cells(text, 3), b: cells('', spec.cells), c: cells('', spec.cells) };
  const [z, n] = text.split('/'); return { sign: neg ? '-' : '', a: cells('', 2), b: cells(z, spec.cells), c: cells(n, spec.cells) };
}
function pat(spec, text) { const res = MU.checkAnswer(spec, rawFor(spec, text)); return MU.errorPattern(spec, res); }

// 1) Handfälle
const I = v => ({ kind: 'int', value: MU.F(v), cells: 8, neg: true });
const D = v => ({ kind: 'dec', value: MU.fracFromDec(v), intCells: 6, decCells: 4, neg: true });
const Q = (z, n) => ({ kind: 'frac', value: MU.F(z, n), cells: 4, neg: true, mode: 'improper' });
eq(pat(I(12), '-12'), 'vorzeichen', 'Vorzeichen int');
eq(pat(I(4500), '450'), 'stellenwert', 'Stellenwert int');
eq(pat(I(45), '45000'), 'stellenwert', 'Stellenwert ×1000');
eq(pat(I(45), '450000'), '', 'Stellenwert ×10000 zählt nicht');
eq(pat(D('4,5'), '45'), 'stellenwert', 'Komma');
eq(pat(D('0,25'), '0,025'), 'stellenwert', 'Komma klein');
eq(pat(I(34107), '34108'), 'ziffer', 'eine Ziffer');
eq(pat(I(34107), '34118'), '', 'zwei Ziffern');
eq(pat(I(34107), '3417'), '', 'Ziffer fehlt');
eq(pat(D('3,25'), '3,35'), 'ziffer', 'eine Ziffer dezimal');
eq(pat(D('3,25'), '32,5'), 'stellenwert', 'Komma verrutscht hat Vorrang');
eq(pat(I(-12), '-13'), 'ziffer', 'eine Ziffer negativ');
eq(pat(I(-12), '13'), '', 'Ziffer und Vorzeichen');
eq(pat(Q(3, 4), '4/3'), 'vertauscht', 'Kehrwert');
eq(pat(Q(3, 4), '-3/4'), 'vorzeichen', 'Vorzeichen Bruch');
eq(pat(Q(3, 4), '6/8'), 'kuerzen', 'nicht gekürzt');
eq(pat(Q(3, 4), '3/5'), '', 'anderer Bruch');
eq(pat(I(12), '12'), '', 'richtig');
eq(MU.errorPattern(I(0), { status: 'falsch', value: MU.F(0) }), '', 'Lösung 0');
eq(MU.errorPattern(I(5), null), '', 'übersprungen');

// 2) Über alle Themen: verfälschte Eingaben müssen das passende Muster ergeben
for (const t of MU.topics) for (let s = 0; s < 300; s++) {
  const task = MU.makeTask(t, s), spec = task.answer;
  if (spec.kind === 'choice') { eq(MU.errorPattern(spec, MU.checkAnswer(spec, { choice: (spec.correct + 1) % spec.options.length })), '', 'Auswahl ' + task.id); continue; }
  const r = spec.value; if (r.n === 0) continue;
  const fmt = v => spec.kind === 'frac' ? (v.n < 0 ? '-' : '') + Math.abs(v.n) + (v.d === 1 ? '' : '/' + v.d) : MU.fmtDec(v).replace('−', '-').replace(/\./g, '');
  if (spec.kind !== 'frac' || r.d !== 1 || true) eq(pat(Object.assign({}, spec, { neg: true }), fmt(r.neg())), 'vorzeichen', 'Vorzeichen ' + task.id);
  if (spec.kind !== 'frac') {
    eq(pat(spec, fmt(r.mul(10))), 'stellenwert', '×10 ' + task.id);
    const dig = fmt(r).replace('-', ''); const pos = dig.search(/\d(?!.*\d)/); const ch = dig[pos] === '9' ? '8' : String(+dig[pos] + 1);
    const g = (r.n < 0 ? '-' : '') + dig.slice(0, pos) + ch + dig.slice(pos + 1);
    const exp = MU.F(MU.fracFromDec(g)).eq(r.mul(10)) || MU.fracFromDec(g).mul(10).eq(r) ? 'stellenwert' : 'ziffer';
    eq(pat(spec, g), exp, 'letzte Ziffer ' + task.id + ' ' + g);
  } else if (!r.eq(1) && !r.eq(-1)) {
    const inv = MU.F(r.d, r.n); eq(pat(spec, fmt(inv)), inv.eq(r.neg()) ? 'vorzeichen' : 'vertauscht', 'Kehrwert ' + task.id);
  }
}

// 3) Ampel und Listen
const e = (topic, status, tips, extra) => Object.assign({ id: topic + '-' + Math.random().toString(16).slice(2, 6), topic, topicKey: topic, chapter: 'K', grade: 5, status, tips, rating: '', kind: 'int', pattern: '' }, extra || {});
let a = MU.analyze([e('A', 'richtig', 0), e('A', 'richtig', 0), e('A', 'richtig', 0), e('A', 'richtig', 1)]);
eq([a.topics[0].level, a.topics[0].points], ['sicher', 3.75], 'A sicher 93,75 %');
a = MU.analyze([e('A', 'richtig', 0), e('A', 'richtig', 0), e('A', 'richtig', 2), e('A', 'falsch', 0)]); // 2,5/4 = 62,5 %
eq(a.topics[0].level, 'teilweise', 'A teilweise'); eq(a.practice.map(p => p.kind), ['teilweise'], 'Liste teilweise');
a = MU.analyze([e('A', 'richtig', 0), e('A', 'richtig', 0), e('A', 'richtig', 0), e('A', 'richtig', 0), e('A', 'falsch', 0)]); // 80 %
eq(a.topics[0].level, 'sicher', 'Grenze 80 % ist sicher');
a = MU.analyze([e('A', 'richtig', 0), e('A', 'falsch', 0), e('A', 'falsch', 0), e('A', 'nicht-gekuerzt', 0)]); // 1,5/4
eq(a.topics[0].level, 'unsicher', 'A unsicher');
a = MU.analyze([e('A', 'richtig', 0, { kind: 'choice' }), e('A', 'richtig', 0, { kind: 'choice' }), e('A', 'richtig', 0, { kind: 'choice' }), e('A', 'richtig', 0, { kind: 'choice' })]);
eq(a.topics[0].level, 'teilweise', 'Auswahl höchstens 0,75');
a = MU.analyze([e('B', 'falsch', 0), e('B', 'uebersprungen', 0), e('B', 'richtig', 0)]);
eq([a.topics[0].level, a.practice.map(p => p.kind)], ['wenig', ['auffaellig']], 'wenige, aber auffällig');
a = MU.analyze([e('B', 'falsch', 0), e('B', 'richtig', 0), e('B', 'richtig', 0)]);
eq(a.practice.length, 0, 'eine falsche bei drei: nicht auffällig');
a = MU.analyze([e('A', 'falsch', 0, { pattern: 'ziffer' }), e('B', 'falsch', 0, { pattern: 'ziffer' }), e('C', 'falsch', 0, { pattern: 'vorzeichen' })]);
eq(a.patterns.map(p => [p.key, p.count]), [['ziffer', 2]], 'Muster ab 2');
a = MU.analyze([1, 2, 3].map(() => e('A', 'falsch', 0, { rating: 'leicht' })).concat([1, 2].map(() => e('A', 'richtig', 0, { rating: 'schwer' }))));
eq(a.self.map(s => s.key), ['zu-gut'], 'Selbsteinschätzung');

// 4) Lernstand fürs Kind: fehlerfreie Themen mit wenigen Aufgaben werden gelobt, nicht als „zu wenige“ gelistet
a = MU.analyze([e('A', 'richtig', 0), e('A', 'richtig', 1), e('B', 'richtig', 0), e('B', 'falsch', 0), e('C', 'uebersprungen', 0), e('C', 'falsch', 0)]);
let kv = MU.kidView(a);
eq(kv.good.map(g => [g.name, g.text]), [['A', '2 von 2 richtig']], 'Das lief schon gut');
eq(kv.few, ['B'], 'zu wenige ohne gelobte und ohne auffällige');
eq(kv.next.map(n => n.name), ['C'], 'auffällig bleibt in der Übeliste');
eq(MU.fewText(kv.few), 'Noch zu wenige Aufgaben für eine Einschätzung: B. Ab 4 Aufgaben pro Thema gibt es eine.', 'Text zu wenige');

console.log(`${checks} Prüfungen, ${fails} Fehler.`);
process.exit(fails ? 1 : 0);
