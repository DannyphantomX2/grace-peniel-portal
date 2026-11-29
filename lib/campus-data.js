// Stylised campus layout. Facilities and wording come from the school website; positions are illustrative, not a survey.
// x and z are the centre of each place on the ground; w and d are its width and depth; h is the building height.
export const PLACES = [
  { id: 'secondary', name: 'Secondary School', kind: 'building', x: -12, z: -12, w: 20, d: 8, h: 7, color: '#1a3a6e', desc: 'JSS1 to SSS3, with specialist teachers, well-equipped labs and a culture of excellence. Rigorous WAEC, NECO and JAMB preparation.' },
  { id: 'ict', name: 'ICT Lab', kind: 'building', x: 3.5, z: -12, w: 7, d: 6, h: 4.5, color: '#38bdf8', desc: 'A fully equipped computer lab with 40 workstations, where students learn programming, digital literacy and productivity tools.' },
  { id: 'hall', name: 'School Hall', kind: 'building', x: 17, z: -12, w: 14, d: 10, h: 8, color: '#9f1d1d', desc: 'The school hall, with a capacity of 500.' },
  { id: 'primary', name: 'Primary School', kind: 'building', x: -17, z: 3.5, w: 14, d: 7, h: 5, color: '#0284c7', desc: 'Grades 1 to 6: the Nigerian curriculum enriched with British English, coding basics, French and creative arts.' },
  { id: 'science', name: 'Science Lab', kind: 'building', x: -2.5, z: -1, w: 7, d: 6, h: 4.5, color: '#0369a1', desc: 'A fully equipped science laboratory.' },
  { id: 'library', name: 'Digital Library', kind: 'building', x: -3, z: 6.5, w: 6, d: 5, h: 4, color: '#0f766e', desc: 'A digital library of more than 5,000 volumes.' },
  { id: 'dining', name: 'Dining Hall', kind: 'building', x: 12, z: 3, w: 8, d: 6, h: 3.6, color: '#c2410c', desc: 'The dining hall, with a hygienic kitchen.' },
  { id: 'music', name: 'Music Room', kind: 'building', x: 21, z: 2.5, w: 5, d: 5, h: 3.4, color: '#a21caf', desc: 'A music room with piano, drums and more.' },
  { id: 'creche', name: 'Creche & Nursery', kind: 'building', x: -19, z: 15, w: 10, d: 7, h: 3.4, color: '#f59e0b', desc: 'A warm, stimulating environment for ages 6 months to 5 years, with play-based learning, Montessori and phonics.' },
  { id: 'playground', name: 'Playground', kind: 'playground', x: -4, z: 15, w: 12, d: 8, h: 0, color: '#facc15', desc: 'A safe and fun playground.' },
  { id: 'field', name: 'Sports Field', kind: 'field', x: 18, z: 15, w: 20, d: 12, h: 0, color: '#16a34a', desc: 'A multi-purpose sports field for the school\'s sports and athletics, which include football, basketball and track and field.' },
];
