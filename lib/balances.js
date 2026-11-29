const norm = (s) => String(s ?? '').trim().toLowerCase();
const r2 = (n) => Math.round(n * 100) / 100;

// fee for the pupil's class and term, minus payments the school has confirmed for that pupil, term and session
export function computeBalances({ students, fees, payments, session, term }) {
  const feeFor = new Map(
    fees.filter((f) => Number(f.term) === term && norm(f.session) === norm(session)).map((f) => [norm(f.class_name), Number(f.amount)])
  );
  const paidBy = new Map();
  for (const p of payments) {
    if (p.status === 'confirmed' && Number(p.term) === term && norm(p.session) === norm(session)) {
      paidBy.set(p.student_id, (paidBy.get(p.student_id) ?? 0) + Number(p.amount));
    }
  }
  const rows = [], noFee = [];
  for (const s of students) {
    const fee = feeFor.get(norm(s.class_name));
    if (fee == null) { noFee.push(s); continue; }
    const paid = r2(paidBy.get(s.id) ?? 0);
    rows.push({ ...s, fee, paid, balance: r2(fee - paid) });
  }
  rows.sort((a, b) => b.balance - a.balance || a.full_name.localeCompare(b.full_name));
  const totals = {
    expected: r2(rows.reduce((t, r) => t + r.fee, 0)),
    collected: r2(rows.reduce((t, r) => t + r.paid, 0)),
    outstanding: r2(rows.reduce((t, r) => t + Math.max(r.balance, 0), 0)),
    owing: rows.filter((r) => r.balance > 0).length,
  };
  return { rows, noFee, totals };
}
