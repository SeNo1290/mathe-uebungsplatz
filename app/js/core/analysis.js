/* Mathe-Übungsplatz: Kompetenzübersicht für den Bericht.
   Feste, offen beschriebene Regeln, keine KI. Dieselben Zahlen erklärt der Lehrerbereich (MU.RULES). */
(function (root) {
  'use strict';
  var MU = root.MU, F = MU.F;

  var RULES = MU.RULES = {
    points: { ohneTipp: 1, einTipp: 0.75, zweiTipps: 0.5, nichtGekuerzt: 0.5, falsch: 0, choiceMax: 0.75 },
    sicher: 0.8,          // ab diesem Anteil: sicher
    teilweise: 0.5,       // ab diesem Anteil: teilweise sicher, darunter: noch unsicher
    minTasks: 4,          // weniger Aufgaben: keine Ampel
    hintMinWrong: 2,      // bei weniger Aufgaben trotzdem nennen, wenn so oft 0 Punkte und mindestens die Hälfte
    patternMin: 2,        // ein Fehlermuster erscheint ab so vielen Fällen
    patternMax: 3,        // höchstens so viele Fehlermuster
    selfMin: 3            // Hinweise zur Selbsteinschätzung ab so vielen Fällen
  };

  MU.LEVELS = {
    sicher: { label: 'sicher', color: [31, 122, 74] },
    teilweise: { label: 'teilweise sicher', color: [196, 134, 0] },
    unsicher: { label: 'noch unsicher', color: [190, 45, 40] },
    wenig: { label: 'zu wenig Aufgaben', color: [150, 158, 170] }
  };

  MU.PATTERNS = {
    kuerzen: { name: 'Nicht vollständig gekürzt', rule: 'Der Bruch hat den richtigen Wert, ist aber nicht vollständig gekürzt.', advice: 'Ergebnisse immer vollständig kürzen.' },
    vorzeichen: { name: 'Vorzeichen', rule: 'Der Betrag stimmt, nur das Vorzeichen ist falsch (zum Beispiel −12 statt 12).', advice: 'Vorzeichenregeln wiederholen und am Ende das Vorzeichen prüfen.' },
    stellenwert: { name: 'Stellenwert oder Komma', rule: 'Die Eingabe ist das 10-, 100- oder 1000-Fache der Lösung oder ein Zehntel, Hundertstel oder Tausendstel davon.', advice: 'Stellenwerte, Kommaverschiebung und Umrechnungszahlen wiederholen.' },
    vertauscht: { name: 'Zähler und Nenner vertauscht', rule: 'Die Eingabe ist der Kehrwert der Lösung.', advice: 'Zähler und Nenner sowie den Kehrwert sicher unterscheiden.' },
    ziffer: { name: 'Eine Ziffer falsch', rule: 'Gleich viele Stellen wie die Lösung, aber genau eine Ziffer anders.', advice: 'Sorgfältig rechnen: Überträge und Einmaleins prüfen.' }
  };

  function digitsOf(fr) { return MU.fmtDec(fr).replace('−', '').replace(/\./g, ''); }

  /* Fehlermuster einer Eingabe. spec = Antwortvorgabe, res = Ergebnis von MU.checkAnswer. Gibt einen Schlüssel aus MU.PATTERNS oder '' zurück. */
  MU.errorPattern = function (spec, res) {
    if (!res) return '';
    if (res.status === 'nicht-gekuerzt') return 'kuerzen';
    if (res.status !== 'falsch' || !res.value || res.form || spec.kind === 'choice') return '';
    var g = F(res.value), r = F(spec.value);
    if (r.n === 0 || g.eq(r)) return '';
    if (g.eq(r.neg())) return 'vorzeichen';
    if (spec.kind !== 'frac') {
      for (var k = 1; k <= 3; k++) {
        var p = Math.pow(10, k);
        if (g.eq(r.mul(p)) || g.mul(p).eq(r)) return 'stellenwert';
      }
    }
    if (spec.kind === 'frac' && !r.eq(1) && !r.eq(-1) && g.n !== 0 && g.mul(r).eq(1)) return 'vertauscht';
    if (spec.kind !== 'frac' && (g.n < 0) === (r.n < 0) && MU.decPlaces(g) >= 0) {
      var a = digitsOf(g), b = digitsOf(r);
      if (a.length === b.length) {
        var diff = 0;
        for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (a[i] === ',' || b[i] === ',') { diff = 99; break; } diff++; }
        if (diff === 1) return 'ziffer';
      }
    }
    return '';
  };

  /* Punkte einer Aufgabe nach MU.RULES.points */
  MU.taskPoints = function (e) {
    var P = RULES.points, p;
    if (e.status === 'richtig') p = e.tips === 0 ? P.ohneTipp : e.tips === 1 ? P.einTipp : P.zweiTipps;
    else if (e.status === 'nicht-gekuerzt') p = P.nichtGekuerzt;
    else p = P.falsch;
    if (e.kind === 'choice') p = Math.min(p, P.choiceMax);
    return p;
  };

  function level(n, share) {
    if (n < RULES.minTasks) return 'wenig';
    return share >= RULES.sicher - 1e-9 ? 'sicher' : share >= RULES.teilweise - 1e-9 ? 'teilweise' : 'unsicher';
  }

  function group(log, keyOf, nameOf) {
    var map = {}, order = [];
    log.forEach(function (e) {
      var k = keyOf(e);
      if (!map[k]) { map[k] = { key: k, name: nameOf(e), n: 0, points: 0, ohneTipp: 0, mitTipp: 0, nichtGekuerzt: 0, falsch: 0, uebersprungen: 0, zero: 0, ids: [] }; order.push(k); }
      var g = map[k], p = MU.taskPoints(e);
      g.n++; g.points += p; g.ids.push(e.id);
      if (p === 0) g.zero++;
      if (e.status === 'richtig') { if (e.tips === 0) g.ohneTipp++; else g.mitTipp++; }
      else if (e.status === 'nicht-gekuerzt') g.nichtGekuerzt++;
      else if (e.status === 'falsch') g.falsch++;
      else g.uebersprungen++;
    });
    return order.map(function (k) {
      var g = map[k];
      g.share = g.n ? g.points / g.n : 0;
      g.level = level(g.n, g.share);
      return g;
    });
  }

  /* Zahlen hinter einer Ampel in Worten, z. B. "5 Aufgaben: 3 ohne Tipp richtig, 1 mit Tipp richtig, 1 falsch" */
  MU.groupFacts = function (g) {
    var parts = [];
    if (g.ohneTipp) parts.push(g.ohneTipp + ' ohne Tipp richtig');
    if (g.mitTipp) parts.push(g.mitTipp + ' mit Tipp richtig');
    if (g.nichtGekuerzt) parts.push(g.nichtGekuerzt + ' nicht gekürzt');
    if (g.falsch) parts.push(g.falsch + ' falsch');
    if (g.uebersprungen) parts.push(g.uebersprungen + ' übersprungen');
    return g.n + (g.n === 1 ? ' Aufgabe' : ' Aufgaben') + ': ' + parts.join(', ');
  };

  MU.analyze = function (log) {
    var topics = group(log, function (e) { return e.topicKey || e.topic; }, function (e) { return e.topic; });
    var chapters = group(log, function (e) { return e.grade + '-' + e.chapter; }, function (e) { return e.chapter + ' (Klasse ' + e.grade + ')'; });

    // Was noch geübt werden sollte
    var practice = [];
    topics.forEach(function (t) {
      if (t.level === 'unsicher') practice.push({ kind: 'unsicher', topic: t, text: t.name + ': noch nicht verstanden, Grundlagen wiederholen' });
      else if (t.level === 'teilweise') practice.push({ kind: 'teilweise', topic: t, text: t.name + ': teilweise sicher, weiter üben' });
      else if (t.level === 'wenig' && t.zero >= RULES.hintMinWrong && t.zero * 2 >= t.n) practice.push({ kind: 'auffaellig', topic: t, text: t.name + ': auffällig viele Fehler, aber noch wenige Aufgaben. Mehr Aufgaben dazu üben.' });
    });
    var rank = { unsicher: 0, auffaellig: 1, teilweise: 2 };
    practice.sort(function (a, b) { return rank[a.kind] - rank[b.kind] || a.topic.share - b.topic.share; });

    // Fehlermuster
    var pmap = {};
    log.forEach(function (e) { if (e.pattern) { (pmap[e.pattern] = pmap[e.pattern] || []).push(e.id); } });
    var patterns = Object.keys(pmap).filter(function (k) { return pmap[k].length >= RULES.patternMin; })
      .map(function (k) { return { key: k, count: pmap[k].length, ids: pmap[k], name: MU.PATTERNS[k].name, advice: MU.PATTERNS[k].advice }; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, RULES.patternMax);

    // Selbsteinschätzung
    var self = [];
    var easyWrong = log.filter(function (e) { return e.rating === 'leicht' && (e.status === 'falsch' || e.status === 'uebersprungen'); });
    var hardRight = log.filter(function (e) { return e.rating === 'schwer' && e.status === 'richtig' && e.tips === 0; });
    if (easyWrong.length >= RULES.selfMin) self.push({ key: 'zu-gut', count: easyWrong.length, ids: easyWrong.map(function (e) { return e.id; }), text: easyWrong.length + '-mal „leicht“ angekreuzt, aber nicht richtig gelöst: schätzt sich eher zu gut ein.' });
    if (hardRight.length >= RULES.selfMin) self.push({ key: 'zu-wenig', count: hardRight.length, ids: hardRight.map(function (e) { return e.id; }), text: hardRight.length + '-mal „schwer“ angekreuzt, aber ohne Tipp richtig gelöst: traut sich eher zu wenig zu.' });

    return { topics: topics, chapters: chapters, practice: practice, patterns: patterns, self: self, strong: topics.filter(function (t) { return t.level === 'sicher'; }) };
  };

  /* Dieselbe Auswertung in Worten für Kind und Eltern */
  MU.KID_TIPS = {
    kuerzen: 'Kürze dein Ergebnis immer so weit wie möglich.',
    vorzeichen: 'Prüfe am Ende das Vorzeichen: Plus oder Minus?',
    stellenwert: 'Achte auf das Komma und die Stellen. Ein Überschlag im Kopf hilft dir.',
    vertauscht: 'Achte darauf, was oben im Zähler und was unten im Nenner steht.',
    ziffer: 'Rechne sorgfältig und prüfe Überträge und Einmaleins.'
  };
  MU.kidView = function (a) {
    var next = a.practice.map(function (p) {
      return { level: p.kind === 'auffaellig' ? 'unsicher' : p.kind, name: p.topic.name,
        text: p.kind === 'unsicher' ? 'Schau dir die Grundlagen noch einmal an, zum Beispiel mit dem Lösungsweg und den Tipps.' :
          p.kind === 'teilweise' ? 'Übe noch ein paar Aufgaben, dann sitzt es.' : 'Hier gab es einige Fehler. Mach dazu noch mehr Aufgaben.' };
    });
    var shown = {}; a.practice.forEach(function (p) { shown[p.topic.key] = true; });
    // Bei weniger als minTasks Aufgaben gibt es keine Ampel. Themen ohne Fehler werden trotzdem gelobt.
    var good = a.topics.filter(function (t) { return t.level === 'wenig' && !shown[t.key] && t.ohneTipp + t.mitTipp === t.n; })
      .map(function (t) { return { name: t.name, text: t.n + ' von ' + t.n + ' richtig' }; });
    var isGood = {}; good.forEach(function (g) { isGood[g.name] = true; });
    var few = a.topics.filter(function (t) { return t.level === 'wenig' && !shown[t.key] && !isGood[t.name]; }).map(function (t) { return t.name; });
    var tips = a.patterns.map(function (p) { return MU.KID_TIPS[p.key]; });
    var self = a.self.map(function (s) {
      return s.key === 'zu-gut' ? 'Einige Aufgaben fandest du leicht, sie waren aber noch nicht richtig. Schau dort genauer hin.' :
        'Du kannst mehr, als du denkst: Viele Aufgaben, die du schwer fandest, hast du ohne Tipp richtig gelöst.';
    });
    return { strong: a.strong.map(function (t) { return t.name; }), good: good, next: next, few: few, tips: tips, self: self };
  };


  MU.fewText = function (few) { return 'Noch zu wenige Aufgaben für eine Einschätzung: ' + few.join(', ') + '. Ab ' + RULES.minTasks + ' Aufgaben pro Thema gibt es eine.'; };
  MU.ANALYSIS_NOTE = 'Die Einschätzung beruht nur auf den eingegebenen Ergebnissen, nicht auf dem Rechenweg im Heft. Fehlermuster sind begründete Vermutungen.';
})(typeof window !== 'undefined' ? window : globalThis);
