/* =====================================================================
   One course = this file + its pages. The engine builds the sidebar,
   the course map, the lesson headers, previous/next and the materials
   page from what is written here, so nothing is copied between pages.

   id        must equal the folder name (also the key for saved progress)
   units     in order; each module needs a page at topics/<module id>.html
   module:   id, title, short (sidebar name), desc (course map line),
             minutes, sources (file names shown on the lesson header)
   resources files in sources/, grouped for the materials page
   ===================================================================== */
window.COURSE = {
  id: '_template',
  title: 'קורס לדוגמה',
  titleEn: 'Example course',
  subtitle: 'שנקר · הנדסת תוכנה',
  lecturer: '',
  intro: '<p>זה קורס לדוגמה שמראה את כל חלקי האתר. כל קורס חדש מתחיל כהעתק של התיקייה הזו.</p>',

  banner: {
    icon: '📋',
    title: 'הרכב הציון ומבנה המבחן',
    html: '<p>כאן נכתוב את הרכב הציון ואת מבנה המבחן, לפי הסילבוס של הקורס.</p>'
  },

  units: [
    {
      title: 'מבנה האתר',
      modules: [
        { id: '01-how-a-lesson-works', title: 'איך בנוי פרק באתר', short: 'איך בנוי פרק',
          desc: 'כל רכיבי הלימוד בעמוד אחד: הסברים, הדגשות, פתרונות נסתרים ושאלות', minutes: 10, sources: [] }
      ]
    },
    {
      title: 'הכנה למבחן',
      modules: [
        { id: '02-practice-exam', title: 'מבחן תרגול לדוגמה', short: 'מבחן תרגול',
          desc: 'עונים על הכול, מגישים בסוף ומקבלים ציון והסבר לכל שאלה', minutes: 5, sources: [] }
      ]
    }
  ],

  resources: [
    // { group: 'הרצאות', items: [ { title: 'הרצאה 1 — מבוא', file: '01-intro.pdf', pages: 40 } ] }
  ]
};
