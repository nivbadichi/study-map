/* =====================================================================
   תכנות מערכות (3503820) · יצחק נודלר · שנקר, תשפ"ז
   Built from the syllabus, lectures 1, 3, 4, 5 and the processor-modes deck in sources/.
   The course is still running: meetings not taught yet are chapters with
   soon: true (see CLAUDE.md, "A course that is still running").
   The lecturer's lecture order does not follow the syllabus numbering exactly:
   lectures 3 and 4 tell the "life of the system" story (syllabus meeting 2) and
   go on to inodes (meeting 5); lecture 5 is file system calls (meetings 5 and 6).
   Meetings 3 and 4 have no file yet (no lecture 2 was received).
   ===================================================================== */
window.COURSE = {
  id: 'system-programming',
  title: 'תכנות מערכות',
  titleEn: 'System Programming',
  subtitle: 'שנקר · הנדסת תוכנה · תשפ״ז',
  lecturer: 'יצחק נודלר',
  intro: '<p>איך תוכנית מדברת ישירות עם ה-<span dir="ltr">kernel</span> של <span dir="ltr">Linux</span> ועם הספרייה <span dir="ltr">glibc</span>: מצבי המעבד, מסלול החיים של המערכת מהמחשב הריק ועד ההתקנה, מערכת הקבצים <span dir="ltr">EXT4</span> וקריאות המערכת לעבודה עם קבצים. הכול לפי ההרצאות של הקורס.</p>',

  banner: {
    title: 'הרכב הציון ותנאי המעבר',
    html: '<p>בחינה מסכמת <b>90%</b> (על כל החומר שנלמד בקורס) · תרגילי בית <b>10%</b>.</p>' +
          '<p>כדי לעבור את הקורס צריך לפחות 60 בבחינה, וגם לפחות 60 בציון הסופי המשוקלל. הנוכחות חובה לפי תקנון שנקר.</p>' +
          '<p class="source-tag">מתוך הסילבוס של הקורס</p>'
  },

  units: [
    {
      title: 'מערכת ההפעלה והגרעין',
      modules: [
        { id: '01-os-and-kernel', title: 'מערכת הפעלה מול kernel', short: 'מערכת הפעלה ו-kernel',
          desc: 'מה זו מערכת הפעלה, מה זה ה-kernel, התפקידים שלו והשכבות בין החומרה לתוכניות', minutes: 25, sources: ['lecture-01.pdf'] },
        { id: '02-cpu-modes', title: 'מצבי המעבד: kernel mode ו-user mode', short: 'מצבי המעבד',
          desc: 'הוראות מיוחסות, ביט המצב, מעבר בין המצבים ומה מותר רק ל-kernel', minutes: 25, sources: ['cpu-modes.pdf', 'lecture-01.pdf'] }
      ]
    },
    {
      title: 'מהמחשב הריק למערכת מותקנת',
      modules: [
        { id: '03-distro-and-boot-media', title: 'הפצת Linux והכנת מדיה להתקנה', short: 'הפצה והכנת מדיה',
          desc: 'ממה בנויה הפצה, קובץ ה-ISO, אימות, וצריבה עם dd לעומת העתקה רגילה', minutes: 20, sources: ['lecture-03.pdf', 'lecture-04.pdf'] },
        { id: '04-boot-chain', title: 'שרשרת האתחול: מ-UEFI עד המתקין', short: 'שרשרת האתחול',
          desc: 'UEFI, GRUB2, ה-kernel ו-initramfs, ולמה צריך מערכת קבצים זמנית בזיכרון', minutes: 20, sources: ['lecture-03.pdf', 'lecture-04.pdf'] },
        { id: '05-partitions-and-memory', title: 'מחיצות בדיסק וזיכרון וירטואלי', short: 'מחיצות וזיכרון',
          desc: 'טבלת GPT, שלוש המחיצות, זיכרון וירטואלי, דפים ו-Swap', minutes: 25, sources: ['lecture-03.pdf', 'lecture-04.pdf'] }
      ]
    },
    {
      title: 'מערכת הקבצים EXT4 והמשתמשים',
      modules: [
        { id: '06-ext4-layout', title: 'מבנה EXT4: קבוצות בלוקים, inodes ובלוקי נתונים', short: 'מבנה EXT4',
          desc: 'Block Groups, מפות הביטים, טבלת ה-inodes, בלוקים לוגיים ו-Extents', minutes: 30, sources: ['lecture-03.pdf', 'lecture-04.pdf'] },
        { id: '07-directories-and-file-types', title: 'תיקיות, inode מספר 2 וסוגי הקבצים', short: 'תיקיות וסוגי קבצים',
          desc: 'תיקיית השורש, רשומות התיקייה, חיפוש נתיב, שבעת סוגי הקבצים, עץ התיקיות והיומן', minutes: 30, sources: ['lecture-03.pdf', 'lecture-04.pdf'] },
        { id: '08-users-and-ids', title: 'משתמשים, UID ו-GID והמשתמש root', short: 'משתמשים והרשאות',
          desc: 'מה זה חשבון, /etc/passwd ו-/etc/shadow, טווחי ה-UID ו-sudo', minutes: 20, sources: ['lecture-03.pdf', 'lecture-04.pdf'] }
      ]
    },
    {
      title: 'קריאות מערכת לעבודה עם קבצים',
      modules: [
        { id: '09-syscall-path-and-vfs', title: 'מתוכנית C אל הדיסק: SYSCALL ו-VFS', short: 'SYSCALL ו-VFS',
          desc: 'מה קורה כשקוראים ל-open, המעבר מ-Ring 3 ל-Ring 0, ושכבת ה-VFS', minutes: 20, sources: ['lecture-05.pdf'] },
        { id: '10-open-file-tables', title: 'שלוש הטבלאות שמאחורי כל קובץ פתוח', short: 'טבלאות הקבצים',
          desc: 'טבלת ה-FD, טבלת הקבצים הפתוחים וה-inode cache, צעד אחר צעד עם open, read ו-close', minutes: 30, sources: ['lecture-05.pdf'] },
        { id: '11-stdio-and-fork', title: 'FILE* מול fd, ומה קורה לקבצים ב-fork', short: 'FILE* ו-fork',
          desc: 'קריאות מערכת בלי חוצץ מול ספריית ה-stdio, וירושת קבצים פתוחים בין אב לבן', minutes: 20, sources: ['lecture-05.pdf'] }
      ]
    },
    {
      title: 'בהמשך הסמסטר',
      modules: [
        { soon: true, when: 'מפגש 3', title: 'קריאות מערכת: לב ליבו של הקורס',
          desc: 'מה זו קריאת מערכת, סוגי פסיקות, פסיקות תוכנה, טיפול בפסיקות והכניסה ל-kernel דרך ה-wrapper של glibc' },
        { soon: true, when: 'מפגש 4', title: 'תכנות מערכות על ידי דוגמאות',
          desc: 'bash מאחורי הקלעים, fork() ו-exec(), התוכנית cp, ודוגמה נוספת: my_simple_foke' },
        { soon: true, when: 'מפגש 6', title: 'File I/O מעשי',
          desc: 'open(), close(), read(), write(), טיפול ב-Partial I/O, שינוי מיקום עם lseek(), מטא-דאטה עם stat וקריאת תיקיות' },
        { soon: true, when: 'מפגש 7', title: 'תהליכים (Processes)',
          desc: 'Process מול Program, ייצוג תהליך ב-kernel (task_struct), fork() ו-exec()' },
        { soon: true, when: 'מפגש 8', title: 'מחזור החיים של תהליך',
          desc: 'יצירה, מצבים ומעברים, מסלול היציאה, zombies ו-orphans' },
        { soon: true, when: 'מפגש 9', title: 'תהליכונים (Threads)',
          desc: 'Process מול Thread, זיכרון משותף ונפרד, pthread_create() ו-pthread_join()' },
        { soon: true, when: 'מפגש 10', title: 'תקשורת בין תהליכים (IPC)',
          desc: 'הצורך ב-IPC, pipe(), Named pipe (FIFO), והפניית קלט/פלט עם dup() ו-dup2()' },
        { soon: true, when: 'מפגש 11', title: 'סנכרון תהליכונים',
          desc: 'משתנים משותפים מול מקומיים, Race Condition, וסנכרון עם Mutex (lock/unlock)' },
        { soon: true, when: 'מפגש 12', title: 'סיגנלים (Signals)',
          desc: 'הגדרה, למה הם חייבים להיות ממומשים ב-kernel, SIGINT, SIGTERM ו-SIGCHLD, ו-sigaction()' },
        { soon: true, when: 'מפגש 13', title: 'Sockets: יסודות',
          desc: 'סוקט כאובייקט של ה-kernel, Type ו-Port, socket() ו-bind(), והסוקט כ-FD' },
        { soon: true, when: 'מפגש 14', title: 'שרת-לקוח מקבילי',
          desc: 'listen() ו-accept(), fork() אחרי accept(), סגירת FDs באב ובבן, וטיפול ב-zombies בשרת' }
      ]
    }
  ],

  resources: [
    { group: 'סילבוס', items: [
      { title: 'סילבוס הקורס', file: 'syllabus.pdf', pages: 5 }
    ] },
    { group: 'הרצאות', items: [
      { title: 'הרצאה 1: מבוא לתכנות מערכות', file: 'lecture-01.pdf', pages: 20 },
      { title: 'מצבי המעבד וה-kernel', file: 'cpu-modes.pdf', pages: 20 },
      { title: 'הרצאה 3: מהתקנה על מחשב ריק ועד EXT4', file: 'lecture-03.pdf', pages: 14 },
      { title: 'הרצאה 4: התקנה, ארכיטקטורת EXT4 וחשבונות משתמשים', file: 'lecture-04.pdf', pages: 16 },
      { title: 'הרצאה 5: VFS, טבלאות ה-kernel וקריאות מערכת לקבצים', file: 'lecture-05.pdf', pages: 15 }
    ] }
  ]
};
