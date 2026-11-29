import { checkScores, computeSheet } from './grading.js';

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const blank = (v) => v === '' || v == null || (typeof v === 'string' && v.trim() === '');

export const RATING_COLUMNS = [
  ['Class work', 'classWork'], ['Home work', 'homeWork'], ['Extra-curricular', 'extra'],
  ['Attentiveness', 'attentiveness'], ['Relationship', 'relationship'], ['Conduct', 'conduct'],
];
export const FIXED = ['ID', 'Student name', 'Age', 'Days present', ...RATING_COLUMNS.map((r) => r[0]), "Teacher's remark"];

// header row, then one row per pupil with the ID and name already filled in
export function buildTemplate({ students, subjects }) {
  const header = [...FIXED, ...subjects.flatMap((s) => [`${s} Test 1`, `${s} Test 2`, `${s} Exam`])];
  return [header, ...students.map((st) => [st.id, st.full_name, ...Array(header.length - 2).fill('')])];
}

// rows: array of arrays (first row = headers). students: the pupils of the chosen class.
export function parseSheet(rows, students) {
  const entries = [], problems = [];
  const [head, ...body] = rows;
  if (!head?.length) return { entries, problems: [{ line: 1, who: '', issues: ['The file is empty.'] }] };

  const cols = head.map(norm);
  const at = (name) => cols.indexOf(norm(name));
  const iId = at('ID'), iName = at('Student name'), iAge = at('Age'), iPresent = at('Days present'), iRemark = at("Teacher's remark");
  const ratingIdx = RATING_COLUMNS.map(([label, key]) => [label, key, at(label)]);

  const subj = new Map();
  head.forEach((h, i) => {
    const m = String(h ?? '').trim().match(/^(.*\S)\s+(Test 1|Test 2|Exam)$/i);
    if (!m) return;
    const k = norm(m[1]);
    const e = subj.get(k) ?? { name: m[1].trim() };
    e[m[2].toLowerCase().replace(' ', '')] = i;
    subj.set(k, e);
  });

  const fileIssues = [];
  if (iName < 0 && iId < 0) fileIssues.push('There is no "Student name" or "ID" column. Please use the template.');
  if (!subj.size) fileIssues.push('No subject columns found. Headers must look like "English Language Test 1".');
  for (const s of subj.values()) if (s.test1 == null || s.test2 == null || s.exam == null) fileIssues.push(`"${s.name}" needs all three columns: Test 1, Test 2 and Exam.`);
  if (fileIssues.length) return { entries, problems: fileIssues.map((i) => ({ line: 1, who: '', issues: [i] })) };

  const byId = new Map(students.map((s) => [s.id, s]));
  const byName = new Map();
  students.forEach((s) => { const k = norm(s.full_name); byName.set(k, byName.has(k) ? null : s); }); // null = two pupils share the name
  const seen = new Set();

  body.forEach((row, n) => {
    const line = n + 2;
    if (row.every(blank)) return;
    const issues = [];
    const idCell = iId >= 0 ? String(row[iId] ?? '').trim() : '';
    const nameCell = iName >= 0 ? String(row[iName] ?? '').trim() : '';

    let st = idCell ? byId.get(idCell) : undefined;
    if (!st && nameCell) {
      const found = byName.get(norm(nameCell));
      if (found === null) issues.push('Two pupils in this class share that name. Keep the ID column filled in.');
      else st = found;
    }
    if (!st && !issues.length) issues.push(`No pupil in this class matches "${nameCell || idCell}".`);
    if (st && seen.has(st.id)) issues.push('This pupil appears more than once in the file.');

    const subjects = [];
    for (const s of subj.values()) {
      const v = [row[s.test1], row[s.test2], row[s.exam]];
      const empty = v.filter(blank).length;
      if (empty === 3) continue;
      if (empty > 0) { issues.push(`${s.name}: fill in all three scores, or leave all three empty.`); continue; }
      const o = { name: s.name, test1: Number(v[0]), test2: Number(v[1]), exam: Number(v[2]) };
      const bad = checkScores(o);
      if (bad) issues.push(bad); else subjects.push(o);
    }
    if (!subjects.length && !issues.length) issues.push('There are no scores on this row.');

    const affective = {};
    for (const [label, key, i] of ratingIdx) {
      if (i < 0) continue;
      const v = String(row[i] ?? '').trim().toUpperCase();
      if (!v) continue;
      if (/^[A-E]$/.test(v)) affective[key] = v; else issues.push(`${label}: use A, B, C, D or E.`);
    }
    let present = '';
    if (iPresent >= 0 && !blank(row[iPresent])) {
      const p = Number(row[iPresent]);
      if (Number.isNaN(p) || p < 0) issues.push('Days present must be a number.'); else present = Math.round(p);
    }

    if (issues.length) { problems.push({ line, who: nameCell || idCell, issues }); return; }
    seen.add(st.id);
    const sheet = computeSheet(subjects);
    entries.push({
      studentId: st.id, name: st.full_name, subjects, affective, present,
      age: iAge >= 0 && !blank(row[iAge]) ? String(row[iAge]).trim() : '',
      remark: iRemark >= 0 ? String(row[iRemark] ?? '').trim() : '',
      total: sheet.total, outOf: sheet.outOf, percentage: sheet.percentage, grade: sheet.grade,
    });
  });
  return { entries, problems };
}
