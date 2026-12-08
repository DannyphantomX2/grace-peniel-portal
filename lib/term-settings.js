const norm = (s) => String(s ?? '').trim().toLowerCase();
const blank = (v) => v === '' || v == null;

export const findSettings = (list, session, term) =>
  (list ?? []).find((t) => Number(t.term) === Number(term) && norm(t.session) === norm(session)) ?? null;

// fills only the boxes that are still empty, so anything already typed is never overwritten
export function fillBlanks(values, s, daysKey = 'daysOpen') {
  if (!s) return values;
  return {
    ...values,
    [daysKey]: blank(values[daysKey]) && s.days_open != null ? String(s.days_open) : values[daysKey],
    nextTerm: blank(values.nextTerm) && s.next_term_begins ? s.next_term_begins : values.nextTerm,
    vacation: blank(values.vacation) && s.vacation_date ? s.vacation_date : values.vacation,
  };
}
