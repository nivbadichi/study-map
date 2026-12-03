/* =====================================================================
   שיטות בתכנון אלגוריתמים (3520100) · פרופ' אביבית לוי · שנקר, תשפ"ז
   Built from the syllabus, the decks approximation-algorithms, lp-approximation and
   finding-similar-items (two parts; part 2 continues part 1) in sources/.
   The course is still running: meetings not taught yet are chapters with
   soon: true (see CLAUDE.md, "A course that is still running").
   Homework sheets ex1 and ex2 are graded: chapters show their questions, never solutions.
   ===================================================================== */
window.COURSE = {
  id: 'algorithm-design',
  title: 'שיטות בתכנון אלגוריתמים',
  titleEn: 'Methods in Algorithm Design',
  subtitle: 'שנקר · הנדסת תוכנה · תשפ״ז',
  lecturer: 'פרופ׳ אביבית לוי',
  intro: '<p>שיטות לתכנון אלגוריתמים כשאין דרך מהירה למצוא את הפתרון המדויק או כשהנתונים עצומים: אלגוריתמי קירוב, קירוב בעזרת תכנון ליניארי, ומציאת פריטים דומים עם <span dir="ltr">Minhash</span> ו-<span dir="ltr">LSH</span>. הכול לפי השקפים של הקורס.</p>',

  banner: {
    title: 'הרכב הציון ותנאי המעבר',
    html: '<p>בחינה <b>90%</b> · תרגילים <b>10%</b>.</p>' +
          '<p>כדי לעבור צריך ציון סופי של לפחות 65, וגם להגיש את התרגילים. הנוכחות חובה לפי תקנון שנקר.</p>' +
          '<p class="source-tag">מתוך סילבוס הקורס, תשפ״ז</p>'
  },

  units: [
    {
      title: 'אלגוריתמי קירוב',
      modules: [
        { id: '01-intro-approximation', title: 'מבוא לאלגוריתמי קירוב: P, NP, רדוקציה ויחס קירוב', short: 'מבוא לקירוב',
          desc: 'למה מסתפקים בפתרון כמעט אופטימלי, ואיך מודדים כמה הוא קרוב לאופטימום', minutes: 20, sources: ['approximation-algorithms.pdf'] },
        { id: '02-vertex-cover', title: 'כיסוי צמתים (Vertex Cover) וקירוב-2', short: 'כיסוי צמתים',
          desc: 'בוחרים צלע, לוקחים את שני הקצוות, ומקבלים כיסוי לכל היותר כפול מהאופטימום', minutes: 20, sources: ['approximation-algorithms.pdf'] },
        { id: '03-tsp-triangle', title: 'הסוכן הנוסע עם אי-שוויון המשולש', short: 'TSP עם אי-שוויון המשולש',
          desc: 'עץ פורש מינימלי ומעבר preorder נותנים סיור שעולה לכל היותר פי 2 מהאופטימום', minutes: 25, sources: ['approximation-algorithms.pdf'] },
        { id: '04-tsp-general', title: 'הסוכן הנוסע הכללי: אין קירוב בקבוע', short: 'TSP כללי',
          desc: 'בלי אי-שוויון המשולש, קירוב ביחס קבוע היה פותר מעגל המילטוני, ולכן אינו אפשרי אלא אם P=NP', minutes: 20, sources: ['approximation-algorithms.pdf'] },
        { id: '05-set-cover', title: 'כיסוי קבוצות (Set Cover) והאלגוריתם החמדן', short: 'כיסוי קבוצות',
          desc: 'בכל צעד בוחרים את הקבוצה שמכסה הכי הרבה איברים חדשים, וההוכחה שהיחס הוא לכל היותר ln n + 1', minutes: 30, sources: ['approximation-algorithms.pdf'] },
        { id: '06-subset-sum-fptas', title: 'סכום תת-קבוצה (Subset Sum): PTAS ו-FPTAS', short: 'סכום תת-קבוצה',
          desc: 'אלגוריתם מדויק בזמן מעריכי, ואיך גיזום רשימות הופך אותו לסכמת קירוב פולינומית במלואה', minutes: 35, sources: ['approximation-algorithms.pdf'] }
      ]
    },
    {
      title: 'קירוב בעזרת תכנון ליניארי',
      modules: [
        { id: '07-lp-duality', title: 'תכנון ליניארי ודואליות (LP-Duality)', short: 'דואליות',
          desc: 'איך בונים את התוכנית הדואלית, ולמה כל פתרון דואלי נותן חסם תחתון לאופטימום', minutes: 30, sources: ['lp-approximation.pdf'] },
        { id: '08-set-cover-dual-fitting', title: 'כיסוי קבוצות בשיטת התאמת הדואלי (Dual Fitting)', short: 'התאמת הדואלי',
          desc: 'ניתוח החמדן לכיסוי קבוצות דרך התוכנית הדואלית, ומשם יחס H(n)', minutes: 35, sources: ['lp-approximation.pdf'] },
        { id: '09-set-cover-lp-rounding', title: 'עיגול (Rounding) לכיסוי קבוצות', short: 'עיגול',
          desc: 'פותרים את הרלקסציה ולוקחים כל קבוצה שערכה לפחות 1/f, וזה נותן קירוב f', minutes: 15, sources: ['lp-approximation.pdf'] },
        { id: '10-randomized-rounding', title: 'עיגול אקראי (Randomized Rounding) לכיסוי קבוצות', short: 'עיגול אקראי',
          desc: 'ערכי ה-LP כהסתברויות, חוזרים O(log n) פעמים, ומקבלים כיסוי במחיר O(log n)·OPT', minutes: 30, sources: ['lp-approximation.pdf'] },
        { id: '11-primal-dual-schema', title: 'סכמת הפרימל-דואל (The Primal-Dual Schema)', short: 'סכמת פרימל-דואל',
          desc: 'תנאי משלימות מרוככים עם α ו-β, ולמה הם נותנים יחס קירוב αβ', minutes: 25, sources: ['lp-approximation.pdf'] },
        { id: '12-set-cover-primal-dual', title: 'כיסוי קבוצות בסכמת הפרימל-דואל', short: 'כיסוי בפרימל-דואל',
          desc: 'מעלים משתנה דואלי עד שקבוצה נעשית הדוקה (tight), ומקבלים קירוב f', minutes: 25, sources: ['lp-approximation.pdf'] }
      ]
    },
    {
      title: 'מציאת פריטים דומים',
      modules: [
        { id: '13-jaccard-shingling', title: 'דמיון ז׳קאר ושינגלים (Shingling)', short: 'ז׳קאר ושינגלים',
          desc: 'למה השוואת כל הזוגות יקרה מדי, איך מודדים דמיון בין קבוצות, ואיך הופכים מסמך לקבוצה', minutes: 20, sources: ['finding-similar-items-1.pdf'] },
        { id: '14-minhash', title: 'סיכומים שומרי-דמיון: Minhash וחתימות', short: 'Minhash',
          desc: 'מחליפים קבוצה ענקית בחתימה קטנה שעדיין מעריכה את דמיון ז׳קאר', minutes: 30, sources: ['finding-similar-items-1.pdf'] },
        { id: '15-minhash-practice', title: 'חישוב חתימות Minhash בפועל', short: 'Minhash בפועל',
          desc: 'גיבוב שורות במקום תמורות, האלגוריתם במעבר אחד, דוגמה מלאה והאצה בקבוצות שורות', minutes: 30, sources: ['finding-similar-items-1.pdf'] },
        { id: '16-lsh-bands', title: 'LSH למסמכים: שיטת הרצועות (Bands)', short: 'LSH ורצועות',
          desc: 'מוצאים זוגות מועמדים בלי להשוות את כל החתימות, ובוחרים b ו-r', minutes: 35, sources: ['finding-similar-items-1.pdf'] },
        { id: '17-ls-families', title: 'מדדי מרחק ותורת הפונקציות הרגישות-מקום', short: 'משפחות רגישות-מקום',
          desc: 'הכללת Minhash: מטריקה, משפחה (d1,d2,p1,p2)-רגישה, והגברה בבניות AND ו-OR', minutes: 30, sources: ['finding-similar-items-2.pdf'] },
        { id: '18-lsh-cosine-euclidean', title: 'LSH למדדי מרחק אחרים: קוסינוס ואוקלידי', short: 'LSH לקוסינוס ואוקלידי',
          desc: 'על-מישורים אקראיים למרחק קוסינוס, והטלה על ישרים למרחק אוקלידי', minutes: 30, sources: ['finding-similar-items-2.pdf'] }
      ]
    },
    {
      title: 'מבחני תרגול',
      modules: [
        { id: '19-mock-exam-easy', title: 'מבחן תרגול: רמה קלה', short: 'מבחן תרגול: קל',
          desc: 'מבחן תרגול שנכתב לאתר: הפעלה של רעיון אחד מפרק על מקרה קטן וחדש, עם פתרונות מאחורי כפתור', minutes: 70,
          sources: ['approximation-algorithms.pdf', 'lp-approximation.pdf', 'finding-similar-items-1.pdf', 'finding-similar-items-2.pdf'] },
        { id: '20-mock-exam-medium', title: 'מבחן תרגול: רמה בינונית', short: 'מבחן תרגול: בינוני',
          desc: 'מבחן תרגול שנכתב לאתר: להסביר, להשוות ולהריץ דוגמאות קטנות עד הסוף, עם פתרונות מאחורי כפתור', minutes: 105,
          sources: ['approximation-algorithms.pdf', 'lp-approximation.pdf', 'finding-similar-items-1.pdf', 'finding-similar-items-2.pdf'] },
        { id: '21-mock-exam-hard', title: 'מבחן תרגול: רמה קשה', short: 'מבחן תרגול: קשה',
          desc: 'מבחן תרגול שנכתב לאתר: תרחישים שמחברים כמה פרקים וחישובים במספרים חדשים, עם פתרונות מאחורי כפתור', minutes: 135,
          sources: ['approximation-algorithms.pdf', 'lp-approximation.pdf', 'finding-similar-items-1.pdf', 'finding-similar-items-2.pdf'] }
      ]
    },
    {
      title: 'בהמשך הסמסטר',
      modules: [
        { soon: true, when: 'מפגשים 7–8', title: 'אשכולות (Clustering)',
          desc: 'מבוא לטכניקות אשכול, אשכול היררכי, אלגוריתמי K-means, אלגוריתם CURE, אשכול במרחבים לא-אוקלידיים ואשכול לזרמים' },
        { soon: true, when: 'מפגשים 9–10', title: 'פרסום ברשת (Advertising on the Web)',
          desc: 'פרסום מקוון, אלגוריתמים מקוונים, בעיית השידוך (Matching), בעיית Adwords ומימוש Adwords' },
        { soon: true, when: 'מפגשים 11–12', title: 'מערכות המלצה (Recommendation Systems)',
          desc: 'מודל למערכות המלצה, המלצות מבוססות תוכן, סינון שיתופי (Collaborative Filtering) והורדת ממדים' },
        { soon: true, when: 'מפגשים 13–14', title: 'למידת מכונה בקנה מידה גדול',
          desc: 'מודל הלמידה, פרספטרונים, SVM ולמידה מהשכנים הקרובים' }
      ]
    }
  ],

  resources: [
    { group: 'סילבוס', items: [
      { title: 'סילבוס הקורס, תשפ״ז', file: 'syllabus.pdf', pages: 3 }
    ] },
    { group: 'מצגות', items: [
      { title: 'אלגוריתמי קירוב', file: 'approximation-algorithms.pdf', pages: 51 },
      { title: 'קירוב מבוסס תכנון ליניארי (LP)', file: 'lp-approximation.pdf', pages: 55 },
      { title: 'מציאת פריטים דומים, חלק א׳: מסמכים, Minhash ו-LSH', file: 'finding-similar-items-1.pdf', pages: 50 },
      { title: 'מציאת פריטים דומים, חלק ב׳: מדדי מרחק ומשפחות LSH', file: 'finding-similar-items-2.pdf', pages: 30 }
    ] },
    { group: 'תרגילי בית', items: [
      { title: 'תרגיל 1: אלגוריתמי קירוב', file: 'ex1-approximation.docx' },
      { title: 'תרגיל 2: קירוב בעזרת תכנון ליניארי', file: 'ex2-lp.docx' }
    ] }
  ]
};
