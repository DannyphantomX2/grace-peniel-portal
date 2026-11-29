// Scale copied from the school's report sheet template.
export const SCALE = [
  [90, 'A+', 'Outstanding'],
  [80, 'A', 'Excellent'],
  [70, 'B', 'Very Good'],
  [60, 'C', 'Good'],
  [50, 'D', 'Average'],
  [0, 'E', 'B. Average'],
];
export const LIMITS = { test1: 20, test2: 20, exam: 60 };

export function gradeFor(score) {
  const [, grade, remark] = SCALE.find(([min]) => score >= min) ?? SCALE[SCALE.length - 1];
  return { grade, remark };
}

// Returns an error message, or null if the scores are valid.
export function checkScores(s) {
  for (const [key, max] of Object.entries(LIMITS)) {
    const v = Number(s[key]);
    if (Number.isNaN(v) || v < 0 || v > max) return `${s.name}: ${key} must be between 0 and ${max}`;
  }
  return null;
}

export function computeSheet(subjects) {
  const rows = subjects.map((s) => {
    const total = Number(s.test1) + Number(s.test2) + Number(s.exam);
    return { ...s, total, ...gradeFor(total) };
  });
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  const outOf = rows.length * 100;
  const percentage = outOf ? Math.round((total / outOf) * 1000) / 10 : 0;
  return { rows, total, outOf, percentage, ...gradeFor(percentage) };
}
