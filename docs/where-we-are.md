# Where we are (2026-12-02)

## Done
- Studied the classmate's site (niv1999.github.io/study-hub): plain HTML/CSS/JS, Hebrew RTL, one folder
  per course, each course carrying its own copy of the stylesheet, script and sidebar. No licence on
  their repo, so nothing was copied: this is a fresh build of the same look and features.
- Built the shared design (`assets/style.css`) and engine (`assets/hub.js`), the home page, the starter
  course (`courses/_template`), the checker and the new-course tool, run files (START-HERE.bat, Docker),
  and the guide for adding courses (`CLAUDE.md`). Why one shared engine: `docs/decisions.md`.

## Proven
- `node tools/check.mjs`: 0 errors on the starter course; a deliberately broken copy was flagged
  (wrong id, missing glossary word, quiz with no right answer, broken link, missing script).
- In a browser over a local server: course map, lesson page, quiz, hidden solution, mark-as-done and
  progress, glossary hover and glossary page with search and filter, practice exam with score and best
  score, materials page, home page empty and with cards, dark mode, phone layout with the menu open.

## Not checked yet
- Opening pages by double-click (file://) in a real browser.
- The Docker image was not built (it would download the nginx image).
- The GitHub check workflow has not run (nothing is on GitHub).

## Next
1. The owner gives the first course: its name, semester, and the course files (slides, exercises,
   solutions, exams, syllabus). Then follow `CLAUDE.md` "Adding a course".
2. Ask the owner before putting it on GitHub. GitHub Pages on a free account needs a public repo, and
   the course files in `sources/` would then be public too.
