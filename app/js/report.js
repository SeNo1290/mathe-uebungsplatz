/* Mathe-Übungsplatz: Bericht als PDF. Wird vollständig im Browser erzeugt und nicht hochgeladen. */
(function () {
  'use strict';
  var MU = window.MU;
  /* Die PDF-Standardschrift kennt nur westeuropäische Zeichen */
  function pdfText(s) {
    return String(s == null ? '' : s).replace(/−/g, '-').replace(/[„“”]/g, '"').replace(/[–]/g, '-').replace(/ /g, ' ').replace(/[≈]/g, '~').replace(/\[([^\]]+)\]/g, '$1').replace(/\*\*/g, '')
      .replace(/[^\x20-\x7E\xA0-\xFF€]/g, '?');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(d) { return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function fmtTime(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  /* Dateiname und Speichern für beide Berichte */
  function deliver(doc, prefix, S, start) {
    var safe = String(S.name).replace(/[^A-Za-z0-9ÄÖÜäöüß_-]+/g, '_').slice(0, 20) || 'Bericht';
    var fileName = prefix + '_' + safe + '_' + start.getFullYear() + '-' + pad(start.getMonth() + 1) + '-' + pad(start.getDate()) + '.pdf';
    // Eine eingebettete Umgebung (etwa die Vorschau in Claude) kann MU.saveFile bereitstellen; sonst normaler Download.
    if (typeof MU.saveFile === 'function') return MU.saveFile(fileName, doc.output('blob'));
    doc.save(fileName);
  }

  /* Bericht für Kind und Eltern: dieselbe Auswertung, in einfachen Worten, ohne IDs und Daten */
  MU.saveKidReport = function (S) {
    var JS = window.jspdf && window.jspdf.jsPDF;
    if (!JS) throw new Error('Die PDF-Bibliothek wurde nicht geladen.');
    var doc = new JS({ unit: 'mm', format: 'a4' });
    var W = 210, M = 18, y = 0, teal = [14, 116, 110];
    var end = S.end || new Date(), start = S.start || end;
    var n = S.log.length, ok = S.log.filter(function (e) { return e.status === 'richtig'; }).length;
    var tips = S.log.reduce(function (a, e) { return a + e.tips; }, 0);
    var K = MU.kidView(MU.analyze(S.log));
    function newPageIfNeeded(h) { if (y + h > 275) { doc.addPage(); y = 20; } }
    doc.setFillColor(teal[0], teal[1], teal[2]); doc.rect(0, 0, W, 30, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(pdfText('Mein Lernstand'), M, 18);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(pdfText('Mathe-Übungsplatz · für mich und meine Eltern'), M, 25);
    y = 42; doc.setTextColor(30, 30, 30); doc.setFontSize(11);
    doc.text(pdfText(S.name + ', Klasse ' + S.klasse + ', ' + fmtDate(start)), M, y); y += 8;
    doc.setFontSize(12); doc.setFont('helvetica', 'bold');
    doc.text(pdfText('Du hast ' + n + (n === 1 ? ' Aufgabe' : ' Aufgaben') + ' bearbeitet, davon ' + ok + ' richtig. Tipps genutzt: ' + tips + '.'), M, y); y += 12;
    function h2(t) { newPageIfNeeded(16); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(teal[0], teal[1], teal[2]); doc.text(pdfText(t), M, y); y += 7.5; doc.setFontSize(11.5); doc.setTextColor(30, 30, 30); doc.setFont('helvetica', 'normal'); }
    function item(color, bold, text, square) {
      var line = (bold ? bold + (text ? ': ' : '') : '') + (text || '');
      var w = doc.splitTextToSize(pdfText(line), W - 2 * M - 8);
      newPageIfNeeded(w.length * 5.4 + 2);
      doc.setFillColor(color[0], color[1], color[2]);
      if (square) doc.rect(M + 0.4, y - 3.3, 3, 3, 'F'); else doc.circle(M + 1.9, y - 1.6, 1.7, 'F');
      if (bold) { doc.setFont('helvetica', 'bold'); doc.text(pdfText(bold + (text ? ':' : '')), M + 8, y); var bw = doc.getTextWidth(pdfText(bold + ': ')); doc.setFont('helvetica', 'normal');
        var rest = doc.splitTextToSize(pdfText(text || ''), W - 2 * M - 8 - bw); if (text && rest.length === 1) { doc.text(rest, M + 8 + bw, y); y += 7; return; }
        y += 5.4; if (text) { var r2 = doc.splitTextToSize(pdfText(text), W - 2 * M - 8); doc.text(r2, M + 8, y); y += r2.length * 5.4 + 1.6; } else y += 1.6; return; }
      doc.text(w, M + 8, y); y += w.length * 5.4 + 1.6;
    }
    if (K.strong.length) { h2('Das kannst du schon'); K.strong.forEach(function (t) { item(MU.LEVELS.sicher.color, t, ''); }); y += 4; }
    if (K.next.length) {
      h2('Das übst du als Nächstes');
      K.next.forEach(function (x) {
        item(MU.LEVELS[x.level].color, x.name, x.text);
        x.links.forEach(function (l) {
          newPageIfNeeded(6); doc.setFontSize(10); doc.setTextColor(teal[0], teal[1], teal[2]);
          var label = pdfText((l.kind === 'video' ? 'Video: ' + l.title + ' (Lehrerschmidt, YouTube)' : 'Erklärseite bei Serlo') + ' - antippen zum Öffnen');
          doc.textWithLink(label, M + 8, y, { url: l.url }); y += 5.2;
          doc.setFontSize(11.5); doc.setTextColor(30, 30, 30);
        });
        if (x.links.length) y += 1.5;
      });
      y += 4;
    }
    if (K.tips.length || K.self.length) { h2('Tipps für dich'); K.tips.concat(K.self).forEach(function (t) { item(teal, '', t, true); }); y += 4; }
    if (K.few.length) { h2('Noch zu wenige Aufgaben'); var fw = doc.splitTextToSize(pdfText('Dazu hast du noch zu wenige Aufgaben gemacht, um es einzuschätzen: ' + K.few.join(', ') + '. Ab ' + MU.RULES.minTasks + ' Aufgaben pro Thema gibt es eine Einschätzung.'), W - 2 * M); newPageIfNeeded(fw.length * 5.4); doc.text(fw, M, y); y += fw.length * 5.4 + 4; }
    if (!K.strong.length && !K.next.length && !K.few.length) { doc.text(pdfText('Noch keine Einschätzung möglich.'), M, y); y += 8; }
    var pages = doc.getNumberOfPages();
    for (var p = 1; p <= pages; p++) {
      doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(110, 118, 130);
      doc.text(pdfText('Dieser Lernstand ist für dich und deine Eltern. Deine Lehrkraft bekommt einen eigenen Bericht mit allen Aufgaben.'), M, 284);
      doc.text(pdfText('Mathe-Übungsplatz, Version ' + MU.CONFIG.version + '  ·  Seite ' + p + ' von ' + pages), M, 289);
    }
    return deliver(doc, 'Mein_Lernstand', S, start);
  };

  MU.saveReport = function (S) {
    var JS = window.jspdf && window.jspdf.jsPDF;
    if (!JS) throw new Error('Die PDF-Bibliothek wurde nicht geladen.');
    var doc = new JS({ unit: 'mm', format: 'a4' });
    var W = 210, M = 15, y = 18, ink = [29, 63, 143];
    var end = S.end || new Date(), start = S.start || end;
    var mins = Math.max(1, Math.round((end - start) / 60000));
    var n = S.log.length, ok = S.log.filter(function (e) { return e.status === 'richtig'; }).length;
    var tips = S.log.reduce(function (a, e) { return a + e.tips; }, 0);
    var chapters = S.log.map(function (e) { return 'Klasse ' + e.grade + ', ' + e.chapter; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).join('; ');

    function newPageIfNeeded(h) { if (y + h > 282) { doc.addPage(); y = 18; return true; } return false; }

    doc.setTextColor(ink[0], ink[1], ink[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
    doc.text(pdfText('Übungsbericht für die Lehrkraft'), M, y); y += 9;
    doc.setTextColor(30, 30, 30); doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    var info = [['Kürzel', S.name], ['Klasse', S.klasse], ['Datum', fmtDate(start)], ['Zeit', fmtTime(start) + ' bis ' + fmtTime(end) + ' Uhr (' + mins + ' Minuten)'], ['Kapitel', chapters]];
    info.forEach(function (r) { doc.setFont('helvetica', 'bold'); doc.text(pdfText(r[0] + ':'), M, y); doc.setFont('helvetica', 'normal'); var w = doc.splitTextToSize(pdfText(r[1]), W - 2 * M - 24); doc.text(w, M + 24, y); y += 6 * w.length; });
    y += 2;
    doc.setFillColor(232, 238, 249); doc.rect(M, y - 5, W - 2 * M, 10, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text(pdfText('Aufgaben: ' + n + '    richtig: ' + ok + (n ? ' (' + Math.round(100 * ok / n) + ' %)' : '') + '    Tipps genutzt: ' + tips), M + 3, y + 1.5);
    y += 12;

    // Kompetenzübersicht nach festen Regeln (erklärt im Lehrerbereich)
    var A = MU.analyze(S.log);
    function h2(t) { newPageIfNeeded(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(ink[0], ink[1], ink[2]); doc.text(pdfText(t), M, y); y += 6; doc.setFontSize(10); doc.setTextColor(30, 30, 30); doc.setFont('helvetica', 'normal'); }
    function bullet(color, text, square) {
      var w = doc.splitTextToSize(pdfText(text), W - 2 * M - 7);
      newPageIfNeeded(w.length * 4.6 + 1);
      doc.setFillColor(color[0], color[1], color[2]);
      if (square) doc.rect(M + 0.4, y - 2.9, 2.6, 2.6, 'F'); else doc.circle(M + 1.7, y - 1.4, 1.4, 'F');
      doc.text(w, M + 6, y); y += w.length * 4.6 + 1;
    }
    h2('Das sollte noch geübt werden');
    if (A.practice.length || A.patterns.length) {
      A.practice.forEach(function (p) { bullet(MU.LEVELS[p.kind === 'auffaellig' ? 'unsicher' : p.kind].color, p.text); });
      A.patterns.forEach(function (p) { bullet(ink, 'Fehlermuster „' + p.name + '“ (' + p.count + '-mal): ' + p.advice + ' Belege: ' + p.ids.join(', '), true); });
    } else if (A.topics.some(function (t) { return t.level !== 'wenig'; })) {
      bullet(MU.LEVELS.sicher.color, 'Nichts Auffälliges in dieser Runde.');
    } else {
      bullet(MU.LEVELS.wenig.color, 'Noch keine Einschätzung möglich: Zu keinem Thema wurden mindestens ' + MU.RULES.minTasks + ' Aufgaben bearbeitet.');
    }
    A.self.forEach(function (s) { bullet(MU.LEVELS.wenig.color, 'Selbsteinschätzung: ' + s.text); });
    if (A.strong.length) { y += 1; doc.setFont('helvetica', 'bold'); var sw = doc.splitTextToSize(pdfText('Sicher beherrscht: ' + A.strong.map(function (t) { return t.name; }).join(', ')), W - 2 * M); newPageIfNeeded(sw.length * 4.6); doc.text(sw, M, y); y += sw.length * 4.6; doc.setFont('helvetica', 'normal'); }
    y += 3;
    function overview(title, groups) {
      h2(title);
      doc.setFontSize(9);
      groups.forEach(function (g) {
        var tw = doc.splitTextToSize(pdfText(g.name), 62), fw = doc.splitTextToSize(pdfText(MU.groupFacts(g)), W - 2 * M - 106);
        var hh = Math.max(tw.length, fw.length) * 4;
        newPageIfNeeded(hh + 1);
        var c = MU.LEVELS[g.level].color; doc.setFillColor(c[0], c[1], c[2]); doc.circle(M + 1.5, y - 1.2, 1.3, 'F');
        doc.setTextColor(c[0], c[1], c[2]); doc.text(pdfText(MU.LEVELS[g.level].label), M + 5, y); doc.setTextColor(30, 30, 30);
        doc.text(tw, M + 40, y); doc.text(fw, M + 106, y);
        y += hh; doc.setDrawColor(230, 234, 240); doc.line(M, y - 2.6, W - M, y - 2.6); y += 0.6;
      });
      y += 3; doc.setFontSize(10);
    }
    overview('Übersicht nach Themen', A.topics);
    if (A.chapters.length > 1 || A.topics.length > 1) overview('Übersicht nach Kapiteln', A.chapters);
    doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(90, 99, 116);
    var nw = doc.splitTextToSize(pdfText(MU.ANALYSIS_NOTE + ' Die Regeln stehen im Lehrerbereich der App.'), W - 2 * M);
    newPageIfNeeded(nw.length * 3.8); doc.text(nw, M, y); y += nw.length * 3.8 + 6;
    doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30);
    h2('Aufgaben im Einzelnen');

    // Tabelle
    var cols = [['Nr.', 8], ['Thema', 44], ['Ergebnis', 29], ['Tipps', 10], ['Einschätzung', 22], ['Eingabe', 21], ['Lösung', 21], ['Aufgaben-ID', 25]];
    function head() {
      doc.setFontSize(8.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(90, 99, 116);
      var x = M; cols.forEach(function (c) { doc.text(pdfText(c[0]), x, y); x += c[1]; });
      y += 2; doc.setDrawColor(200, 208, 220); doc.line(M, y, W - M, y); y += 4.5;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30);
    }
    head();
    S.log.forEach(function (e) {
      var given = e.kind === 'int' || e.kind === 'dec' ? String(e.given || '').replace(/^(−?)(\d{4,})/, function (m, sg, d) { return sg + MU.group(d); }) : e.given;
      var cells = [String(e.nr), e.topic, MU.STATUS_TEXT[e.status], String(e.tips), e.rating || '-', given || '-', e.correct, e.id];
      var wrapped = cells.map(function (t, i) { return doc.splitTextToSize(pdfText(t), cols[i][1] - 2); });
      var lines = Math.max.apply(null, wrapped.map(function (w) { return w.length; }));
      var h = lines * 3.8 + (e.comment ? 0 : 0);
      var cm = e.comment ? doc.splitTextToSize(pdfText('Kommentar: ' + e.comment), W - 2 * M - 9) : [];
      if (newPageIfNeeded(h + cm.length * 3.8 + 3)) head();
      var x = M;
      wrapped.forEach(function (w, i) {
        if (i === 2) { var st = e.status; doc.setTextColor(st === 'richtig' ? 31 : st === 'falsch' ? 163 : 120, st === 'richtig' ? 122 : st === 'falsch' ? 50 : 100, st === 'richtig' ? 74 : st === 'falsch' ? 42 : 40); }
        doc.text(w, x, y); doc.setTextColor(30, 30, 30); x += cols[i][1];
      });
      y += h;
      if (cm.length) { doc.setFont('helvetica', 'italic'); doc.text(cm, M + 9, y); doc.setFont('helvetica', 'normal'); y += cm.length * 3.8; }
      doc.setDrawColor(230, 234, 240); doc.line(M, y - 2, W - M, y - 2); y += 2;
    });

    // Maschinenlesbarer Teil für die Auswertung mit KI
    var csv = ['Nr;Aufgaben-ID;Klassenstufe;Kapitel;Thema;Ergebnis;Tipps;Einschaetzung;Eingabe;Loesung;Fehlermuster;Kommentar'];
    S.log.forEach(function (e) {
      csv.push([e.nr, e.id, e.grade, e.chapter, e.topic, MU.STATUS_TEXT[e.status], e.tips, e.rating || '', e.given || '', e.correct, e.pattern ? MU.PATTERNS[e.pattern].name : '', (e.comment || '').replace(/[;\n\r]/g, ' ')].map(pdfText).join(';'));
    });
    y += 4;
    if (newPageIfNeeded(20)) { /* neue Seite */ }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(ink[0], ink[1], ink[2]);
    doc.text(pdfText('Daten für die Auswertung (Kürzel ' + S.name + ', Klasse ' + S.klasse + ', ' + fmtDate(start) + ')'), M, y); y += 5;
    doc.setFont('courier', 'normal'); doc.setFontSize(7.5); doc.setTextColor(40, 40, 40);
    csv.forEach(function (line) {
      var w = doc.splitTextToSize(line, W - 2 * M);
      if (newPageIfNeeded(w.length * 3.3)) { doc.setFont('courier', 'normal'); doc.setFontSize(7.5); }
      doc.text(w, M, y); y += w.length * 3.3;
    });

    // Fußzeile auf jeder Seite
    var pages = doc.getNumberOfPages();
    for (var p = 1; p <= pages; p++) {
      doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 128, 140);
      doc.text(pdfText('Mathe-Übungsplatz, Version ' + MU.CONFIG.version + '  ·  Seite ' + p + ' von ' + pages), M, 290);
    }
    return deliver(doc, 'Bericht_fuer_Lehrkraft', S, start);
  };
})();
