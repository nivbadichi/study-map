/* =====================================================================
   שיטות בגילוי ידע (3520102) · ד"ר שולה שצמן · שנקר, תשפ"ז
   Built from the syllabus and the lecture decks in sources/.
   The course is still running: meetings not taught yet are chapters with
   soon: true (see CLAUDE.md, "A course that is still running").
   ===================================================================== */
window.COURSE = {
  id: 'knowledge-discovery',
  title: 'שיטות בגילוי ידע',
  titleEn: 'Methods of Knowledge Discovery',
  subtitle: 'שנקר · הנדסת תוכנה · תשפ״ז',
  lecturer: 'ד״ר שולה שצמן',
  intro: '<p>איך מפיקים ידע מכמויות גדולות של נתונים: תהליך ה-<span dir="ltr">KDD</span>, עצי החלטה, הערכת מודלים, אשכולות, ייצוג ידע, טקסט ותמונה, רשתות נוירונים, רשתות חברתיות ואבטחת סייבר. הכול לפי ההרצאות של הקורס.</p>',

  banner: {
    title: 'הרכב הציון ותנאי המעבר',
    html: '<p>מבחן <b>40%</b> · תרגילים <b>40%</b> · פרויקט <b>20%</b>. הפרויקט בשני חלקים: הראשון מוגש במהלך הסמסטר, והשני בסוף הסמסטר וכולל מצגת מול הכיתה.</p>' +
          '<p>כדי לעבור את הקורס צריך ציון 60 ומעלה בבחינה, וממוצע 60 ומעלה בשתי מטלות החובה: פרויקט חלק א׳ ופרויקט חלק ב׳ (מצגת).</p>' +
          '<p class="source-tag">מתוך סילבוס הקורס, תשפ״ז</p>'
  },

  units: [
    {
      title: 'מבוא לגילוי ידע',
      modules: [
        { id: '01-kdd-intro', title: 'מהו גילוי ידע ותהליך ה-KDD', short: 'תהליך ה-KDD',
          desc: 'כריית נתונים, ששת שלבי ה-KDD, יתרונות וחסרונות ו-AgileKDD', minutes: 25, sources: ['intro-kdd.pdf'] },
        { id: '02-mining-tasks', title: 'משימות של כריית נתונים', short: 'משימות כרייה',
          desc: 'סיווג, אשכולות, חוקי קשר, רגרסיה וזיהוי חריגות', minutes: 25, sources: ['intro-kdd.pdf'] },
        { id: '03-weka-practice', title: 'תרגול מעשי: לקוחות, גולף ו-WEKA', short: 'תרגול ו-WEKA',
          desc: 'התרגילים מהשיעור הראשון ועץ החלטה ראשון ב-WEKA', minutes: 30, sources: ['intro-kdd.pdf'] }
      ]
    },
    {
      title: 'עצי החלטה והכנת נתונים',
      modules: [
        { id: '04-entropy', title: 'תורת האינפורמציה ואנטרופיה', short: 'אנטרופיה',
          desc: 'מדידת אי-ודאות: מטבע, קובייה ותכונות האנטרופיה', minutes: 20, sources: ['lecture-02.pdf'] },
        { id: '05-decision-trees', title: 'בניית עץ החלטה: האם לשחק גולף היום?', short: 'עצי החלטה',
          desc: 'רווח מידע, בחירת השורש וענפי העץ, צעד אחר צעד', minutes: 35, sources: ['lecture-02.pdf'] },
        { id: '06-data-cleaning', title: 'סוגי נתונים וניקוי נתונים', short: 'סוגי נתונים וניקוי',
          desc: 'סוגי תכונות, ערכים חסרים ושגויים, רעש והחלקה בחלוקה לסלים', minutes: 30, sources: ['lecture-02.pdf'] }
      ]
    },
    {
      title: 'הערכת מודלים',
      modules: [
        { id: '07-evaluation-metrics', title: 'מטריצת בלבול ומדדי הערכה', short: 'מדדי הערכה',
          desc: 'Accuracy, Precision, Recall, F1, ROC ו-AUC עם דוגמה מחושבת', minutes: 30, sources: ['lecture-02.pdf'] },
        { id: '08-cross-validation', title: 'אימות צולב ובדיקת ביצועים', short: 'אימות צולב',
          desc: 'K-fold ושאר השיטות לבדוק מודל על נתונים שלא ראה', minutes: 20, sources: ['lecture-02.pdf', 'lecture-03.pdf'] }
      ]
    },
    {
      title: 'אשכולות וייצוג ידע',
      modules: [
        { id: '09-kmeans', title: 'אשכולות ו-K-means', short: 'K-means',
          desc: 'פונקציות מרחק, האלגוריתם של Lloyd, בחירת K ושיטת המרפק', minutes: 30, sources: ['lecture-03.pdf'] },
        { id: '10-knowledge-representation', title: 'ייצוג ידע: רשתות סמנטיות, לוגיקה ואונטולוגיות', short: 'ייצוג ידע',
          desc: 'איך מחשב מחזיק ידע: רשתות סמנטיות, ייצוג לוגי, מסגרות ואונטולוגיות', minutes: 35, sources: ['lecture-03.pdf'] },
        { id: '11-complex-data', title: 'נתונים מורכבים: טקסט, JSON, XML ו-RDF', short: 'נתונים מורכבים',
          desc: 'TF-IDF, PageRank, מודלי נתונים, RDF ו-SPARQL', minutes: 30, sources: ['lecture-03.pdf'] }
      ]
    },
    {
      title: 'טקסט, תמונה ולמידה עמוקה',
      modules: [
        { id: '12-nlp-sentiment', title: 'עיבוד שפה: טוקניזציה וניתוח סנטימנט', short: 'NLP וסנטימנט',
          desc: 'מה זה NLP, סוגי טוקניזציה, ניתוח סנטימנט ודוגמה בפייתון', minutes: 30, sources: ['lecture-04.pdf'] },
        { id: '13-image-analysis', title: 'ניתוח תמונה', short: 'ניתוח תמונה',
          desc: 'תמונות אפורות וצבעוניות, ערוצי RGB, סף ופעולות מורפולוגיות', minutes: 25, sources: ['lecture-04.pdf'] },
        { id: '14-perceptron', title: 'מנוירון ביולוגי לפרספטרון', short: 'פרספטרון',
          desc: 'נוירון McCulloch-Pitts, פרספטרון, הפרדה ליניארית ובעיית ה-XOR', minutes: 35, sources: ['lecture-04.pdf'] },
        { id: '15-backpropagation', title: 'רשת רב-שכבתית ו-Backpropagation', short: 'Backpropagation',
          desc: 'פונקציות אקטיבציה, ירידה במורד הגרדיאנט ודוגמת למידה מחושבת', minutes: 35, sources: ['lecture-04.pdf'] },
        { id: '16-cnn', title: 'רשתות נוירונים קונבולוציוניות (CNN)', short: 'CNN',
          desc: 'סינון, קונבולוציה, Pooling ו-ReLU על דוגמת ה-X וה-O', minutes: 30, sources: ['lecture-04.pdf'] }
      ]
    },
    {
      title: 'רשתות חברתיות וניתוח רשתות',
      modules: [
        { id: '17-sna-basics', title: 'רשתות חברתיות: מושגי יסוד', short: 'יסודות SNA',
          desc: 'צמתים וקשתות, דרגה, ייצוגי גרף, התפלגות דרגות, קוטר ומקדם אשכול', minutes: 30, sources: ['lecture-05.pdf'] },
        { id: '18-centrality', title: 'מדדי מרכזיות ו-PageRank', short: 'מרכזיות',
          desc: 'דרגה, קרבה, תיווך, וקטור עצמי ו-PageRank, עם התרגילים מהשיעור', minutes: 35, sources: ['lecture-05.pdf'] },
        { id: '19-bipartite-signed', title: 'גרפים דו-צדדיים ואיזון מבני', short: 'איזון מבני',
          desc: 'גרף דו-צדדי, רשתות עם סימנים ותורת האיזון של Heider', minutes: 25, sources: ['lecture-05.pdf'] },
        { id: '20-similarity-cores', title: 'דמיון בין צמתים, קליקות ו-k-core', short: 'דמיון ו-k-core',
          desc: 'Jaccard ו-Cosine, קליקות ופירוק לליבות', minutes: 30, sources: ['lecture-06.pdf'] },
        { id: '21-communities', title: 'זיהוי קהילות', short: 'קהילות',
          desc: 'Newman-Girvan, קהילות חופפות ו-Label propagation', minutes: 35, sources: ['lecture-06.pdf'] }
      ]
    },
    {
      title: 'אבטחת סייבר וניתוח סיבתי',
      modules: [
        { id: '22-cybersecurity', title: 'גילוי ידע באבטחת סייבר', short: 'אבטחת סייבר',
          desc: 'מערכות לזיהוי חדירות (IDS) וניתוח נוזקות עם למידת מכונה', minutes: 20, sources: ['lecture-06.pdf'] },
        { id: '23-causal-analysis', title: 'ניתוח סיבתי ו-DAG', short: 'ניתוח סיבתי',
          desc: 'גרפים מכוונים ללא מעגלים, מתווכים ומשתנים מבלבלים, ניתוח מדיניות', minutes: 25, sources: ['lecture-06.pdf'] }
      ]
    },
    {
      title: 'מבחני תרגול',
      modules: [
        { id: '24-mock-exam-easy', title: 'מבחן תרגול: רמה קלה', short: 'מבחן תרגול: קל',
          desc: 'מבחן תרגול שנכתב לאתר: רעיון אחד מהשיעורים בכל סעיף, על מקרה קטן וחדש, עם פתרונות מאחורי כפתור', minutes: 60,
          sources: ['intro-kdd.pdf', 'lecture-02.pdf', 'lecture-03.pdf', 'lecture-04.pdf', 'lecture-05.pdf', 'lecture-06.pdf'] },
        { id: '25-mock-exam-medium', title: 'מבחן תרגול: רמה בינונית', short: 'מבחן תרגול: בינוני',
          desc: 'מבחן תרגול שנכתב לאתר: להסביר, להשוות ולחשב בשיטות של השקפים, על מספרים חדשים', minutes: 90,
          sources: ['intro-kdd.pdf', 'lecture-02.pdf', 'lecture-03.pdf', 'lecture-04.pdf', 'lecture-05.pdf', 'lecture-06.pdf'] },
        { id: '26-mock-exam-hard', title: 'מבחן תרגול: רמה קשה', short: 'מבחן תרגול: קשה',
          desc: 'מבחן תרגול שנכתב לאתר: תרחישים שמחברים כמה פרקים, עם החלטה על השיטה וחישובים במספרים חדשים', minutes: 120,
          sources: ['intro-kdd.pdf', 'lecture-02.pdf', 'lecture-03.pdf', 'lecture-04.pdf', 'lecture-05.pdf', 'lecture-06.pdf'] }
      ]
    },
    {
      title: 'בהמשך הסמסטר',
      modules: [
        { soon: true, when: 'מפגש 8', title: 'חריגות בנתונים: ערכים חריגים, הפתעות ורעש',
          desc: 'זיהוי ערכים חריגים ורעש, טכניקות ויישומים לזיהוי חריגות' },
        { soon: true, when: 'מפגש 9', title: 'ביואינפורמטיקה וביולוגיה חישובית',
          desc: 'מבוא לביואינפורמטיקה ושיטות מרכזיות, רשתות ביולוגיות' },
        { soon: true, when: 'מפגש 10', title: 'סוגיות אתיות ומשפטיות בכריית נתונים',
          desc: 'פרטיות, הסכמה, שקיפות, בעלות על נתונים, GDPR ו-HIPAA' },
        { soon: true, when: 'מפגש 11', title: 'נתוני סדרות עתיות',
          desc: 'טכניקות חיזוי: ARIMA ולמידה עמוקה; חיזוי פיננסי, IoT וניטור בבריאות' },
        { soon: true, when: 'מפגש 12', title: 'כריית נתונים מרחביים',
          desc: 'סוגי נתונים מרחביים, טכניקות כרייה ויישומים' },
        { soon: true, when: 'מפגש 13', title: 'חדשות כזב, מידע מוטעה ודיסאינפורמציה',
          desc: 'השפעה וטכניקות זיהוי' }
      ]
    }
  ],

  resources: [
    { group: 'סילבוס', items: [
      { title: 'סילבוס הקורס, תשפ״ז', file: 'syllabus.pdf', pages: 4 }
    ] },
    { group: 'הרצאות', items: [
      { title: 'מפגש 1: מבוא לגילוי ידע ו-KDD', file: 'intro-kdd.pdf', pages: 86 },
      { title: 'הרצאה 2: עצי החלטה, סוגי נתונים והערכת מודלים', file: 'lecture-02.pdf', pages: 94 },
      { title: 'הרצאה 3: אימות צולב, אשכולות וייצוג ידע', file: 'lecture-03.pdf', pages: 126 },
      { title: 'הרצאה 4: טקסט, תמונה ורשתות נוירונים', file: 'lecture-04.pdf', pages: 194 },
      { title: 'הרצאה 5: רשתות חברתיות ומדדי מרכזיות', file: 'lecture-05.pdf', pages: 149 },
      { title: 'הרצאה 6: קהילות, אבטחת סייבר וניתוח סיבתי', file: 'lecture-06.pdf', pages: 122 }
    ] },
    { group: 'כלים', items: [
      { title: 'מדריך לשימוש ב-Google Colab', file: 'colab-guide.docx' }
    ] }
  ]
};
