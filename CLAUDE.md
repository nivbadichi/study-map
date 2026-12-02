# Study Hub — how to build a course

This repo is a static study site (Hebrew, right-to-left) with one site per university course.
It is served as plain files (GitHub Pages, or `START-HERE.bat` locally). No build step, no packages.

## The rule that matters most

**Every fact on a course site comes from that course's own materials** (slides, exercises,
solutions, past exams, syllabus) in `courses/<slug>/sources/`. Use the lecturer's terms and
notation. Never invent a formula, a date, an exam rule or a grading weight; if the materials do not
say it, leave it out or ask. A short "beyond the exam" note may add outside context, inside an
`ext-box`, clearly marked as not required.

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
5. Fill `glossary.js` with every term the lessons mark as `<span class="term" data-term="slug">`.
6. Add the course to `courses.js` under its semester (newest semester first).
7. `node tools/check.mjs` must end with 0 errors. Then open the pages in a browser.

## Components (all in the template)

| Markup | What it is |
|---|---|
| `section.lesson-block > h2` | a block; its `h2` also feeds the in-page contents on wide screens |
| `aside.callout.callout-key / -note / -warn / -exam` | key idea / note / watch out / important for the exam |
| `div.reveal > button.reveal-btn + div.reveal-body[hidden]` | hidden solution; `div.reveal-step` for steps |
| `div.quiz > p.quiz-q + ul.quiz-opts > li > button` | instant question; exactly one `data-correct="true"`, every option gets `data-feedback` |
| `div.exam > ol.exam-q-list > li.exam-q` | practice exam: `h3.exam-q-title` + `ul.quiz-opts.exam-opts`; graded on submit |
| `span.term[data-term=slug]` | glossary word with a hover definition |
| `figure.video-embed[data-youtube=ID][data-title]` + `figcaption.video-note` | YouTube, poster first; only real video IDs you have checked |
| `figure.pdf-figure > img + figcaption` | a figure from the slides, with page number |
| `details.ext-box > summary` | beyond the exam |
| `p.source-tag` | where the block comes from: file and pages |
| `figure.viz-wrap > div.viz` + `<script src="../viz/x.js">` | interactive visualisation; use the CSS tokens so dark mode works |

Text that is English or code inside Hebrew: wrap it in `<span dir="ltr">`. Code goes in `<pre><code>`.

## Design

Warm cream palette, Heebo, one accent colour per unit (eight, then they repeat), light and dark
themes. All colours are tokens in `assets/style.css`; never hard-code a colour in a lesson or viz.
Change the look in `assets/style.css` only, and it changes for every course at once.
