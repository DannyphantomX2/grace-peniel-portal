// Lower-case and drop accents, so "Chidi" finds "CHIDÍ" and "ola" finds "Ọlá".
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Every word typed must appear somewhere in the entry's text, in any order ("joshua akieh" finds "Akieh Joshua").
export function filterEntries(entries, query) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return entries;
  return entries.filter((e) => { const text = norm(e.text); return words.every((w) => text.includes(w)); });
}
