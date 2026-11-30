import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { LOGO_JPG_BASE64 } from './logo-data.js';

const W = 420, H = 595, M = 34, IW = W - 2 * M;
const MAROON = rgb(0.46, 0.11, 0.11), GREEN = rgb(0.6, 0.86, 0.25), INK = rgb(0.05, 0.05, 0.05), LINE = rgb(0.6, 0.65, 0.75), BLUE = rgb(0.27, 0.45, 0.77), LIGHT = rgb(0.9, 0.93, 0.98);
const TERMS = ['First', 'Second', 'Third'];
const clean = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E\u00A0-\u00FF\u2018\u2019\u201C\u201D\u2013\u2014\u2026]/g, '?');
const dateOf = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export async function buildReceiptPdf({ payment, parentName, student }) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([W, H]);
  const reg = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const serifI = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const width = (t, f, s) => f.widthOfTextAtSize(t, s);
  const text = (t, x, top, { size = 10, font = reg, color = INK, maxW } = {}) => {
    t = clean(t); if (maxW) while (size > 6 && width(t, font, size) > maxW) size -= 0.25;
    page.drawText(t, { x, y: H - top - size * 0.85, size, font, color });
  };
  const centered = (t, cx, top, o = {}) => { t = clean(t); text(t, cx - width(t, o.font ?? reg, o.size ?? 10) / 2, top, o); };

  try {
    const logo = await pdf.embedJpg(LOGO_JPG_BASE64);
    page.drawImage(logo, { x: M, y: H - 30 - 52, width: 52, height: 52 });
  } catch (err) {
    console.error('The school crest could not be added to the receipt:', err?.message);
  }
  centered('GRACE PENIEL SCHOOL', M + 52 + (IW - 52) / 2, 36, { size: 17, font: bold, color: MAROON });
  centered('Aresco Road Ogombo, Off Abraham Adesanya Estate,', M + 52 + (IW - 52) / 2, 60, { size: 8.5, font: serifI });
  centered('Lekki Scheme II Lagos', M + 52 + (IW - 52) / 2, 71, { size: 8.5, font: serifI });
  page.drawRectangle({ x: M + 60, y: H - 92, width: IW - 60, height: 2, color: MAROON });

  page.drawRectangle({ x: M, y: H - 128, width: IW, height: 24, color: GREEN });
  centered('OFFICIAL RECEIPT', W / 2, 110, { size: 12, font: bold, color: MAROON });

  const no = `GPC-${payment.id.slice(0, 8).toUpperCase()}`;
  text(`Receipt No: ${no}`, M, 140, { size: 9.5, font: bold });
  const dt = `Date: ${dateOf(payment.reviewed_at ?? payment.created_at)}`;
  text(dt, M + IW - width(dt, bold, 9.5), 140, { size: 9.5, font: bold });

  const rows = [
    ['Received from', parentName], ['Pupil', student.full_name], ['Class', student.class_name],
    ['Payment for', `${TERMS[payment.term - 1] ?? ''} term, ${payment.session} session`],
    ['Amount received', `NGN ${Number(payment.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`],
    ["School's note", payment.admin_note || '-'],
  ];
  let top = 166;
  rows.forEach(([label, value], i) => {
    const h = i === 4 ? 34 : 28;
    page.drawRectangle({ x: M, y: H - top - h, width: 118, height: h, color: LIGHT, borderColor: LINE, borderWidth: 0.6 });
    page.drawRectangle({ x: M + 118, y: H - top - h, width: IW - 118, height: h, borderColor: LINE, borderWidth: 0.6 });
    text(label, M + 8, top + (h - 9) / 2, { size: 9, font: bold, color: BLUE });
    text(value, M + 126, top + (h - (i === 4 ? 13 : 10)) / 2, { size: i === 4 ? 13 : 10, font: i === 4 ? bold : reg, maxW: IW - 134 });
    top += h;
  });

  centered('PAYMENT CONFIRMED', W / 2, top + 30, { size: 14, font: bold, color: rgb(0.1, 0.5, 0.25) });
  page.drawLine({ start: { x: W - M - 150, y: H - top - 110 }, end: { x: W - M, y: H - top - 110 }, thickness: 0.8, color: INK, dashArray: [2, 2] });
  text('Authorised signature', W - M - 150, top + 114, { size: 8.5, font: bold });
  centered('This receipt is valid only for payments confirmed by the school office.', W / 2, H - 50, { size: 7.5, color: rgb(0.4, 0.4, 0.4) });
  return pdf.save();
}
