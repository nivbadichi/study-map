#!/usr/bin/env node
/* Starts a new, empty course from courses/_template.
   Usage:  node tools/new-course.mjs <slug> "<Hebrew title>" ["<English title>"]
   Then fill course.js, glossary.js and topics/, and list it in courses.js. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [slug, title, titleEn = ''] = process.argv.slice(2);

if (!slug || !title || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('Usage: node tools/new-course.mjs <slug: lowercase-with-dashes> "<Hebrew title>" ["<English title>"]');
  process.exit(1);
}
const src = path.join(ROOT, 'courses', '_template');
const dest = path.join(ROOT, 'courses', slug);
if (fs.existsSync(dest)) { console.error(`courses/${slug} already exists.`); process.exit(1); }

fs.cpSync(src, dest, { recursive: true });
for (const f of fs.readdirSync(path.join(dest, 'topics'))) fs.rmSync(path.join(dest, 'topics', f));
fs.writeFileSync(path.join(dest, 'topics', '.gitkeep'), '');

const q = (s) => JSON.stringify(s).replace(/^"|"$/g, '').replace(/'/g, "\\'");
fs.writeFileSync(path.join(dest, 'course.js'), `/* See courses/_template/course.js for what every field means. */
window.COURSE = {
  id: '${slug}',
  title: '${q(title)}',
  titleEn: '${q(titleEn)}',
  subtitle: 'שנקר · הנדסת תוכנה',
  lecturer: '',
  intro: '',
  banner: null,
  units: [],
  resources: []
};
`);
fs.writeFileSync(path.join(dest, 'glossary.js'), `/* See courses/_template/glossary.js for the fields. */
window.COURSE_GLOSSARY = [];
`);
console.log(`Created courses/${slug}. Next: fill course.js, glossary.js and topics/, then add it to courses.js.`);
