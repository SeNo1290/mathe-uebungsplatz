/* Prüfprogramm für alle Aufgaben-Erzeuger.
   Rechnet jede Aufgabe unabhängig nach: eigener Bruch-Rechner mit BigInt, eigener Ausdrucks-Auswerter,
   eigene Kontrollrechnungen je Thema. Aufruf: node tests/run.js [Anzahl Schlüssel je Thema] [Themenfilter] */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['core/base.js', 'core/check.js', 'topics/k5.js', 'topics/k6.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../app/js', f), 'utf8'), ctx, { filename: f });
const MU = ctx.MU;
const SEEDS = +(process.argv[2] || 65536), FILTER = process.argv[3] || '';

/* ---------- unabhängige rationale Zahlen (BigInt) ---------- */
const big = BigInt;
function bgcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; }
class Q {
  constructor(n, d = 1n) { n = big(n); d = big(d); if (d === 0n) throw new Error('Q: Nenner 0'); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; this.n = n / g; this.d = d / g; }
  add(o) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Q(this.n * o.n, this.d * o.d); }
  div(o) { if (o.n === 0n) throw new Error('Q: Division durch 0'); return new Q(this.n * o.d, this.d * o.n); }
  eq(o) { return this.n === o.n && this.d === o.d; }
  cmp(o) { const x = this.n * o.d - o.n * this.d; return x < 0n ? -1 : x > 0n ? 1 : 0; }
  toString() { return this.d === 1n ? String(this.n) : this.n + '/' + this.d; }
}
const qFrac = fr => new Q(fr.n, fr.d);
const ungroup = s => String(s).replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1'); // Tausenderpunkte entfernen
function qDec(s) { // "3,25" -> Q, unabhängig von MU.fracFromDec
  s = ungroup(s);
  const m = /^(\d+)(?:,(\d+))?$/.exec(s); if (!m) throw new Error('qDec: ' + s);
  return new Q(big(m[1] + (m[2] || '')), 10n ** big((m[2] || '').length));
}
function qStr(s) { // Ziffernfolge mit optionalem · als Produkt
  return s.split('·').reduce((acc, p) => { if (!/^\d+$/.test(p)) throw new Error('qStr: ' + s); return acc.mul(new Q(big(p))); }, new Q(1n));
}

/* ---------- Ausdrucks-Auswerter für Rasterzeilen ---------- */
class NotEval extends Error {}
function slotValue(spec) { if (!spec || !spec.value) throw new NotEval('slot'); return qFrac(spec.value); }
function evalSegment(items, spec) {
  // Einheiten einsammeln, Variablen machen das Segment unauswertbar
  const units = new Set(); let pct = false; const toks = [];
  for (const it of items) {
    if (it.t === 'u') { if (it.v === '%') pct = true; else units.add(it.v.replace(/[²³]/g, '')); continue; }
    if (it.t === 'x') throw new NotEval('Variable');
    toks.push(it);
  }
  if (!toks.length) throw new NotEval('leer');
  let i = 0;
  const peek = () => toks[i], take = () => toks[i++];
  function atom() {
    const t = take(); if (!t) throw new Error('Ausdruck endet zu früh');
    if (t.t === 'o' && t.v === '(') { const v = sum(); const c = take(); if (!c || c.v !== ')') throw new Error('Klammer fehlt'); return v; }
    if (t.t === 'o' && t.v === '−') return new Q(0n).sub(atom());
    if (t.t === 'n') { if (!/^\d+$/.test(t.v)) throw new Error('n: ' + t.v); return new Q(big(t.v)); }
    if (t.t === 'd') return qDec(t.v);
    if (t.t === 'f') {
      const z = typeof t.z === 'object' ? slotValue(spec) : qStr(t.z);
      const n = typeof t.n === 'object' ? slotValue(spec) : qStr(t.n);
      return z.div(n);
    }
    if (t.t === 'm') return new Q(big(t.w)).add(new Q(big(t.z), big(t.n)));
    if (t.t === 'p') return new Q(big(t.b) ** big(t.e));
    if (t.t === 's') return slotValue(spec);
    throw new Error('Unerwartetes Element ' + JSON.stringify(t));
  }
  function prod() { let v = atom(); while (peek() && peek().t === 'o' && (peek().v === '·' || peek().v === ':')) { const op = take().v, w = atom(); v = op === '·' ? v.mul(w) : v.div(w); } return v; }
  function sum() { let v = prod(); while (peek() && peek().t === 'o' && (peek().v === '+' || peek().v === '−')) { const op = take().v, w = prod(); v = op === '+' ? v.add(w) : v.sub(w); } return v; }
  let v = sum();
  if (i !== toks.length) throw new Error('Rest im Ausdruck: ' + JSON.stringify(toks.slice(i)));
  if (pct) v = v.div(new Q(100n));
  return { v, units: [...units].sort().join(',') };
}
/* Wertet mehrere Zeilen als Gleichungskette aus. Liefert {checked, last} oder wirft bei Widerspruch. */
function evalChain(lines, spec, collect) {
  let prev = null, checked = 0, last = null;
  for (const line of lines) {
    const segs = [[]], seps = [];
    for (const it of line) { if (it.t === 'o' && (it.v === '=' || it.v === '≈')) { seps.push(it.v); segs.push([]); } else segs[segs.length - 1].push(it); }
    let vals = segs.map(s => { if (!s.length) return null; try { return evalSegment(s, spec); } catch (e) { if (e instanceof NotEval) return undefined; throw e; } });
    if (vals[0] === null) { if (!prev) throw new Error('Zeile beginnt mit = ohne Vorgänger'); vals[0] = prev; }
    if (collect) vals.forEach(v => { if (v) collect.push(v); });
    // Kette: benachbarte Segmente mit = vergleichen (über unauswertbare hinweg), ≈ trennt
    let anchor = vals[0];
    for (let k = 1; k < vals.length; k++) {
      if (seps[k - 1] === '≈') { anchor = vals[k]; continue; }
      const v = vals[k];
      if (v === undefined) continue;
      if (anchor === undefined || anchor === null) { anchor = v; continue; }
      if (anchor.units && v.units && anchor.units !== v.units) { anchor = v; continue; } // verschiedene Einheiten: nicht vergleichbar
      if (!anchor.v.eq(v.v)) throw new Error('Gleichung falsch: ' + anchor.v + ' ≠ ' + v.v + ' in ' + lineText(line));
      checked++;
      if (!anchor.units && v.units) anchor = v;
    }
    const lastVal = [...vals].reverse().find(v => v);
    prev = lastVal || null; last = lastVal || last;
  }
  return { checked, last };
}
function lineText(line) { return line.map(it => it.t === 'f' ? `[${typeof it.z === 'object' ? '□' : it.z}/${typeof it.n === 'object' ? '□' : it.n}]` : it.t === 'm' ? `${it.w}[${it.z}/${it.n}]` : it.t === 'p' ? `${it.b}^${it.e}` : it.t === 's' ? '□' : it.v).join(' '); }

/* ---------- Spalten-Rechnungen (schriftlich) ---------- */
const cellsOf = s => s.replace(/,/g, '').length; // ein Komma belegt kein Kästchen
function checkCol(col, task) {
  const rows = col.rows;
  // Schriftliche Division: jeder Schritt wird unabhängig nachgerechnet
  const dm = /^(\d+(?:,\d+)?):(\d+)=(\d+(?:,\d+)?)$/.exec(rows[0].s);
  if (dm) {
    const A = qDec(dm[1]), dv = big(dm[2]), R = qDec(dm[3]);
    if (!R.mul(new Q(dv)).eq(A)) throw new Error('Division: Kopfzeile falsch');
    if ((dm[1].split(',')[1] || '').length !== (dm[3].split(',')[1] || '').length) throw new Error('Division: Nachkommastellen von Dividend und Ergebnis passen nicht');
    const D = dm[1].replace(',', ''), off = rows[0].end - cellsOf(rows[0].s) + 1;
    if (off < 1) throw new Error('Division: kein Platz für das Minuszeichen');
    let i = 1, pos = rows[1].end - off, cur = big(D.slice(0, pos + 1)), digits = '';
    if (cur < dv && pos < D.length - 1) throw new Error('Division: Start zu kurz');
    if (pos > 0 && big(D.slice(0, pos)) >= dv) throw new Error('Division: Start zu lang');
    for (;;) {
      const pr = rows[i]; if (!pr || pr.s[0] !== '−' || pr.end !== off + pos) throw new Error('Division: Abzug fehlt oder steht falsch');
      const prod = big(pr.s.slice(1)); if (prod % dv !== 0n || prod / dv > 9n) throw new Error('Division: Abzug ist kein Vielfaches');
      const rem = cur - prod; if (rem < 0n || rem >= dv) throw new Error('Division: Rest falsch');
      digits += String(prod / dv);
      const rr = rows[i + 1]; if (!rr || !Array.isArray(rr.line) || rr.line[0] > pr.end - cellsOf(pr.s) + 1 || rr.line[1] !== pr.end) throw new Error('Division: Strich fehlt');
      if (pos === D.length - 1) { if (rr.s !== String(rem) || rem !== 0n || rr.end !== pr.end || i + 2 !== rows.length) throw new Error('Division: Ende falsch'); break; }
      pos++;
      if (rr.s !== String(rem) + D[pos] || rr.end !== off + pos) throw new Error('Division: Herunterholen falsch');
      cur = rem * 10n + big(D[pos]); i += 2;
    }
    if (big(digits) !== R.n * (10n ** big((dm[3].split(',')[1] || '').length)) / R.d) throw new Error('Division: Ziffern ergeben nicht das Ergebnis');
    return R;
  }
  if (/^\d+·\d+$/.test(rows[0].s)) {
    const [a, b] = rows[0].s.split('·'); const A = big(a);
    let sum = 0n; const bd = b.split('');
    const sc = 10n ** big(col.scale || 0);
    if (bd.length === 1) { const res = rows[1]; if (rows.length !== 2 || big(res.s) !== A * big(b) || !res.line || res.end !== rows[0].s.length - 1) throw new Error('Multiplikation einstellig falsch'); return new Q(A * big(b), sc); }
    if (rows.length !== bd.length + 2) throw new Error('Multiplikation: Zeilenzahl');
    bd.forEach((dg, i) => {
      const row = rows[1 + i]; if (big(row.s) !== A * big(dg)) throw new Error('Teilprodukt falsch');
      if (row.end !== a.length + 1 + i) throw new Error('Teilprodukt steht an falscher Stelle');
      sum += big(row.s) * 10n ** big(bd.length - 1 - i);
    });
    const res = rows[rows.length - 1]; if (big(res.s) !== sum || sum !== A * big(b)) throw new Error('Multiplikation: Ergebnis falsch');
    if (!res.line || res.end !== rows[0].s.length - 1) throw new Error('Ergebniszeile');
    return new Q(sum, sc);
  }
  if (rows.length === 3 && /^[+−]\d+(?:,\d+)?$/.test(rows[1].s)) {
    const pl = rows.map(r => (r.s.split(',')[1] || '').length);
    if (pl[0] !== pl[1] || pl[1] !== pl[2]) throw new Error('Komma nicht unter Komma');
    const a = qDec(rows[0].s), b = qDec(rows[1].s.slice(1)), r = qDec(rows[2].s);
    const want = rows[1].s[0] === '+' ? a.add(b) : a.sub(b); if (!want.eq(r)) throw new Error('Spaltenrechnung falsch'); if (!rows[2].line) throw new Error('Strich fehlt');
    if (col.width < Math.max(cellsOf(rows[0].s), cellsOf(rows[1].s), cellsOf(rows[2].s))) throw new Error('Spaltenbreite');
    return r;
  }
  throw new Error('Unbekannte Spaltenrechnung');
}

/* ---------- unabhängige Kontrollrechnungen je Thema ---------- */
const nums = s => (ungroup(MU.plain(s)).replace(/ /g, '').match(/[−-]?\d+(?:,\d+)?/g) || []).map(x => x.replace('−', '-'));
const qn = x => { x = String(x); const neg = x[0] === '-'; const v = qDec(neg ? x.slice(1) : x); return neg ? new Q(0n).sub(v) : v; };
const parseQ = s => { const [n, d] = String(s).split('/'); return new Q(big(n), big(d || 1)); };
function romanToInt(s) {
  const V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; let t = 0;
  for (let i = 0; i < s.length; i++) { const a = V[s[i]], b = V[s[i + 1]] || 0; if (!a) throw new Error('römisch: ' + s); t += a < b ? -a : a; }
  return t;
}
function intToRoman(v) { // unabhängig: nach Stellen
  const th = ['', 'M', 'MM', 'MMM'], h = ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'], te = ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'], o = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  return th[Math.floor(v / 1000)] + h[Math.floor(v / 100) % 10] + te[Math.floor(v / 10) % 10] + o[v % 10];
}
const isPrime = n => { if (n < 2) return false; for (let k = 2; k < n; k++) if (n % k === 0) return false; return true; };
const UNIT = { mm: 1n, cm: 10n, dm: 100n, m: 1000n, km: 1000000n, g: 1n, kg: 1000n, t: 1000000n, s: 1n, min: 60n, h: 3600n, d: 86400n,
  'mm²': 1n, 'cm²': 100n, 'dm²': 10000n, 'm²': 1000000n, a: 100000000n, ha: 10000000000n, ml: 1n, 'cm³': 1n, l: 1000n, 'dm³': 1000n, 'm³': 1000000n };
const DIM = { mm: 'L', cm: 'L', dm: 'L', m: 'L', km: 'L', g: 'M', kg: 'M', t: 'M', s: 'T', min: 'T', h: 'T', d: 'T', 'mm²': 'A', 'cm²': 'A', 'dm²': 'A', 'm²': 'A', a: 'A', ha: 'A', ml: 'V', 'cm³': 'V', l: 'V', 'dm³': 'V', 'm³': 'V' };
function conv(v, from, to) { if (DIM[from] !== DIM[to]) throw new Error('Einheiten passen nicht: ' + from + ' ' + to); return v.mul(new Q(UNIT[from])).div(new Q(UNIT[to])); }
function choiceCheck(task, predicateIndex) { if (task.answer.correct !== predicateIndex) throw new Error('Falsche Antwort als richtig markiert'); }

const ORACLE = {
  'K5-NZ-01': t => { const { n, p } = t.params; const U = 10n ** big(p), N = big(n); const q = N / U, rem = N % U; return new Q(rem * 2n >= U ? (q + 1n) * U : q * U); },
  'K5-NZ-02': t => { const s = String(t.params.n), d = String(t.params.d); if (d === '0' || s.indexOf(d) !== s.lastIndexOf(d) || s.indexOf(d) < 0) throw new Error('Ziffer nicht eindeutig'); return new Q(big(d) * 10n ** big(s.length - 1 - s.indexOf(d))); },
  'K5-NZ-03': t => { const v = romanToInt(t.params.roman); if (intToRoman(v) !== t.params.roman) throw new Error('keine korrekte römische Schreibweise'); return new Q(big(v)); },
  'K5-RN-05': t => new Q(big(t.params.b) ** big(t.params.e)),
  'K5-TB-01': t => { const { d, opts } = t.params; const good = opts.map((x, i) => x % d === 0 ? i : -1).filter(i => i >= 0); if (good.length !== 1) throw new Error('nicht genau eine richtige Antwort'); choiceCheck(t, good[0]); if (ungroup(t.answer.options[good[0]]) !== String(opts[good[0]])) throw new Error('Option passt nicht'); },
  'K5-TB-02': t => { const { a, b } = t.params; let g = 1; for (let k = 1; k <= Math.min(a, b); k++) if (a % k === 0 && b % k === 0) g = k; const ns = nums(t.text).map(Number); if (ns[0] !== a || ns[1] !== b) throw new Error('Text passt nicht'); return new Q(big(g)); },
  'K5-TB-03': t => { const { a, b } = t.params; let k = Math.max(a, b); while (k % a || k % b) k++; return new Q(big(k)); },
  'K5-TB-04': t => { const ns = nums(t.text).map(Number); const { x, y, z } = t.params; if (ns[0] !== x || ns[1] !== y || (z > 1 ? ns[2] !== z : ns.length !== 2)) throw new Error('Text passt nicht: ' + t.text); return new Q(big(x * y * z)); },
  'K5-TB-05': t => {
    const ns = nums(t.text).map(Number);
    if (/Kinder/.test(t.text)) { const n = ns[0]; const perm = k => k <= 1 ? 1 : k * perm(k - 1); let c = 0; (function rec(used, depth) { if (depth === n) { c++; return; } for (let i = 0; i < n; i++) if (!used[i]) { used[i] = 1; rec(used, depth + 1); used[i] = 0; } })([], 0); if (c !== perm(n)) throw new Error('perm'); return new Q(big(c)); }
    const ds = ns; let c = 0; for (const a of ds) for (const b of ds) for (const e of ds) if (a !== b && b !== e && a !== e) c++; return new Q(big(c));
  },
  'K5-TB-06': t => { const opts = t.params.opts; const good = opts.map((x, i) => isPrime(x) ? i : -1).filter(i => i >= 0); if (good.length !== 1) throw new Error('nicht genau eine Primzahl'); choiceCheck(t, good[0]); },
  'K5-GZ-03': t => { const ns = nums(t.text).map(Number); if (/wärmer/.test(t.text)) return new Q(big(ns[1] - ns[0])); return new Q(big(ns[0] - ns[1])); },
  'K5-GZ-04': t => { const { opts, smallest } = t.params; const v = smallest ? Math.min(...opts) : Math.max(...opts); choiceCheck(t, opts.indexOf(v)); if (new Set(opts).size !== 4) throw new Error('doppelte Optionen'); },
  'K5-GG-01': t => { const { a, opts } = t.params; const names = ['spitzer Winkel', 'rechter Winkel', 'stumpfer Winkel', 'gestreckter Winkel', 'überstumpfer Winkel', 'Vollwinkel']; const k = a > 0 && a < 90 ? 0 : a === 90 ? 1 : a > 90 && a < 180 ? 2 : a === 180 ? 3 : a > 180 && a < 360 ? 4 : a === 360 ? 5 : -1; if (k < 0) throw new Error('Winkel ungültig'); choiceCheck(t, opts.indexOf(k)); if (t.answer.options[t.answer.correct] !== names[k]) throw new Error('Name'); },
  'K5-GG-02': t => { const { total, a } = t.params; const word = { 90: 'rechten', 180: 'gestreckten', 360: 'Vollwinkel' }[total]; if (!t.text.includes(word) || !t.text.includes('(' + total + '°)')) throw new Error('Text'); if (a <= 0 || a >= total) throw new Error('a'); return new Q(big(total - a)); },
  'K5-GG-03': t => { const n = Number(nums(t.text)[0]); return new Q(big(/Minuten/.test(t.text) ? n * 6 : n * 30)); },
  'K5-GF-01': t => conv(new Q(big(t.params.v)), t.params.from, t.params.to),
  'K5-GF-02': t => conv(new Q(big(t.params.v)), t.params.from, t.params.to),
  'K5-GF-03': t => conv(new Q(big(t.params.v)), t.params.from, t.params.to),
  'K5-GF-04': t => { const { a, b, area } = t.params; const ns = nums(t.text).map(Number); if (ns[0] !== a || ns[1] !== b) throw new Error('Text'); return new Q(big(area ? a * b : a + a + b + b)); },
  'K5-GF-05': t => { const { a, b, c } = t.params; return new Q(big(a)).mul(new Q(big(b))).mul(new Q(big(c))); },
  'K5-GF-06': t => { const ns = nums(t.text); const price = qn(ns[0]), k = qn(ns[1]); if (!price.eq(new Q(big(t.params.cents), 100n))) throw new Error('Preis'); return price.mul(k); },
  'K6-BR-08': t => { const vals = t.params.vals.map(parseQ); let b = 0; vals.forEach((v, i) => { if (t.params.big ? v.cmp(vals[b]) > 0 : v.cmp(vals[b]) < 0) b = i; }); if (vals.filter(v => v.eq(vals[b])).length !== 1) throw new Error('doppelt'); choiceCheck(t, b); },
  'K6-DZ-03': t => { const v = qDec(t.params.v), P = 10n ** big(t.params.to); const x = v.mul(new Q(P)); const fl = x.n / x.d, rest = x.sub(new Q(fl)); return new Q(rest.cmp(new Q(1n, 2n)) >= 0 ? fl + 1n : fl, P); },
  'K6-DZ-04': t => { const vals = t.params.opts.map(parseQ); let b = 0; vals.forEach((v, i) => { if (t.params.big ? v.cmp(vals[b]) > 0 : v.cmp(vals[b]) < 0) b = i; }); if (vals.filter(v => v.eq(vals[b])).length !== 1) throw new Error('doppelt'); choiceCheck(t, b); t.answer.options.forEach((o, i) => { if (!qDec(o).eq(vals[i])) throw new Error('Option falsch geschrieben ' + o); }); },
  'K6-PD-03': t => { const { p, W } = t.params; return new Q(big(W * 100), big(p)); },
  'K6-PD-05': t => { const v = t.params.vals; return new Q(big(v.reduce((a, b) => a + b, 0)), big(v.length)); },
  'K6-PD-06': t => { const v = t.params.vals.slice(); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (v[j] < v[i]) [v[i], v[j]] = [v[j], v[i]]; return new Q(big(t.params.median ? v[(v.length - 1) / 2] : v[v.length - 1] - v[0])); },
  'K6-FI-01': t => parseQ(t.params.g).mul(parseQ(t.params.h)),
  'K6-FI-02': t => new Q(big(t.params.g * t.params.h), 2n),
  'K6-FI-03': t => conv(parseQ(t.params.v), t.params.from, t.params.to),
  'K6-FI-04': t => new Q(big(t.params.A), big(t.params.a)),
  'K6-VO-01': t => { const a = big(t.params.a); return new Q(t.params.vol ? a * a * a : 6n * a * a); },
  'K6-VO-02': t => { const a = big(t.params.a), b = big(t.params.b), c = big(t.params.c); return new Q(2n * a * b + 2n * a * c + 2n * b * c); },
  'K6-VO-03': t => conv(parseQ(t.params.v), t.params.from, t.params.to),
  'K6-VO-04': t => new Q(big(t.params.V), big(t.params.a * t.params.b))
};

/* ---------- Eingaben simulieren ---------- */
function rightAlign(digits, n) { const a = Array(n).fill(''); if (digits.length > n) throw new Error('passt nicht in ' + n + ' Kästchen: ' + digits); for (let i = 0; i < digits.length; i++) a[n - digits.length + i] = digits[i]; return a; }
function leftAlign(digits, n) { const a = Array(n).fill(''); if (digits.length > n) throw new Error('passt nicht in ' + n + ' Kästchen: ' + digits); for (let i = 0; i < digits.length; i++) a[i] = digits[i]; return a; }
function rawFor(spec, q) { // q: Q-Wert -> Eingabe wie von einem Schüler
  const neg = q.n < 0n, a = neg ? new Q(-q.n, q.d) : q, sign = neg ? '-' : '';
  if (spec.kind === 'int') { if (a.d !== 1n) throw new Error('int-Antwort nicht ganzzahlig'); return { sign, a: rightAlign(String(a.n), spec.cells) }; }
  if (spec.kind === 'dec') {
    let k = 0, x = a; while (x.mul(new Q(10n ** big(k))).d !== 1n) { k++; if (k > 12) throw new Error('kein Dezimalbruch'); }
    const s = String(a.mul(new Q(10n ** big(k))).n).padStart(k + 1, '0'); const ip = s.slice(0, s.length - k), dp = s.slice(s.length - k);
    return { sign, a: rightAlign(ip, spec.intCells), b: leftAlign(dp, spec.decCells) };
  }
  if (spec.kind === 'frac') {
    if (a.d === 1n) return { sign, a: rightAlign(String(a.n), 2), b: Array(spec.cells).fill(''), c: Array(spec.cells).fill('') };
    return { sign, a: ['', ''], b: rightAlign(String(a.n), spec.cells), c: rightAlign(String(a.d), spec.cells) };
  }
}

/* ---------- Hauptschleife ---------- */
let fails = 0, total = 0, evalChecks = 0, maxWidth = 0, widest = '';
const textBad = /undefined|NaN|null|\[object|  /;
function fail(id, msg) { fails++; if (fails <= 40) console.log('FEHLER', id, msg); }
function lineCells(line) { let c = 0; for (const it of line) { if (it.t === 'f') { const z = typeof it.z === 'object' ? 3 : it.z.length, n = typeof it.n === 'object' ? 3 : it.n.length; c += Math.max(z, n); } else if (it.t === 'm') c += it.w.length + Math.max(it.z.length, it.n.length); else if (it.t === 'p') c += it.b.length + it.e.length; else if (it.t === 's') c += 4; else if (it.t === 'o') c += 1; else c += String(it.v || ' ').replace(/[²³]/g, '').length; } return c; }

const topics = MU.topics.filter(t => t.key.includes(FILTER));
const t0 = Date.now();
for (const topic of topics) {
  let tFails = 0; const seenText = new Set();
  for (let seed = 0; seed < SEEDS; seed++) {
    total++;
    let task;
    const id = topic.key + '#' + seed;
    try {
      task = MU.makeTask(topic, seed);
      const again = MU.makeTask(topic, seed);
      if (JSON.stringify(again, (k, v) => k === 'topic' ? undefined : v) !== JSON.stringify(task, (k, v) => k === 'topic' ? undefined : v)) throw new Error('nicht wiederholbar');
      const pid = MU.parseId(task.id); if (!pid || pid.topic !== topic || pid.seed !== seed) throw new Error('ID nicht lesbar: ' + task.id);
      const spec = task.answer;
      // Texte
      const texts = [task.text, ...task.hints, ...task.solution.map(s => s.text)].concat(spec.kind === 'choice' ? spec.options : []);
      if (task.hints.length !== 2 || task.hints.some(h => !h || h.length < 10)) throw new Error('Tipps fehlen');
      for (const s of texts) if (textBad.test(String(s))) throw new Error('Text fehlerhaft: ' + s);
      if (!/[.?!:]$/.test(task.text.trim())) throw new Error('Satzende fehlt: ' + task.text);
      seenText.add(task.text);
      // Antwort
      let expected = null;
      if (spec.kind === 'choice') {
        if (new Set(spec.options).size !== spec.options.length || spec.options.length < 3) throw new Error('Optionen doppelt');
        if (!(spec.correct >= 0 && spec.correct < spec.options.length)) throw new Error('correct ungültig');
        if (!ORACLE[topic.key]) throw new Error('Kontrollrechnung fehlt (Auswahlaufgabe)');
        ORACLE[topic.key](task);
        let r = MU.checkAnswer(spec, { choice: spec.correct }); if (r.status !== 'richtig') throw new Error('Auswertung: richtige Wahl nicht erkannt');
        r = MU.checkAnswer(spec, { choice: (spec.correct + 1) % spec.options.length }); if (r.status !== 'falsch') throw new Error('Auswertung: falsche Wahl nicht erkannt');
      } else {
        expected = qFrac(spec.value);
        if (expected.n < 0n && !spec.neg) throw new Error('negative Lösung ohne Vorzeichen-Kästchen');
        let confirmed = 0;
        // 1. Aufgabenzeile mit eingesetzter Lösung
        const hasSlot = task.lines.some(l => l.some(it => it.t === 's' || (it.t === 'f' && (typeof it.z === 'object' || typeof it.n === 'object'))));
        if (!hasSlot) throw new Error('Antwortfeld fehlt');
        const ev = evalChain(task.lines, spec); confirmed += ev.checked;
        // 2. Kontrollrechnung
        if (ORACLE[topic.key]) { const o = ORACLE[topic.key](task); if (o) { if (!o.eq(expected)) throw new Error('Kontrollrechnung ' + o + ' ≠ Lösung ' + expected); confirmed++; } }
        if (!confirmed) throw new Error('Lösung von nichts unabhängig bestätigt');
        // 3. Eingabe simulieren
        const raw = rawFor(spec, expected);
        let r = MU.checkAnswer(spec, raw); if (r.status !== 'richtig') throw new Error('Auswertung erkennt richtige Eingabe nicht: ' + JSON.stringify(raw) + ' ' + r.status + ' ' + (r.msg || ''));
        if (spec.kind === 'frac' && expected.d !== 1n && expected.n > expected.d && spec.mode !== 'improper') { // gemischte Schreibweise
          const w = expected.n / expected.d, rest = new Q(expected.n % expected.d, expected.d);
          const raw2 = { sign: '', a: rightAlign(String(w), 2), b: rightAlign(String(rest.n), spec.cells), c: rightAlign(String(rest.d), spec.cells) };
          r = MU.checkAnswer(spec, raw2); if (r.status !== 'richtig') throw new Error('gemischte Zahl nicht erkannt');
        }
        if (spec.kind === 'frac' && expected.d !== 1n && String(expected.n * 2n).length <= spec.cells && String(expected.d * 2n).length <= spec.cells) {
          r = MU.checkAnswer(spec, { sign: '', a: ['', ''], b: rightAlign(String(expected.n * 2n), spec.cells), c: rightAlign(String(expected.d * 2n), spec.cells) });
          if (r.status !== 'nicht-gekuerzt') throw new Error('ungekürzter Bruch nicht erkannt');
        }
        const wrong = expected.add(new Q(1n, expected.d === 1n ? 1n : expected.d));
        try { r = MU.checkAnswer(spec, rawFor(spec, wrong)); if (r.status === 'richtig') throw new Error('falsche Eingabe als richtig gewertet'); } catch (e) { if (!/passt nicht/.test(e.message)) throw e; }
      }
      // 4. Lösungsweg
      let solLast = null, colShows = false; const solVals = [];
      for (const st of task.solution) {
        if (st.col) { const cv = checkCol(st.col, task); if (expected && !cv.eq(expected)) throw new Error('Spaltenrechnung ≠ Lösung'); if (expected) colShows = true; }
        if (st.lines && st.lines.length) { const e2 = evalChain(st.lines, null, solVals); evalChecks += e2.checked; if (e2.last) solLast = e2.last; }
        for (const l of (st.lines || [])) { const w = lineCells(l); if (w > maxWidth) { maxWidth = w; widest = task.id; } }
      }
      // Der Lösungsweg muss die Lösung enthalten (als Wert eines Rechenschritts oder als Ziffernfolge im Text)
      if (expected) {
        const inLines = solVals.some(v => v.v.eq(expected) || (v.units === '' && /%/.test(JSON.stringify(task.solution)) && v.v.eq(expected.div(new Q(100n)))));
        const plainAns = ungroup(MU.answerText(spec).split(' oder ')[0]).replace(/\u2009/g, '');
        const inText = task.solution.some(st => ungroup(MU.plain(st.text)).replace(/\u2009/g, '').includes(plainAns));
        const inFrac = spec.kind === 'int' && task.solution.some(st => (st.lines || []).some(l => l.some(it => it.t === 'f' && it.z === plainAns)));
        if (!inLines && !inText && !inFrac && !colShows) throw new Error('Lösungsweg zeigt die Lösung nicht (' + plainAns + ')');
      }
      for (const l of task.lines) { const w = lineCells(l); if (w > maxWidth) { maxWidth = w; widest = task.id; } }
    } catch (e) { tFails++; fail(task ? task.id : id, e.message); }
  }
  console.log((tFails ? '✗ ' : '✓ ') + topic.key.padEnd(10) + ' ' + topic.name.padEnd(48) + ' ' + SEEDS + ' Aufgaben, ' + tFails + ' Fehler, ' + seenText.size + ' verschiedene Texte');
}
console.log(`\n${total} Aufgaben geprüft in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${fails} Fehler. ${evalChecks} Gleichungen in Lösungswegen nachgerechnet. Breiteste Zeile: ${maxWidth} Kästchen (${widest}).`);
process.exit(fails ? 1 : 0);
