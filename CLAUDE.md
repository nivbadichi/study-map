# Marker (מרקר) — how to build a course

Live at https://nivbadichi.github.io/study-map/ (GitHub Pages from `main`; a push publishes).
Idea and inspiration: the study-hub site by niv1999 (https://niv1999.github.io/study-hub/); keep the
credit in the home page footer and the README.

The site is shared with other students (the owner's word, 2026-12-02: "when I send it to people it
becomes less good, make it more global"). Nothing a visitor sees is written for one person: no
name in the greeting, no "my courses". Progress lives in each visitor's own browser. The home page
and each course map carry a link preview (title, description, `assets/share.png`); a new course's
`index.html` gets the same tags. `assets/icon.svg` is the tab icon on every page (the engine adds it).

This repo is a static study site (Hebrew, right-to-left) with one site per university course.
It is served as plain files (GitHub Pages, or `START-HERE.bat` locally). No build step, no packages.

## Hebrew everywhere (the owner's order, 2026-12-02)

Everything a reader sees is Hebrew and right-to-left, like the classmate's site it is modelled on:
headings, chapters, quizzes, glossary definitions, buttons. The slides are mostly in English, so
explain in Hebrew and give the lecturer's English term once in brackets, e.g. אנטרופיה (Entropy),
wrapped in `<span dir="ltr">`. Only code, formulas and file names stay in English. `titleEn` in
course.js is kept for search only and is not shown.

## The rule that matters most

**Every fact on a course site comes from that course's own materials** (slides, exercises,
solutions, past exams, syllabus) in `courses/<slug>/sources/`. Use the lecturer's terms and
notation. Never invent a formula, a date, an exam rule or a grading weight; if the materials do not
say it, leave it out or ask. **Nothing from outside the course, ever**: no outside topic, name,
definition, defence or "commonly known" explanation (owner's order 2026-12-03, after 75 outside
boxes were removed). An `ext-box` is only for extra material that is itself in the course files,
and must carry `data-source` naming where (e.g. `data-source="lecture"`); `tools/check.mjs` refuses
one without it, and refuses the outside-knowledge phrases listed there.

## Layout

```
index.html, courses.js        home page + the list of courses on it
assets/style.css, hub.js      the shared design and engine (never copied into a course)
courses/<slug>/
  course.js                   units, modules, grading banner, materials list
  glossary.js                 the course's terms
  index.html                  course map        (shell; the engine fills it)
  glossary.html               glossary          (shell)
  resources.html              course materials  (shell)
  topics/<module-id>.html     one page per module: content only
  sources/                    the lecturer's files (PDF, slides, exams)
  figures/                    images cut from the slides (figures/<module-id>/name.png)
  viz/                        optional interactive scripts for this course
tools/check.mjs               run before every commit: node tools/check.mjs
tools/new-course.mjs          starts an empty course from courses/_template
```

The engine builds the sidebar, lesson header (unit chip, title, time, sources, "mark as done"),
previous/next, course map, glossary page and materials page from `course.js` and `glossary.js`.
A lesson page holds only its `<section class="lesson-block">` blocks.
`courses/_template/` shows every component working; copy markup from there.

## Adding a course, step by step

1. `node tools/new-course.mjs <slug> "<Hebrew title>" "<English title>"`
2. Put the materials in `courses/<slug>/sources/` (short, lowercase, dashed file names).
3. Read all of them. Plan units and modules in the order the course teaches them; one module per
   lecture topic, then an exam-prep unit (real past exams with solutions, then practice exams in
   the real exam's format). Fill `course.js`: modules, minutes, sources, the grading banner from
   the syllabus, and the `resources` list.
4. Write each `topics/<module-id>.html` (copy the head and the three script tags from the template).
   A good module: an intuition block first, then one block per idea, worked examples from the
   exercises with the solution behind a `reveal`, a `callout-exam` where the lecturer stressed
   something, slide figures where a picture explains better, and 6–8 quiz questions at the end.
   **The quiz tests understanding, never memory** (the owner, 2026-12-02: "השאלות ... הן שאלות של זיכרון,
   לא שאלות של הבנת החומר"). Every question puts the idea to work on a case the page did not show:
   predict what happens, explain why it works or fails, spot the flaw, pick the fit for a scenario,
   compare two mechanisms, or compute with the page's method on new numbers. Never ask for a name, a
   year, a number, a list or "what does slide N say". Wrong options are the mistakes a student who
   half-understood would make, and each option's feedback explains the reasoning, not just the fact.
   Everything needed to answer is still taught on the page (no outside facts).
5. Fill `glossary.js` with every term the lessons mark as `<span class="term" data-term="slug">`.
6. Add the course to `courses.js` under its semester (newest semester first), with `chapters:` set
   to the number of real (not "soon") chapters, so its card shows progress before it is first
   opened. The checker fails if that number and `course.js` disagree; update it with each lecture.
7. `node tools/check.mjs` must end with 0 errors. Then open the pages in a browser.

## A course that is still running

Most courses are added while the semester is on. Lay out the whole course from day one:

- Every syllabus meeting not taught yet is a chapter with `soon: true` (and `when: 'מפגש 8'`) and the
  syllabus wording as `desc`. It needs no `id` and no page. The engine shows it on the course map and in
  the side menu as "בקרוב" (an outline, not clickable) and leaves it out of progress, search and
  previous/next. Never write content for it from outside knowledge.
- When the owner sends a new lecture: copy it to `sources/` (`lecture-NN.pdf`), read all of it, then turn
  its `soon` chapter(s) into real ones (give each an `id`, remove `soon`, write `topics/<id>.html`), add
  its terms to `glossary.js` and the file to `resources`. A lecture that covers more or less than the
  syllabus said gets the chapters it really teaches; move or rename the `soon` ones to match.
- New material for a chapter that already exists (exercise solutions, a past exam, a recording) goes
  into that chapter or the exam-prep unit; never change a fact without the new file saying so.
- Saved progress is kept by chapter `id`, so never rename an `id` once a chapter is published.
- `node tools/check.mjs` warns when a `soon` chapter already has a page (forgot to remove `soon`).

## Components (all in the template)

| Markup | What it is |
|---|---|
| `section.lesson-block > h2` | a block; its `h2` also feeds the in-page contents on wide screens |
| `aside.callout.callout-key / -note / -warn / -exam` | key idea / note / watch out / important for the exam; the engine adds the label and icon, so do not write "רעיון מרכזי:" in the text |
| `div.reveal > button.reveal-btn + div.reveal-body[hidden]` | hidden solution; `div.reveal-step` for steps |
| `div.quiz > p.quiz-q + ul.quiz-opts > li > button` | instant question; exactly one `data-correct="true"`, every option gets `data-feedback` |
| `div.exam > ol.exam-q-list > li.exam-q` | practice exam: `h3.exam-q-title` + `ul.quiz-opts.exam-opts`; graded on submit |
| `span.term[data-term=slug]` | glossary word with a hover definition |
| `figure.video-embed[data-youtube=ID][data-title]` + `figcaption.video-note` | YouTube, poster first; only real video IDs you have checked |
| `figure.pdf-figure > img + figcaption` | a figure from the slides, with page number |
| `details.ext-box[data-source] > summary` | extra material from the course files only, not required for the exam |
| `p.source-tag` | where the block comes from: file and pages |
| `figure.viz-wrap > div.viz` + `<script src="../viz/x.js">` | interactive visualisation; use the CSS tokens so dark mode works |

Text that is English or code inside Hebrew: wrap it in `<span dir="ltr">`. Code goes in `<pre><code>`.

## Design

"Highlighter night" (chosen by the owner on 2026-12-02): a dark navy frame (the side menu, the
course and home heroes, flashcard fronts) around pale blue pages; a lime highlighter that marks
what matters (where you are in the menu, key words, section titles, right answers, the main
button); one bold colour per unit (eight, then they repeat) used as full colour fields: the
lesson cover, the unit bands on the map, the course card covers. Rubik for headings, IBM Plex
Sans Hebrew for text, JetBrains Mono for code and terms. Drawn line icons, no emoji in the
interface. Main buttons are "chunky": a darker edge underneath that you press into. All colours
are tokens in `assets/style.css`; never hard-code a colour in a lesson or viz. Change the look in
`assets/style.css` only (the fonts load from there too), and it changes for every course at once.

The engine also gives every course, with no work per course: search over chapters, terms and
pages inside the course (Ctrl+K or "/"; the home page has no search, the owner's call of
2026-12-02), the course map as a path with "next up", progress as one segment per chapter in its
unit colour, "continue where you stopped" on the map. The home page has no overall progress:
progress belongs to each course, so each course card carries its own (percent, chapters done,
segments) and its own "continue where you stopped"; a semester with one course shows one wide
card. A week
strip of the days you studied (kept in the browser), flashcards built from `glossary.js`,
lettered quiz options (א ב ג ד) with a running tally, a reading-progress line, question pips in
practice exams, and confetti with a short message when a chapter is finished. Motion follows one
rule: nothing animates on keyboard actions; the highlighter stroke under a section title the
first time you reach it, the flashcard flip and the confetti are the moments that move; clickable
cards light up softly under the mouse; everything respects reduced motion.
