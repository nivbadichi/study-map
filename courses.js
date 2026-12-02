/* =====================================================================
   The list of courses on the home page.
   Adding a course: create courses/<slug>/ (copy courses/_template),
   then add one entry below under its semester. Newest semester first.

   Course entry fields:
     slug     folder name under courses/ (must equal `id` in that course's course.js)
     title    Hebrew name            titleEn  English name (optional)
     icon     one emoji              color    dusty-blue | sage | clay | mustard | plum | teal | rose | slate (optional)
     desc     one or two sentences   chips    short labels, e.g. lecturer and size
     soon     true = shown greyed out, not clickable yet
   ===================================================================== */
window.STUDY_HUB = {
  owner: 'Niv Badichi',
  school: 'שנקר · הנדסת תוכנה',
  semesters: [
    // {
    //   title: 'סמסטר א׳ · תשפ״ז',
    //   courses: [
    //     { slug: 'algorithms', title: 'מבוא לאלגוריתמים', titleEn: 'Introduction to Algorithms', icon: '🧭',
    //       desc: 'גרפים, עצים פורשים, מסלולים קצרים וזרימה ברשתות.', chips: ['מרצה: …', '14 פרקים'] }
    //   ]
    // }
  ]
};
