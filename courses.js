/* =====================================================================
   The list of courses on the home page.
   Adding a course: create courses/<slug>/ (copy courses/_template),
   then add one entry below under its semester. Newest semester first.

   Course entry fields:
     slug     folder name under courses/ (must equal `id` in that course's course.js)
     title    Hebrew name            titleEn  English name (optional)
     mark     one letter on the card (optional; default: the title's first letter)
     color    the cover colour (optional): dusty-blue = blue, clay = coral, sage = mint,
              mustard = amber, rose = pink, plum = violet, teal = sky, slate = steel
     desc     one or two sentences   chips    short labels, e.g. lecturer and size
     soon     true = shown greyed out, not clickable yet
     chapters how many chapters the course has now (not the "soon" ones), so the card can show
              its own progress before the course was first opened; the checker keeps it honest
   ===================================================================== */
window.STUDY_HUB = {
  school: 'שנקר · הנדסת תוכנה',
  semesters: [
    {
      title: 'שנה ג׳ · סמסטר א׳ · תשפ״ז',
      courses: [
        { slug: 'knowledge-discovery', title: 'שיטות בגילוי ידע', titleEn: 'Methods of Knowledge Discovery',
          mark: 'ג', color: 'dusty-blue', chapters: 23,
          desc: 'תהליך ה-KDD, עצי החלטה, הערכת מודלים, אשכולות, ייצוג ידע, טקסט ותמונה, רשתות נוירונים, רשתות חברתיות ואבטחת סייבר.',
          chips: ['ד״ר שולה שצמן', 'בהמשך הסמסטר: עוד 6 נושאים'] },
        { slug: 'system-programming', title: 'תכנות מערכות', titleEn: 'System Programming',
          mark: 'ת', color: 'clay', chapters: 11,
          desc: 'מערכת ההפעלה וה-kernel, מצבי המעבד, מהמחשב הריק עד מערכת מותקנת, מערכת הקבצים EXT4 וקריאות מערכת לעבודה עם קבצים.',
          chips: ['יצחק נודלר', 'בהמשך הסמסטר: עוד 11 נושאים'] },
        { slug: 'algorithm-design', title: 'שיטות בתכנון אלגוריתמים', titleEn: 'Methods in Algorithm Design',
          mark: 'א', color: 'sage', chapters: 18,
          desc: 'אלגוריתמי קירוב, קירוב בעזרת תכנון ליניארי ודואליות, ומציאת פריטים דומים עם Minhash ו-LSH.',
          chips: ['פרופ׳ אביבית לוי', 'בהמשך הסמסטר: עוד 4 נושאים'] },
        { slug: 'security-engineering', title: 'הנדסת אבטחה', titleEn: 'Security Engineering',
          mark: 'ה', color: 'teal', chapters: 86,
          desc: 'קריפטוגרפיה, תקיפות רשת ו-TLS, אבטחת אפליקציות ווב, קוד מאובטח, אבטחת מערכת ההפעלה ובידוד, ונוזקות, עם מבחני תרגול בשלוש רמות קושי.',
          chips: ['ד״ר ערן קאופמן', 'בהמשך הסמסטר: עוד נושא 1'] }
      ]
    }
    // {
    //   title: 'סמסטר א׳ · תשפ״ז',
    //   courses: [
    //     { slug: 'algorithms', title: 'מבוא לאלגוריתמים', titleEn: 'Introduction to Algorithms',
    //       desc: 'גרפים, עצים פורשים, מסלולים קצרים וזרימה ברשתות.', chips: ['מרצה: …', '14 פרקים'] }
    //   ]
    // }
  ]
};
