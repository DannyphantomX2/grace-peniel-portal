'use client';
import { useState, useEffect, useActionState } from 'react';
import { findSettings, fillBlanks } from '@/lib/term-settings';
import { saveResult } from '../actions';
import { computeSheet } from '@/lib/grading';

const RATINGS = [
  ['classWork', 'Class work'], ['homeWork', 'Home work'], ['extra', 'Extra-curricular activities'],
  ['attentiveness', 'Attentiveness'], ['relationship', 'Relationship with staff and pupils'], ['conduct', 'Conduct'],
];
const blankRow = () => ({ name: '', test1: '', test2: '', exam: '' });

export default function ResultForm({ studentId, initial, termSettings = [] }) {
  const [f, setF] = useState({
    studentId,
    term: initial?.term ?? 1, session: initial?.session ?? '', age: initial?.age ?? '',
    present: initial?.attendance_present ?? '', total: initial?.attendance_total ?? '',
    nextTerm: initial?.next_term_begins ?? '', vacation: initial?.vacation_date ?? '',
    subjects: initial?.subjects?.length ? initial.subjects : [blankRow()],
    affective: initial?.affective ?? {}, remark: initial?.teacher_remark ?? '',
  });
  const [state, action, pending] = useActionState(saveResult, null);

  // once the term and session are known, fill the school-wide dates into any box that is still empty
  useEffect(() => {
    const s = findSettings(termSettings, f.session, f.term);
    if (s) setF((o) => fillBlanks(o, s, 'total'));
  }, [f.term, f.session]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const setRow = (i, k, v) => set('subjects', f.subjects.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const sheet = computeSheet(f.subjects.filter((s) => s.name.trim()));

  return (
    <form action={action}>
      <input type="hidden" name="payload" value={JSON.stringify(f)} />

      <div className="grid">
        <div><label>Term</label><select value={f.term} onChange={(e) => set('term', e.target.value)}><option value="1">First term</option><option value="2">Second term</option><option value="3">Third term</option></select></div>
        <div><label>Session</label><input value={f.session} onChange={(e) => set('session', e.target.value)} placeholder="2024/2025" /></div>
        <div><label>Age</label><input value={f.age} onChange={(e) => set('age', e.target.value)} /></div>
        <div><label>Days present</label><input type="number" min="0" value={f.present} onChange={(e) => set('present', e.target.value)} /></div>
        <div><label>Days school was open</label><input type="number" min="0" value={f.total} onChange={(e) => set('total', e.target.value)} /></div>
        <div><label>Next term begins</label><input value={f.nextTerm} onChange={(e) => set('nextTerm', e.target.value)} /></div>
        <div><label>Date of vacation</label><input value={f.vacation} onChange={(e) => set('vacation', e.target.value)} /></div>
      </div>

      <h2>Subjects and scores</h2>
      <div className="subj-scroll" style={{ overflowX: 'auto' }}>
        <div className="subj-row subj-head"><span>Subject</span><span>Test 1 /20</span><span>Test 2 /20</span><span>Exam /60</span><span>Total</span><span>Grade</span><span /></div>
        {f.subjects.map((r, i) => {
          const t = sheet.rows.find((x) => x.name === r.name && r.name.trim());
          return (
            <div className="subj-row" key={i}>
              <div className="s-name"><span className="lbl">Subject</span><input aria-label="Subject" value={r.name} onChange={(e) => setRow(i, 'name', e.target.value)} /></div>
              <div><span className="lbl">Test 1 /20</span><input aria-label="Test 1" type="number" inputMode="numeric" min="0" max="20" value={r.test1} onChange={(e) => setRow(i, 'test1', e.target.value)} /></div>
              <div><span className="lbl">Test 2 /20</span><input aria-label="Test 2" type="number" inputMode="numeric" min="0" max="20" value={r.test2} onChange={(e) => setRow(i, 'test2', e.target.value)} /></div>
              <div><span className="lbl">Exam /60</span><input aria-label="Exam" type="number" inputMode="numeric" min="0" max="60" value={r.exam} onChange={(e) => setRow(i, 'exam', e.target.value)} /></div>
              <div><span className="lbl">Total</span><strong>{t?.total ?? ''}</strong></div>
              <div><span className="lbl">Grade</span><strong>{t?.grade ?? ''}</strong></div>
              <button type="button" className="quiet" onClick={() => set('subjects', f.subjects.filter((_, j) => j !== i))}>Remove</button>
            </div>
          );
        })}
      </div>
      <p><button type="button" onClick={() => set('subjects', [...f.subjects, blankRow()])}>+ Add subject</button></p>
      <p className="card"><strong>Total {sheet.total} out of {sheet.outOf}</strong> · {sheet.percentage}% · Grade {sheet.grade} ({sheet.remark})</p>

      <h2>Affective ratings</h2>
      <div className="grid">
        {RATINGS.map(([key, label]) => (
          <div key={key}><label>{label}</label>
            <select value={f.affective[key] ?? ''} onChange={(e) => set('affective', { ...f.affective, [key]: e.target.value })}>
              <option value="">Choose</option>{['A', 'B', 'C', 'D', 'E'].map((g) => <option key={g}>{g}</option>)}
            </select></div>
        ))}
      </div>

      <label htmlFor="remark">Class teacher's remark</label>
      <input id="remark" value={f.remark} onChange={(e) => set('remark', e.target.value)} />

      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <p className="row" style={{ justifyContent: 'flex-start' }}>
        <button name="intent" value="draft" disabled={pending}>Save as draft</button>
        <button name="intent" value="publish" disabled={pending}>Publish to parent</button>
      </p>
    </form>
  );
}
