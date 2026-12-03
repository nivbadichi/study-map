#!/usr/bin/env node
/* Checks every course for the mistakes that break pages quietly.
   Run from the repo root:  node tools/check.mjs
   Exit code 1 when anything is wrong, so it can gate a commit or CI. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

function loadScript(file, globalName) {
  const window = {};
  try {
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file });
  } catch (e) {
    err(rel(file), `does not run: ${e.message}`);
    return null;
  }
  return window[globalName] ?? null;
}

/* every local href/src in an HTML file must point at a file that exists */
function checkLinks(file, html) {
  const re = /\b(?:href|src)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(html))) {
    const url = m[1].trim();
    if (!url || /^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(url)) continue;
    const clean = decodeURIComponent(url.split('#')[0].split('?')[0]);
    if (!clean) continue;
    const target = path.resolve(path.dirname(file), clean);
    if (!fs.existsSync(target)) err(rel(file), `link to a missing file: ${url}`);
  }
}

/* The site speaks as a professional study guide, never in the first person:
   the word "ours" (שלנו / משלנו) may not appear anywhere (owner's ruling 2026-12-03).
   Other words that only contain the letters, such as לנושא or רשלנות, are fine. */
/* Rule 16 (2026-12-03): no writer in the text at all. "We" pronouns and the common
   first-person plural verbs are refused; a source that says "we" may be quoted inside
   quotation marks on the same line. The writing standard is in the notebook:
   system/design/professional-writing.md. */
const WE_WORDS = [
  'אנחנו', 'אנו', 'משלנו', 'אותנו', 'בעצמנו', 'לעצמנו', 'בשבילנו', 'איתנו', 'אצלנו', 'בשליטתנו',
  'ראינו', 'הראינו', 'למדנו', 'כתבנו', 'בנינו', 'חישבנו', 'קיבלנו', 'מצאנו', 'הוספנו', 'פגשנו',
  'תיקנו', 'עבדנו', 'ספרנו', 'בחרנו', 'הגדרנו', 'הוכחנו', 'בדקנו', 'השתמשנו', 'נפטרנו', 'עשינו',
  'הכרנו', 'הזכרנו', 'הסברנו', 'תיארנו', 'סיכמנו', 'דיברנו', 'עסקנו', 'שאלנו', 'ביקשנו',
  'נלמד', 'נגדיר', 'ניקח', 'נניח', 'נבין', 'נסביר', 'נבדוק', 'נסתכל', 'נתחיל', 'נשתמש', 'נסכם',
  'לנו', 'עלינו', 'יכולנו', 'עברנו', 'רצנו', 'החלפנו', 'הפעלנו', 'הוצאנו', 'ניסינו', 'הגענו', 'הנחנו', 'שכחנו',
  'נתקין', 'נלך', 'נעקוב', 'נכיר', 'נפגוש', 'נסמן', 'נריץ', 'נצטרך', 'נפעיל', 'נוכל', 'נזכור', 'נציין',
  'נאכוף', 'נוותר', 'נעסוק', 'נמשיך', 'נקליד', 'ננסה', 'נחזור', 'נעביר', 'נכתוב', 'נוסיף',
];
const WE_RE = new RegExp(`(?<![\\u05d0-\\u05ea])(?:[ושכהבל]|כש|וכש|שכ)?(?:${['שלנו', ...WE_WORDS].join('|')})(?![\\u05d0-\\u05ea])|בואו נ[\\u05d0-\\u05ea]+`, 'g');
function checkNoFirstPerson(file, text) {
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(WE_RE)) {
      const before = line.slice(0, m.index).replace(/<[^>]+>/g, '');
      const quotes = (before.match(/["״“”]/g) || []).length;
      if (quotes % 2 === 1) continue;                     // inside a quotation: the source's own words
      const at = line.slice(Math.max(0, m.index - 30), m.index + 25).replace(/<[^>]+>|\s+/g, ' ').trim();
      err(`${rel(file)}:${i + 1}`, `writes in first person ("${m[0]}"): "…${at}…". Rewrite with no writer in the text (e.g. "הפרק מסביר", "מחשבים", "פתרון מוצע")`);
    }
  });
}

/* Owner's order 2026-12-03: nothing from outside the course. An extension box must name the course
   file it comes from (data-source), and phrases that announce outside knowledge are refused. */
const OUTSIDE_RE = /ידע כללי(?![\u05d0-\u05ea])|ההסבר המקובל|בשימוש המקובל|בשימוש מקובל|השם הוא תוספת|בספרות ידוע|בספרות קוראים|לא מופיע בשקפים, אבל|מחוץ לקורס|מעבר לקורס/g;
function checkOutside(file, html) {
  for (const m of html.matchAll(/<details class="ext-box"([^>]*)>/g)) {
    if (!/data-source="[^"]+"/.test(m[1])) err(`${rel(file)}:${html.slice(0, m.index).split('\n').length}`, 'extension box without data-source: only material from the course files may appear (owner\'s order 2026-12-03)');
  }
  const lines = html.split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(OUTSIDE_RE)) err(`${rel(file)}:${i + 1}`, `material from outside the course ("${m[0]}"): remove it; only the course files are a source`);
  });
}

function checkQuizzes(file, html) {
  const blocks = html.split(/class="(?:quiz|exam-q)"/).slice(1);
  blocks.forEach((b, i) => {
    const end = b.search(/<\/ul>/);
    const part = end === -1 ? b : b.slice(0, end);
    const n = (part.match(/data-correct="true"/g) || []).length;
    if (n !== 1) err(rel(file), `question ${i + 1} has ${n} correct answers (needs exactly 1)`);
  });
}

/* ---------- home page registry ---------- */
const hub = loadScript(path.join(ROOT, 'courses.js'), 'STUDY_HUB');
const listed = new Set();
const listedChapters = new Map();   // slug -> the "chapters" number in courses.js (optional)
if (!hub) err('courses.js', 'window.STUDY_HUB is missing');
else {
  for (const sem of hub.semesters || []) {
    for (const c of sem.courses || []) {
      if (listed.has(c.slug)) err('courses.js', `course "${c.slug}" is listed twice`);
      listed.add(c.slug);
      listedChapters.set(c.slug, c.chapters);
      if (!fs.existsSync(path.join(ROOT, 'courses', c.slug, 'course.js'))) err('courses.js', `course "${c.slug}" has no folder courses/${c.slug}/`);
    }
  }
}
checkLinks(path.join(ROOT, 'index.html'), fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));

/* ---------- each course ---------- */
const coursesDir = path.join(ROOT, 'courses');
const folders = fs.readdirSync(coursesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

for (const slug of folders) {
  const dir = path.join(coursesDir, slug);
  const where = `courses/${slug}`;
  if (!slug.startsWith('_') && !listed.has(slug)) warn(where, 'not listed in courses.js, so it does not show on the home page');

  const course = loadScript(path.join(dir, 'course.js'), 'COURSE');
  if (!course) { err(where, 'course.js is missing or does not set window.COURSE'); continue; }
  if (course.id !== slug) err(`${where}/course.js`, `id is "${course.id}" but the folder is "${slug}"`);
  if (!course.title) err(`${where}/course.js`, 'title is empty');

  for (const page of ['index.html', 'glossary.html', 'resources.html']) {
    const f = path.join(dir, page);
    if (!fs.existsSync(f)) err(where, `${page} is missing`);
    else checkLinks(f, fs.readFileSync(f, 'utf8'));
  }

  const moduleIds = new Set();
  for (const u of course.units || []) {
    if (!u.title) err(`${where}/course.js`, 'a unit has no title');
    for (const m of u.modules || []) {
      if (m.soon) {   // a lecture not given yet: needs a title, has no page
        if (!m.title) err(`${where}/course.js`, 'a "soon" module is missing its title');
        if (m.id && fs.existsSync(path.join(dir, 'topics', `${m.id}.html`)))
          warn(`${where}/course.js`, `"${m.id}" is marked soon but its page exists: remove soon: true`);
        continue;
      }
      if (!m.id || !m.title) { err(`${where}/course.js`, 'a module is missing id or title'); continue; }
      if (moduleIds.has(m.id)) err(`${where}/course.js`, `module id "${m.id}" is used twice`);
      moduleIds.add(m.id);
    }
  }
  const said = listedChapters.get(slug);
  if (said != null && said !== moduleIds.size)
    err('courses.js', `"${slug}" says chapters: ${said}, but its course.js has ${moduleIds.size} chapters (not counting "soon" ones)`);

  const glossary = fs.existsSync(path.join(dir, 'glossary.js')) ? loadScript(path.join(dir, 'glossary.js'), 'COURSE_GLOSSARY') : [];
  const slugs = new Set();
  for (const g of glossary || []) {
    if (!g.slug || !g.term || !g.he) err(`${where}/glossary.js`, `a term is missing slug, term or he: ${JSON.stringify(g).slice(0, 80)}`);
    if (slugs.has(g.slug)) err(`${where}/glossary.js`, `slug "${g.slug}" is used twice`);
    slugs.add(g.slug);
    if (g.module && !moduleIds.has(g.module)) err(`${where}/glossary.js`, `term "${g.slug}" points at unknown module "${g.module}"`);
  }

  for (const id of moduleIds) {
    const f = path.join(dir, 'topics', `${id}.html`);
    if (!fs.existsSync(f)) { err(where, `module "${id}" has no page topics/${id}.html`); continue; }
    const html = fs.readFileSync(f, 'utf8');
    if (!html.includes(`data-module="${id}"`)) err(rel(f), `body must carry data-module="${id}"`);
    if (!html.includes('data-page="lesson"')) err(rel(f), 'body must carry data-page="lesson"');
    for (const s of ['../course.js', '../glossary.js', '../../../assets/hub.js']) {
      if (!html.includes(`src="${s}"`)) err(rel(f), `missing <script src="${s}">`);
    }
    for (const t of html.matchAll(/data-term="([^"]+)"/g)) {
      if (!slugs.has(t[1])) err(rel(f), `glossary word "${t[1]}" is not in glossary.js`);
    }
    checkLinks(f, html);
    checkQuizzes(f, html);
    checkOutside(f, html);
  }

  const topicsDir = path.join(dir, 'topics');
  if (fs.existsSync(topicsDir)) {
    for (const f of fs.readdirSync(topicsDir).filter((n) => n.endsWith('.html'))) {
      if (!moduleIds.has(f.replace(/\.html$/, ''))) warn(`${where}/topics/${f}`, 'page is not listed in course.js, so nothing links to it');
    }
  }

  for (const g of course.resources || []) {
    for (const it of g.items || []) {
      if (!fs.existsSync(path.join(dir, 'sources', it.file))) err(`${where}/course.js`, `material "${it.file}" is not in sources/`);
    }
  }
}

/* ---------- no first person anywhere a reader sees ---------- */
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'tools' || e.name === 'docs') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|js|json)$/.test(e.name)) checkNoFirstPerson(p, fs.readFileSync(p, 'utf8'));
  }
})(ROOT);

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(`\n${folders.length} course folder(s) checked: ${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
