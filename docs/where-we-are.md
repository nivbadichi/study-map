# Where we are (2026-12-02, night)

## Done
- Studied the classmate's site (niv1999.github.io/study-hub): plain HTML/CSS/JS, Hebrew RTL, one folder
  per course, each course carrying its own copy of the stylesheet, script and sidebar. No licence on
  their repo, so nothing was copied: this is a fresh build of the same look and features.
- Built the shared design (`assets/style.css`) and engine (`assets/hub.js`), the home page, the starter
  course (`courses/_template`), the checker and the new-course tool, run files (START-HERE.bat, Docker),
  and the guide for adding courses (`CLAUDE.md`). Why one shared engine: `docs/decisions.md`.
- Redesign, same day ("make it way better"): the "study desk" look (paper with dot grid and grain,
  Frank Ruhl Libre headings, drawn icons instead of emoji, softer callouts without the coloured side
  bar), and new study tools in the engine: search (Ctrl+K or "/"), the course map as a path with
  "next up" and a continue button, "continue where you stopped" on the home page, flashcards from
  the glossary with "I knew it" saved per term, a quiz tally per chapter, a reading-progress line,
  question pips and a score ring in practice exams, a toast and a small burst when a chapter is done,
  a greeting by time of day on the home page. Precedents: learning paths (Duolingo, Brilliant),
  the command menu (shadcn/cmdk, Raycast), flashcards (Anki, Quizlet); ideas only, no code taken.

- Second redesign, same day ("way too simple ... more approachable"): after looking at component
  libraries (Magic UI's demos: the cursor spotlight card, the dock; ideas only, no code taken) and
  real learning products (Duolingo and Brilliant style paths, Codecademy, Khan), the owner picked
  "Highlighter night" from three directions. Navy frame, lime highlighter, bold unit colours,
  Rubik and IBM Plex Sans Hebrew, chunky press buttons, lesson covers in the unit colour, unit
  bands on the map, segmented progress, a week strip of study days, lettered quiz options,
  confetti on finishing a chapter, a highlighter stroke under section titles, and a soft light
  under the mouse on clickable cards. The grain and dot grid are gone. The study-desk look was
  never saved in git, so its only copy is a temporary backup on this computer.

## Proven
- `node tools/check.mjs`: 0 errors on the starter course; a deliberately broken copy was flagged
  (wrong id, missing glossary word, quiz with no right answer, broken link, missing script).
- In a browser over a local server, after the redesign: the course map path with done, next and
  ahead stations (with a temporary six-chapter course, removed after), the lesson header, mark-done
  with the burst and toast, quiz feedback and tally, search with highlighted matches, flashcards
  flip and answer, home page empty and with cards, resume card and overall ring, practice exam
  grading with pips and ring, dark mode, and a phone width (375px) with no sideways scrolling.
  The browser console showed no errors.
- After the second redesign, with a temporary six-chapter course (removed after): course map,
  lesson cover, highlighter stroke, quiz letters and feedback, mark-done with confetti and the
  message, home page with cards, resume and overall progress, the empty home page, flashcards,
  the week strip with three study days, dark mode, and a phone width (375px) with no sideways
  scrolling. No console errors. The checker: 0 errors.

## First real course (2026-12-02): שיטות בגילוי ידע, ד״ר שולה שצמן
- Folder `courses/knowledge-discovery`. Sources: the syllabus, the first-meeting deck (intro-kdd.pdf),
  lectures 2 to 6, the Colab guide. 23 chapters in 7 units, 115 slide pictures (shrunk to 11.4 MB;
  originals were only in a temporary backup), a glossary of 294 terms, and six "coming soon"
  chapters (meetings 8 to 13, from the syllabus) in an eighth unit.
- The owner's order: the course is still running, so each new lecture is added as it comes, and the
  same for future courses. How: `CLAUDE.md`, "A course that is still running". The engine shows
  soon chapters greyed with a clock on the map and in the side menu, and leaves them out of progress.
- The whole site is Hebrew and right-to-left (his order, `CLAUDE.md` "Hebrew everywhere"). The
  glossary keeps the English term from the slides as the headword, with the Hebrew explanation under
  it, so a word seen on a slide can be looked up.
- Slide mistakes keep the slide's value with a warning box beside it; the site's own worked answers are
  marked "פתרון מוצע, לא מהשקפים" (never first person: no "ours" anywhere on the site, his ruling 2026-12-03). Guest lecturers are named in the source tags.
- Grading: the owner ruled on 2026-12-02 that the syllabus is current (exam 40%, exercises 40%,
  project 20%, pass with 60). The first-meeting slide's other split was removed from the banner.
- Left out: the YouTube link on intro-kdd.pdf p59 (its last character could not be read).
- Proven in a browser over a local server: the course map with the soon unit and the banner note,
  chapter pages (pictures load and stay sharp, quizzes answer, hover terms, h3 subheadings), the
  glossary, the home page card, dark mode, a 375px phone width with no sideways scrolling, no
  console errors. The checker: 0 errors, 0 warnings. Every picture path in the chapters exists.
- Not proven: every one of the 23 chapters opened by hand (three were); the facts in each chapter
  against the slides were checked by the writers only.

## Home page redesign and going public (2026-12-02)
- His words: "drop the search bar, and the global progress bar, a progress bar is individual for each
  course". The home page has no search and no all-courses progress. Each course card carries its own
  progress (percent on the colour field, chapters done, one segment per chapter) and its own
  "continue where you stopped" (kept per course in the browser). A semester with one course shows one
  wide card. `courses.js` gives each course `chapters:` so the card shows progress before the course
  is opened; the checker fails if it disagrees with `course.js`. Search inside a course is kept.
- Precedents: Coursera's "My learning" and Khan Academy's course list (a progress bar and a "continue"
  per course, no total); ideas only.
- Published on his word ("public give it a diffrent name, and give credits ... to the user that
  invented the OG studyhub"; hosting: "which ever doesnt cost money"): public repo
  https://github.com/nivbadichi/study-map, served free by GitHub Pages at
  https://nivbadichi.github.io/study-map/. The course files in `sources/` are public with it; he
  chose that knowingly. Credit to niv1999 in the home footer and the README.
- Proven: the home page in a browser at desktop, phone (375px) and dark mode, the card's link and its
  continue button go to the right pages, no console errors, the checker 0 errors.

## Made for sharing (2026-12-02)
- His words: "the site is built for me personally ... when I send it to people it becomes less good;
  make it more global." The home page no longer greets him by name or says "my": the title is
  "מפת לימוד", a time-of-day greeting with no name, a line saying it is free, needs no sign-up and
  keeps progress only in the visitor's browser. Added a tab icon on every page and a link preview
  (title, description and a 1200x630 picture) for the home page and the course map, so a link sent
  in WhatsApp or similar shows a proper card. The picture was drawn with headless Chrome from a
  one-off page kept in the session scratchpad.
- Proven: in a browser at desktop and phone width, no name anywhere on the home page, the icon on
  the home and a chapter page, no console errors, the checker 0 errors. Not proven: how WhatsApp
  itself draws the preview (it caches and was not tried).

## Second course (2026-12-02): תכנות מערכות, יצחק נודלר
- Folder `courses/system-programming`. Sources: the syllabus, lectures 1 to 4 and the processor-modes
  deck (the lecturer's files were 1, 3, 4, 5; renumbered 1-4 on 2026-12-03 by the owner's wish for no gaps). 11 chapters in 4 units, 34 slide pictures, a glossary of 129 terms,
  and 11 "coming soon" chapters (from the syllabus, shown without meeting numbers). The lecturer's order does
  not follow the syllabus numbering; the header of `course.js` explains the mapping.
- Grading on the banner from the syllabus: exam 90%, homework 10%, pass with 60 on the exam and 60 overall.
- Slide problems kept with a warning box beside them: the mode-bit typo and the opposite convention in the
  modes deck, the Intel/ARM ring names on lecture 1 p10, blocks 9217/9218 disagreeing between two slides,
  the journaling order, the inode-bitmap size, the missing "part 1" in lecture 4.
- Engine fix found while checking (both courses): a quiz question, a quiz option or a source line that mixed
  Hebrew with English code could not wrap, so on a phone the page scrolled sideways. The engine now puts
  their content in one span (`wrapInner` in `hub.js`), and long strings without spaces break. Before: 10 of
  11 chapters here and 12 of 23 in the first course scrolled sideways at 375px; after: none of 39 pages.
- Proven over a local server: the checker 0 errors 0 warnings; every chapter's pictures load (fetched, all
  found); quiz answers and feedback; the course map, the glossary, the home page with two cards; dark mode;
  375px phone width with no sideways scroll on all 39 pages; no console errors.
- Not proven: every chapter read by hand in the browser (four were looked at); the facts were checked against
  the slides by the writers (three per page).

## Third course (2026-12-02, late evening)
- `courses/algorithm-design/`: "שיטות בתכנון אלגוריתמים" (Methods in Algorithm Design, Prof. Avivit Levy).
  18 chapters in three units from four English decks (approximation algorithms; LP-based approximation;
  finding similar items, parts 1 and 2), plus 4 soon chapters for meetings 7-14 from the syllabus.
  70 slide figures, 80 glossary terms, 6-8 quiz questions per chapter. Card on the home page (sage, "א").
- Homework (two graded sheets, 10% of the grade): each question is shown in its chapter as a "מתרגיל הבית"
  note with no solution or hint, because the site is public. The sheets themselves are on the resources page.
- Slide problems kept with a warning box beside them, among them: H(m) written "= ln m + 1" where it is ≤;
  an upside-down ratio in the subset-sum trimming proof; pseudocode mixing sets and elements in the dual-fitting
  greedy (a corrected version follows, labelled ours); "with high probability" before only ≥ 1/2 is shown;
  "number" for "fraction" and "column" for "row" in the minhash deck; a wrong probability (θ/π for the
  same-side case) in the cosine-distance proof; cosine similarity written 1 − d instead of 1 − d/π.
- Proven over a local server: the checker 0 errors 0 warnings; all 18 chapters at 375px with no sideways
  scroll; all 70 figures load; a quiz answered; the course map, the glossary (80 terms), the resources page
  with the two homework sheets, the home page with three cards, dark mode; no console errors.
- Not proven: every chapter read by hand (two were looked at); the facts were checked against the slides by
  the writers (three per page). Formulas inside code blocks use plain-text notation (Σ_{x∈S}), as on a slide.

## Fourth course, quizzes that test understanding, hands-on examples (2026-12-02, night)
- `courses/security-engineering/`: "הנדסת אבטחה" (Security Engineering, Dr. Eran Kaufman), 86 chapters: 78 lesson
  chapters from the lecture decks, then a unit "מבחני תרגול": the two 2024 exams and the sample exam (all
  practice exams, the owner's word), questions by topic, a map of what the exams ask most, and three practice
  exams written for the site at easy, medium and hard level (the classmate's site does the same). Graded homework is
  shown as the task only, never solved; no exploit code, shellcode or payloads anywhere.
- The owner's rule (2026-12-02): the questions at the end of each chapter test understanding, never memory
  (a new case to predict, explain, spot a flaw, choose or compute). All four courses were rewritten to it,
  retro. The rule is in `CLAUDE.md`, step 4. 1003 questions on 140 pages, each with one right answer and an
  explanation on every option.
- The owner's wish (2026-12-02): hands-on examples inside the chapters, like the classmate's site, retro too.
  56 examples across the four courses, about one chapter in two or three, each built on the lecture's own
  example, with a reset to it: `courses/<course>/viz/<NN>-name.js` in the page's `figure.viz-wrap` slot, plain
  JS, the site's colours only (dark mode works by itself), keyboard and touch, short motion that respects
  reduced motion. Shared styles for them in `assets/style.css` (the `.viz-*` rules). Chapters with a homework
  box got no example that performs the homework.
- Proven over a local server, headless Edge at 375px in light, and in dark with reduced motion: 143 pages
  each, every example's controls pressed (640 presses), no console errors, no failed requests, no broken
  images, no sideways scroll, example buttons at least 40px tall; the home page shows four cards; the checker
  0 errors 0 warnings. Fixed on the way: long web addresses in exam answers now wrap; example table headers
  and the main example button are readable in dark mode.
- Not proven: a real phone; every example read by a person (the builders tried each one in a browser).

## Not checked yet
- Opening pages by double-click (file://) in a real browser.
- The Docker image was not built (it would download the nginx image).
- A real phone (only a phone-sized window was tried); Safari.

## Next
1. When lecture 7 or later arrives: follow `CLAUDE.md` "A course that is still running" (turn the
   matching soon chapter into a real one; never rename a chapter id), update `chapters:` in
   `courses.js`, run the checker, commit and push (the push publishes the site).
2. A new course: follow `CLAUDE.md` "Adding a course".

## Practice exams for the other three courses, and this year's syllabus (2026-12-03)
- The owner's answers of 2026-12-03 applied: every course banner and syllabus link says תשפ״ז; the security
  malware unit stays after the secure-code and OS units it builds on (the reason is in its course.js header);
  2024 exam B, question 3 shows the file's answer as a Hebrew summary; chapters 50 and 52 carry the
  "מתרגיל הבית" note pointing to chapter 53, unsolved.
- Knowledge Discovery (24-26), Algorithm Design (19-21) and System Programming (12-14) each have a unit
  "מבחני תרגול": easy, medium and hard, 4 open questions with solutions behind a button and 8 quiz items
  each, built only from the chapters taught so far. These courses published no sample exam, so block 1 says
  the structure is the site's own (no points, no "3 of 4"). When lectures are added, the exams can grow.
- Written by one writer per course and checked by a second reader per course against the chapters and
  slides; every fault found (no wrong numbers; wording, near-copies of chapter quizzes, one question too
  close to Algorithm Design homework 2) was fixed. Proven: tools/check.mjs 0/0; every "block N" link points
  at a real block (218 links); all 152 pages per theme at 375px, light and dark, no errors; every solution
  opens on all nine pages. Not proven: every slide picture compared by hand.

## The site's name is now מרקר (2026-12-03)
- His words: "can we change the name of the app to be a little more diffrent then niv1999's one?"; from four
  offered names he picked "Marker is nice". The visible name "מפת לימוד" became "מרקר" in the home title,
  heading and link preview, in each course map's title and link preview, in the README and CLAUDE.md headings,
  and in the link-preview picture (redrawn from the same page, only the name changed). The web address stays
  study-map so links already shared keep working; "מפת לימוד" stays where it names the per-course map feature.
  The credit to niv1999 is unchanged.
- Proven: tools/check.mjs 0/0; all 152 pages per theme at 375px, light and dark, no errors; the home page and
  its tab title show מרקר in a browser.

## The address now matches the name (2026-12-05)
- His words: "change the repo also so the URL matches the new name". The repository is now
  https://github.com/nivbadichi/marker and the site is served at https://nivbadichi.github.io/marker/.
  The link-preview addresses on the home page and the four course maps, the README and CLAUDE.md point there.
  GitHub forwards the old repository address, but the old site address (github.io/study-map) no longer serves
  the site, so links shared before this date stop working.
