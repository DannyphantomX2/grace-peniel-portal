'use client';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { findSettings, fillBlanks } from '@/lib/term-settings';
import { buildTemplate, parseSheet } from '@/lib/bulk-parse';
import { saveBulk } from './actions';

export default function BulkForm({ students, termSettings = [] }) {
  const classes = useMemo(() => [...new Set(students.map((s) => s.class_name))].sort(), [students]);
  const [f, setF] = useState({ className: classes[0] ?? '', term: '1', session: '', daysOpen: '', nextTerm: '', vacation: '', subjects: '' });
  const [parsed, setParsed] = useState(null);
  const [msg, setMsg] = useState(null);
  const [pending, start] = useTransition();
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const classStudents = students.filter((s) => s.class_name === f.className);

  // fill the school-wide dates for this term into any box that is still empty
  useEffect(() => {
    const s = findSettings(termSettings, f.session, f.term);
    if (s) setF((o) => fillBlanks(o, s));
  }, [f.term, f.session]); // eslint-disable-line react-hooks/exhaustive-deps

  async function download() {
    const subjects = [...new Set(f.subjects.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean))];
    if (!classStudents.length) return setMsg({ error: 'That class has no pupils yet.' });
    if (!subjects.length) return setMsg({ error: 'Type the subjects first, one per line.' });
    setMsg(null);
    const Papa = (await import('papaparse')).default;
    const csv = '\ufeff' + Papa.unparse(buildTemplate({ students: classStudents, subjects })); // BOM so Excel shows accents correctly
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `results-${f.className.replace(/[^a-z0-9]+/gi, '-')}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    setParsed(null); setMsg(null);
    if (!file) return;
    try {
      let rows;
      if (/\.csv$/i.test(file.name)) {
        const Papa = (await import('papaparse')).default;
        rows = Papa.parse((await file.text()).replace(/^\ufeff/, ''), { skipEmptyLines: true }).data;
      } else if (/\.xlsx$/i.test(file.name)) {
        const sheets = await (await import('read-excel-file/universal')).default(file);
        rows = sheets[0]?.data ?? [];
      } else return setMsg({ error: 'Please upload a .xlsx or .csv file.' });
      setParsed({ ...parseSheet(rows, classStudents), fileName: file.name });
    } catch {
      setMsg({ error: 'That file could not be read. Download the template again, fill it in, and save it as .xlsx or .csv.' });
    }
  }

  function save(publish) {
    if (!f.session.trim()) return setMsg({ error: 'Enter the session first, for example 2025/2026.' });
    if (publish && !confirm(`Publish ${parsed.entries.length} results now? Each parent will be alerted.`)) return;
    start(async () => {
      const res = await saveBulk({ term: Number(f.term), session: f.session.trim(), daysOpen: f.daysOpen, nextTerm: f.nextTerm, vacation: f.vacation, publish, entries: parsed.entries });
      setMsg(res);
      if (res?.ok) setParsed(null);
    });
  }

  return (
    <div>
      <h2>1. Class and term</h2>
      <div className="card">
        <div className="grid">
          <div><label htmlFor="cls">Class</label>
            <select id="cls" value={f.className} onChange={(e) => { set('className', e.target.value); setParsed(null); }}>{classes.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label htmlFor="term">Term</label>
            <select id="term" value={f.term} onChange={(e) => set('term', e.target.value)}><option value="1">First term</option><option value="2">Second term</option><option value="3">Third term</option></select></div>
          <div><label htmlFor="session">Session</label><input id="session" value={f.session} placeholder="2025/2026" onChange={(e) => set('session', e.target.value)} /></div>
          <div><label htmlFor="open">Days school was open</label><input id="open" type="number" min="0" value={f.daysOpen} onChange={(e) => set('daysOpen', e.target.value)} /></div>
          <div><label htmlFor="next">Next term begins</label><input id="next" value={f.nextTerm} onChange={(e) => set('nextTerm', e.target.value)} /></div>
          <div><label htmlFor="vac">Date of vacation</label><input id="vac" value={f.vacation} onChange={(e) => set('vacation', e.target.value)} /></div>
        </div>
        <p className="muted">{classStudents.length} pupil{classStudents.length === 1 ? '' : 's'} in this class. These details are applied to every pupil in the file.</p>
      </div>

      <h2>2. Download the sheet</h2>
      <div className="card">
        <label htmlFor="subs">Subjects for this class (one per line)</label>
        <textarea id="subs" rows={5} value={f.subjects} onChange={(e) => set('subjects', e.target.value)} placeholder={'English Language\nMathematics\nBiology'} />
        <p className="muted">A pupil who does not take a subject can simply be left empty for it.</p>
        <p><button type="button" onClick={download}>Download CSV sheet</button></p>
        <p className="muted">Open it in Excel, fill in the scores (Test 1 out of 20, Test 2 out of 20, Exam out of 60), and save it as .xlsx or .csv. Leave the ID and name columns as they are.</p>
      </div>

      <h2>3. Upload and check</h2>
      <div className="card">
        <label htmlFor="file">Filled-in sheet (.xlsx or .csv)</label>
        <input id="file" type="file" accept=".xlsx,.csv" onChange={onFile} />
      </div>

      {msg?.error && <p className="error" role="alert">{msg.error}</p>}
      {msg?.ok && (
        <p className="ok" role="status">
          {msg.saved} result{msg.saved === 1 ? '' : 's'} {msg.published ? 'published' : 'saved as drafts'}.
          {!!msg.skipped?.length && ` Skipped because they are already published: ${msg.skipped.join(', ')}. Open them one by one to change them.`}
        </p>
      )}

      {parsed && (
        <>
          {!!parsed.problems.length && (
            <div className="card">
              <strong className="error">{parsed.problems.length} row{parsed.problems.length === 1 ? '' : 's'} need attention and will not be saved:</strong>
              <ul>{parsed.problems.map((p, i) => <li key={i}>{p.line > 1 ? `Row ${p.line}${p.who ? ` (${p.who})` : ''}: ` : ''}{p.issues.join(' ')}</li>)}</ul>
              <p className="muted">Fix them in the file and upload it again, or save the good rows now and add the rest later.</p>
            </div>
          )}
          {!!parsed.entries.length && (
            <>
              <h2>{parsed.entries.length} ready to save</h2>
              <div className="table-wrap">
                <table className="scores">
                  <thead><tr><th>Pupil</th><th>Subjects</th><th>Total</th><th>%</th><th>Grade</th></tr></thead>
                  <tbody>{parsed.entries.map((e) => <tr key={e.studentId}><td>{e.name}</td><td>{e.subjects.length}</td><td>{e.total}/{e.outOf}</td><td>{e.percentage}</td><td>{e.grade}</td></tr>)}</tbody>
                </table>
              </div>
              <p className="row" style={{ justifyContent: 'flex-start' }}>
                <button type="button" disabled={pending} onClick={() => save(false)}>{pending ? 'Saving…' : `Save ${parsed.entries.length} as drafts`}</button>
                <button type="button" disabled={pending} onClick={() => save(true)}>Save and publish</button>
              </p>
              <p className="muted">Drafts are not visible to parents. A draft upload never changes a result that is already published.</p>
            </>
          )}
        </>
      )}
    </div>
  );
}
