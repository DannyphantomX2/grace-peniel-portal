'use client';
import { useState } from 'react';
import { filterEntries } from '@/lib/search';

// entries: [{ key, text, node }]. "text" is what the search looks through; "node" is the card that is shown.
export default function SearchableList({ entries, empty = 'Nobody matches that search.' }) {
  const [q, setQ] = useState('');
  const shown = filterEntries(entries, q);
  const searching = q.trim().length > 0;
  return (
    <>
      <div className="card">
        <label htmlFor="list-search">Search</label>
        <input id="list-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Type a name, a class or a parent" />
        <p className="muted" style={{ margin: '8px 0 0' }} aria-live="polite">
          {searching ? `${shown.length} of ${entries.length} shown` : `${entries.length} in total`}
          {searching && <> · <button type="button" className="nc-link" onClick={() => setQ('')}>Clear</button></>}
        </p>
      </div>
      {!shown.length && <p className="muted">{empty}</p>}
      {shown.map((e) => <div key={e.key}>{e.node}</div>)}
    </>
  );
}
