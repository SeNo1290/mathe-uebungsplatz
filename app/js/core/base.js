/* Mathe-Übungsplatz: Grundbausteine (Zufall, Brüche, Formatierung).
   Alle Rechnungen laufen mit exakten Brüchen aus ganzen Zahlen, nie mit Kommazahlen des Computers. */
(function (root) {
  'use strict';
  var MU = root.MU = root.MU || {};

  /* ---------- Zufall mit festem Startwert, damit jede Aufgabe über ihre ID wiederherstellbar ist ---------- */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function Rng(seed) {
    var a = seed >>> 0;
    this.next = function () { // mulberry32
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  Rng.prototype.int = function (lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); };
  Rng.prototype.pick = function (arr) { return arr[Math.floor(this.next() * arr.length)]; };
  Rng.prototype.bool = function () { return this.next() < 0.5; };
  Rng.prototype.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(this.next() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  MU.Rng = Rng;
  MU.hashStr = hashStr;

  /* ---------- Exakte Brüche ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return Math.abs(a / gcd(a, b) * b); }
  function checkSafe(x) { if (!Number.isSafeInteger(x)) throw new Error('Zahl zu groß: ' + x); return x; }
  function Frac(n, d) {
    if (d === undefined) d = 1;
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error('Frac braucht ganze Zahlen: ' + n + '/' + d);
    if (d === 0) throw new Error('Nenner 0');
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d) || 1;
    this.n = checkSafe(n / g); this.d = checkSafe(d / g);
  }
  Frac.prototype.add = function (o) { o = F(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); };
  Frac.prototype.sub = function (o) { o = F(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); };
  Frac.prototype.mul = function (o) { o = F(o); return new Frac(this.n * o.n, this.d * o.d); };
  Frac.prototype.div = function (o) { o = F(o); if (o.n === 0) throw new Error('Division durch 0'); return new Frac(this.n * o.d, this.d * o.n); };
  Frac.prototype.neg = function () { return new Frac(-this.n, this.d); };
  Frac.prototype.cmp = function (o) { o = F(o); var x = this.n * o.d - o.n * this.d; return x < 0 ? -1 : x > 0 ? 1 : 0; };
  Frac.prototype.eq = function (o) { return this.cmp(o) === 0; };
  Frac.prototype.isInt = function () { return this.d === 1; };
  Frac.prototype.toString = function () { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; };
  function F(x, d) { if (x instanceof Frac) return x; return new Frac(x, d); }
  MU.Frac = Frac; MU.F = F; MU.gcd = gcd; MU.lcm = lcm;

  /* Dezimalstring "3,25" oder "-0,5" -> Frac */
  MU.fracFromDec = function (s) {
    s = String(s).replace('−', '-').trim();
    var m = /^(-?)(\d+)(?:,(\d+))?$/.exec(s);
    if (!m) throw new Error('Keine Dezimalzahl: ' + s);
    var dec = m[3] || '';
    var v = new Frac(parseInt(m[2] + dec, 10), Math.pow(10, dec.length));
    return m[1] ? v.neg() : v;
  };
  /* Anzahl der Nachkommastellen eines abbrechenden Bruchs, sonst -1 */
  MU.decPlaces = function (fr) {
    fr = F(fr);
    for (var k = 0; k <= 12; k++) { if ((fr.n * Math.pow(10, k)) % fr.d === 0) return k; }
    return -1;
  };
  /* Frac -> "3,25" (exakt; places = Mindestanzahl Nachkommastellen) */
  MU.fmtDec = function (fr, places) {
    fr = F(fr);
    var k = MU.decPlaces(fr);
    if (k < 0) throw new Error('Kein abbrechender Dezimalbruch: ' + fr);
    if (places !== undefined && places > k) k = places;
    var neg = fr.n < 0;
    var scaled = Math.abs(fr.n) * Math.pow(10, k) / fr.d;
    var s = String(scaled);
    if (k > 0) {
      while (s.length <= k) s = '0' + s;
      s = s.slice(0, s.length - k) + ',' + s.slice(s.length - k);
    }
    var p = s.split(',');
    s = MU.group(p[0]) + (p.length > 1 ? ',' + p[1] : '');
    return (neg ? '−' : '') + s;
  };
  /* Tausenderpunkte ab vier Stellen: 53234 -> "53.234" */
  MU.group = function (s) { return s.length > 3 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : s; };
  /* Ganze Zahl für Fließtext, mit Tausenderpunkten */
  MU.fmtInt = function (x) {
    var neg = x < 0, s = MU.group(String(Math.abs(x)));
    return (neg ? '−' : '') + s;
  };
  /* Dezimalzahl für Fließtext */
  MU.fmtNum = function (fr, places) { fr = F(fr); return fr.isInt() && !places ? MU.fmtInt(fr.n) : MU.fmtDec(fr, places); };

  /* Dezimalzahl ohne Tausenderpunkte, für schriftliche Rechnungen */
  MU.plainDec = function (fr, places) { return MU.fmtDec(fr, places).replace(/\./g, ''); };

  /* ---------- Schriftliche Rechnungen als Spalten für MU.renderColumn ---------- */
  /* Schriftlich multiplizieren a · b (ganze Zahlen): Kopfzeile, ein Teilergebnis je Ziffer von b, Ergebnis */
  MU.mulCol = function (a, b) {
    var head = a + '·' + b, sb = String(b), rows = [{ s: head, end: head.length - 1 }];
    if (sb.length > 1) for (var i = 0; i < sb.length; i++) rows.push({ s: String(a * +sb[i]), end: String(a).length + 1 + i });
    rows.push({ s: String(a * b), end: head.length - 1, line: true });
    return { rows: rows };
  };
  /* Schriftlich dividieren a : d, die Rechnung geht auf. a: Zahl ≥ 0 (auch Dezimalzahl), d: natürliche Zahl.
     Unter der Kopfzeile stehen abwechselnd der Abzug (−…) und der Rest mit der heruntergeholten Ziffer.
     Spalte 0 bleibt frei für das Minuszeichen des ersten Abzugs. */
  MU.longDivCol = function (a, d) {
    a = F(a); var q = a.div(d), p = MU.decPlaces(q);
    var A = MU.plainDec(a, p), D = A.replace(',', ''), OFF = 1;
    var head = A + ':' + d + '=' + MU.plainDec(q);
    var rows = [{ s: head, end: OFF + head.replace(/,/g, '').length - 1 }];
    var pos = 0, cur = +D[0];
    while (cur < d && pos < D.length - 1) { pos++; cur = cur * 10 + +D[pos]; }
    var first = D.slice(0, pos + 1);
    for (;;) {
      var prod = Math.floor(cur / d) * d, rem = cur - prod, ps = String(prod), from = OFF + pos - ps.length;
      rows.push({ s: '−' + ps, end: OFF + pos });
      if (pos === D.length - 1) { rows.push({ s: String(rem), end: OFF + pos, line: [from, OFF + pos] }); break; }
      pos++;
      rows.push({ s: String(rem) + D[pos], end: OFF + pos, line: [from, OFF + pos - 1] });
      cur = rem * 10 + +D[pos];
    }
    return { rows: rows, first: first, padded: A, zeros: p > MU.decPlaces(a) };
  };

  /* ---------- Bausteine für Rechenausdrücke im Kästchenraster ---------- */
  var I = MU.I = {
    n: function (v) { return { t: 'n', v: String(v) }; },            // natürliche Zahl
    d: function (fr, places) { return { t: 'd', v: MU.fmtDec(fr, places).replace('−', '').replace(/\./g, '') }; }, // positive Dezimalzahl
    f: function (z, n) { return { t: 'f', z: z, n: n }; },             // Bruch; z oder n darf I.s() sein
    m: function (w, z, n) { return { t: 'm', w: String(w), z: String(z), n: String(n) }; }, // gemischte Zahl
    o: function (v) { return { t: 'o', v: v }; },                       // Zeichen: + − · : = ( ) ≈
    p: function (b, e) { return { t: 'p', b: String(b), e: String(e) }; }, // Potenz
    u: function (v) { return { t: 'u', v: v }; },                       // Einheit
    x: function (v) { return { t: 'x', v: v }; },                       // Buchstaben, z. B. Variablen
    s: function () { return { t: 's' }; },                              // Antwortfeld
    gap: function () { return { t: 'gap' }; }
  };
  /* Ganze Zahl, negativ in Klammern: (−7) */
  I.z = function (v) { return v < 0 ? [I.o('('), I.o('−'), I.n(-v), I.o(')')] : [I.n(v)]; };
  /* Zahl (Frac) als passendes Element: ganze Zahl oder Dezimalzahl, negative in Klammern */
  I.q = function (fr, places) {
    fr = F(fr);
    var neg = fr.n < 0, a = neg ? fr.neg() : fr;
    var it = (a.isInt() && !places) ? I.n(a.n) : I.d(a, places);
    return neg ? [I.o('('), I.o('−'), it, I.o(')')] : [it];
  };
  /* Ergebnis am Zeilenende: negative Zahl ohne Klammern, z. B. = −7 */
  I.zr = function (v) { return v < 0 ? [I.o('−'), I.n(-v)] : [I.n(v)]; };
  I.qr = function (fr, places) { fr = F(fr); return fr.n < 0 ? [I.o('−')].concat(I.q(fr.neg(), places)) : I.q(fr, places); };
  /* Bruch (Frac) als Element, gekürzt; negative mit Minus davor */
  I.fr = function (fr) {
    fr = F(fr);
    if (fr.n < 0) return [I.o('−'), I.f(String(-fr.n), String(fr.d))];
    return [I.f(String(fr.n), String(fr.d))];
  };
  /* flache Liste aus verschachtelten Arrays */
  MU.line = function () {
    var out = [];
    (function walk(a) { for (var i = 0; i < a.length; i++) { if (Array.isArray(a[i])) walk(a[i]); else out.push(a[i]); } })(Array.prototype.slice.call(arguments));
    return out;
  };

  /* ---------- Themen-Verzeichnis ---------- */
  MU.topics = [];
  MU.chapters = {};
  MU.addChapter = function (grade, code, name) { MU.chapters[grade + '-' + code] = { grade: grade, code: code, name: name, subs: [] }; };
  MU.addTopic = function (t) {
    t.key = 'K' + t.grade + '-' + t.ch + '-' + (t.sub < 10 ? '0' : '') + t.sub;
    MU.topics.push(t);
    MU.chapters[t.grade + '-' + t.ch].subs.push(t);
  };
  MU.topicByKey = function (key) { for (var i = 0; i < MU.topics.length; i++) if (MU.topics[i].key === key) return MU.topics[i]; return null; };
  /* Aufgabe erzeugen: Thema + 16-Bit-Schlüssel */
  MU.makeTask = function (topic, seed) {
    var r = new Rng((hashStr(topic.key) ^ Math.imul(seed + 1, 2654435761)) >>> 0);
    var task = topic.gen(r);
    var hex = seed.toString(16).toUpperCase(); while (hex.length < 4) hex = '0' + hex;
    task.id = topic.key + '-' + hex;
    task.topic = topic;
    task.seed = seed;
    return task;
  };
  MU.parseId = function (id) {
    var m = /^\s*(K\d+-[A-Z]{2}-\d{2})-([0-9A-Fa-f]{4})\s*$/.exec(id || '');
    if (!m) return null;
    var t = MU.topicByKey(m[1]);
    return t ? { topic: t, seed: parseInt(m[2], 16) } : null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
