import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { computeSheet, SCALE } from './grading.js';
import { LOGO_JPG_BASE64 } from './logo-data.js';

const H = 842, M = 40, W = 515;
const BLUE = rgb(0.27, 0.45, 0.77), LIGHT = rgb(0.84, 0.89, 0.96), MAROON = rgb(0.46, 0.11, 0.11);
const GREEN = rgb(0.6, 0.86, 0.25), INK = rgb(0.05, 0.05, 0.05), WHITE = rgb(1, 1, 1), LINE = rgb(0.25, 0.25, 0.25);
const TERMS = ['FIRST', 'SECOND', 'THIRD'];
const RANGES = ['90–100', '80–89', '70–79', '60–69', '50–59', '0–49'];
const KEY = [
  ['A', 'Working well above the standard expected'], ['B', 'Working above the standard expected'],
  ['C', 'Working at the standard expected'], ['D', 'Working towards the standard expected'], ['E', 'Working below the standard expected'],
];
const AFFECTIVE = [
  ['classWork', 'Class Work'], ['homeWork', 'Home Work'], ['extra', 'Participation in Extra-curriculum'],
  ['attentiveness', 'Attentiveness'], ['relationship', 'Relationship with staff and pupils'], ['conduct', 'Conduct'],
];
// Standard PDF fonts cannot draw every character, so strip accents and replace anything unsupported.
const clean = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^\x20-\x7E\u00A0-\u00FF\u2018\u2019\u201C\u201D\u2013\u2014\u2026]/g, '?');

export async function buildResultPdf({ student, result }) {
  const sheet = computeSheet(result.subjects);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, H]);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const serifB = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const serifI = await pdf.embedFont(StandardFonts.TimesRomanItalic);

  // all positions below are measured from the top of the page
  const width = (t, f, s) => f.widthOfTextAtSize(t, s);
  const fit = (t, f, s, maxW) => { while (s > 5.5 && width(t, f, s) > maxW) s -= 0.25; return s; };
  const text = (t, x, top, { size = 9, font = bold, color = INK, maxW, ...rest } = {}) => {
    t = clean(t); if (maxW) size = fit(t, font, size, maxW);
    page.drawText(t, { x, y: H - top - size * 0.85, size, font, color, ...rest });
  };
  const centered = (t, cx, top, o = {}) => { t = clean(t); text(t, cx - width(t, o.font ?? bold, o.size ?? 9) / 2, top, o); };
  const box = (x, top, w, h, fill) => page.drawRectangle({ x, y: H - top - h, width: w, height: h, color: fill, borderColor: LINE, borderWidth: 0.6 });
  const cell = (t, x, top, w, h, { font = reg, size = 8.5, color = INK, align = 'center' } = {}) => {
    t = clean(t); const s = fit(t, font, size, w - 6);
    page.drawText(t, { x: align === 'center' ? x + (w - width(t, font, s)) / 2 : x + 4, y: H - top - h / 2 - s * 0.35, size: s, font, color });
  };
  const table = (x, top, widths, h, rows, { head, headFont = bold } = {}) => {
    let y = top;
    rows.forEach((row, i) => {
      let cx = x; const isHead = head && i === 0;
      row.forEach((val, j) => {
        box(cx, y, widths[j], h, isHead ? BLUE : undefined);
        cell(val, cx, y, widths[j], h, isHead ? { font: headFont, color: WHITE, size: 7.5 } : { size: 7, font: j === 0 && !isHead ? reg : bold });
        cx += widths[j];
      });
      y += h;
    });
    return y;
  };

  // watermark, then letterhead
  text('GRACE PENIEL SCHOOL', 92, 640, { size: 50, color: rgb(0.55, 0.55, 0.55), opacity: 0.12, rotate: degrees(52) });
  try {
    const logo = await pdf.embedJpg(LOGO_JPG_BASE64); // base64 text is accepted directly, which avoids Buffer quirks
    page.drawImage(logo, { x: M, y: H - 36 - 64, width: 64, height: 64 });
  } catch (err) {
    console.error('The school crest could not be added to the PDF:', err?.message); // the sheet is still produced without it
  }
  centered('GRACE PENIEL SCHOOL', 330, 42, { size: 22, color: MAROON });
  page.drawRectangle({ x: M + 72, y: H - 80, width: W - 72, height: 2.5, color: MAROON });
  page.drawRectangle({ x: M + 72, y: H - 85, width: W - 72, height: 1, color: MAROON });
  centered('Aresco Road Ogombo, Off Abraham Adesanya Estate,', M + W / 2, 92, { size: 10.5, font: serifI });
  centered('Lekki Scheme II Lagos', M + W / 2, 105, { size: 10.5, font: serifI });
  page.drawRectangle({ x: M, y: H - 142, width: W, height: 20, color: GREEN });
  centered(`REPORT SHEET FOR ${TERMS[result.term - 1]} TERM ${result.session} SESSION`, M + W / 2, 127, { size: 11, color: MAROON });

  // pupil details
  const U = (s) => String(s ?? '').toUpperCase();
  const info = [
    [BLUE, WHITE, [`NAME OF PUPIL: ${U(student.full_name)}`, 0, 250], [`AGE: ${U(result.age)}`, 255, 130], [`SEX: ${U(student.sex)}`, 400, 110]],
    [LIGHT, INK, [`CLASS: ${U(student.class_name)}`, 0, 250], [`ATTENDANCE: ${result.attendance_present ?? ''}`, 255, 140], [`OUT OF: ${result.attendance_total ?? ''}`, 400, 110]],
    [WHITE, INK, [`PERCENTAGE(%): ${sheet.percentage}`, 0, 250], [`GRADE: ${sheet.grade}`, 255, 140]],
    [LIGHT, INK, [`NEXT TERM BEGINS: ${U(result.next_term_begins)}`, 0, 250], [`DATE OF VACATION: ${U(result.vacation_date)}`, 255, 255]],
  ];
  info.forEach(([fill, color, ...parts], i) => {
    const top = 150 + i * 18; box(M, top, W, 18, fill);
    parts.forEach(([t, off, maxW]) => text(t, M + off + 4, top + 4.5, { size: 9.5, color, maxW }));
  });

  // subjects
  const n = sheet.rows.length, rh = n <= 12 ? 16 : n <= 16 ? 14 : 12;
  const cw = [175, 55, 55, 55, 65, 50, 60];
  let top = 236, x;
  x = M; ['SUBJECT', 'TEST (20)', 'TEST (20)', 'EXAM (60)', 'TOTAL (100)', 'GRADE', 'REMARK'].forEach((t, j) => { box(x, top, cw[j], 22, BLUE); cell(t, x, top, cw[j], 22, { font: serifB, color: WHITE, size: 8.5 }); x += cw[j]; });
  top += 22;
  sheet.rows.forEach((r) => {
    x = M;
    [r.name, r.test1, r.test2, r.exam, r.total, r.grade, r.remark].forEach((v, j) => {
      box(x, top, cw[j], rh); cell(String(v), x, top, cw[j], rh, j === 0 ? { font: bold, align: 'left' } : {}); x += cw[j];
    });
    top += rh;
  });
  [['TOTAL', sheet.total], ['OUT OF', sheet.outOf]].forEach(([label, val]) => {
    x = M;
    cw.forEach((w, j) => { box(x, top, w, rh); if (j === 0) cell(label, x, top, w, rh, { font: serifB, align: 'left', size: 9 }); if (j === 4) cell(String(val), x, top, w, rh, { font: bold, size: 10 }); x += w; });
    top += rh;
  });

  // ratings and keys
  top += 16;
  text('AFFECTIVE ASSESSMENT        RATING', M, top, { size: 7.5 });
  text('KEYS TO RATING', 215, top, { size: 7.5 });
  text('KEYS TO GRADING', 402, top, { size: 7.5 });
  top += 13;
  const aff = AFFECTIVE.map(([k, label]) => [label, result.affective?.[k] ?? '']);
  table(M, top, [135, 28], 15, aff);
  table(215, top, [32, 145], 15, [['Grade', 'Description'], ...KEY], { head: true });
  const end = table(402, top, [50, 38, 65], 15, [['SCORE', 'GRADE', 'REMARK'], ...SCALE.map(([, g, r], i) => [RANGES[i], g, r])], { head: true });

  // teacher's remark and signatures
  top = end + 16;
  text("CLASS TEACHER'S REMARK", M, top, { size: 8 });
  top += 12;
  const lines = wrap(clean(result.teacher_remark || ''), reg, 9, W - 12, width).slice(0, 4);
  const bh = Math.max(34, lines.length * 12 + 10);
  box(M, top, W, bh);
  lines.forEach((l, i) => text(l, M + 6, top + 6 + i * 12, { size: 9, font: reg }));
  const sig = Math.min(top + bh + 46, 776);
  [[M, M + 190, "Class Teacher's Name & Signature"], [345, M + W, "Director's Signature & Date"]].forEach(([a, b, label]) => {
    page.drawLine({ start: { x: a, y: H - sig }, end: { x: b, y: H - sig }, thickness: 0.8, color: INK, dashArray: [2, 2] });
    text(label, a, sig + 4, { size: 8 });
  });
  return pdf.save();
}

function wrap(t, font, size, maxW, width) {
  const out = []; let line = '';
  for (const w of t.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (line && font.widthOfTextAtSize(next, size) > maxW) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  return out;
}
