/* =====================================================================
   הנדסת אבטחה (3504843) · ד״ר ערן קאופמן · שנקר, תשפ"ז
   Built from the syllabus and the lecturer's decks in sources/ (intro, C1-C4 crypto, N1-N4 network,
   S1-S2 system, malware) and the past exams. The lecturer's N3 and N4 decks are swapped against the
   syllabus (N3 = anonymity and defences = meeting 8; N4 = web application security = meeting 7), so the
   units follow the syllabus order. The malware deck is not in the syllabus list; by subject it sits after the
   secure-code and OS units it builds on (74 cites buffer overflow, 60; 78 cites least privilege, 67),
   the owner's ruling of 2026-12-03. Meeting 11 (S3, server-side architecture) has no deck yet: a soon chapter.
   Weekly assignments are graded: chapters show their tasks, never solutions.
   ===================================================================== */
window.COURSE = {
  id: 'security-engineering',
  title: 'הנדסת אבטחה',
  titleEn: 'Security Engineering',
  subtitle: 'שנקר · הנדסת תוכנה · תשפ״ז',
  lecturer: 'ד״ר ערן קאופמן',
  intro: '<p>מתקפות סייבר והגנות ברמת המערכת: קריפטוגרפיה (הצפנה סימטרית ואסימטרית, גיבוב, <span dir="ltr">MAC</span> וחתימות), אבטחת רשת ו-<span dir="ltr">TLS</span>, אבטחת אפליקציות ווב, מנגנוני הגנה, קוד מאובטח, אבטחת מערכת ההפעלה, בידוד ונוזקות. הכול לפי השקפים של הקורס, ובסוף מבחני תרגול: מבחני התרגול של הקורס, ושלושה מבחנים שנכתבו לאתר ברמות קושי שונות.</p>',

  banner: {
    title: 'הרכב הציון ומבנה המבחן',
    html: '<p>מבחן <b>80%</b> · מטלה <b>20%</b>.</p>' +
          '<p>לפי סילבוס תשפ״ז: יהיו שתי מעבדות, חובה להגיש את המטלות השבועיות האישיות, ובכל שבוע יש הצגה בעל-פה של המטלות שחובה להשתתף בה.</p>' +
          '<p>במבחני התרגול של 2024: שלוש שעות, חומר סגור, מחשבון מותר. חלק א׳: עונים על 3 מתוך 4 שאלות פתוחות (20 נקודות לשאלה). חלק ב׳: מסבירים 4 מתוך 6 מושגים (10 נקודות למושג). באותה תבנית יש גם שלושה מבחני תרגול נוספים, ברמה קלה, בינונית וקשה.</p>' +
          '<p class="source-tag">מתוך סילבוס הקורס, תשפ״ז, ומתוך מבחני התרגול</p>'
  },

  units: [
    {
      title: 'מבוא: מהי אבטחה',
      modules: [
        { id: '01-security-model', title: 'מהי אבטחה: מטרות, מודל איום, מדיניות ופגיעויות', short: 'מודל האבטחה',
          desc: 'מה מנסים להגן עליו, ממי, ואיך מנסחים את זה כמטרות, מודל איום ומדיניות', minutes: 25, sources: ['intro.pdf'] },
        { id: '02-security-failures', title: 'למה אבטחה קשה: מקרי כשל אמיתיים', short: 'מקרי כשל',
          desc: 'עשרה סוגי טעויות שחוזרים שוב ושוב במערכות אמיתיות, ומה לומדים מהם', minutes: 30, sources: ['intro.pdf'] }
      ]
    },
    {
      title: 'הצפנה סימטרית: צופני זרם',
      modules: [
        { id: '03-crypto-map', title: 'מפת הקריפטוגרפיה וההצפנה הסימטרית', short: 'מפת הקריפטו',
          desc: 'מטרות הקריפטוגרפיה וכלי העבודה שלה: הצפנה סימטרית, אסימטרית וגיבוב', minutes: 15, sources: ['c1-crypto-1.pdf'] },
        { id: '04-classical-ciphers', title: 'צפנים היסטוריים ושבירתם (Substitution, Vigenère)', short: 'צפנים היסטוריים',
          desc: 'צופן החלפה, ויז׳נר ומכונות רוטור, ואיך שוברים אותם בעזרת שכיחות אותיות', minutes: 30, sources: ['c1-crypto-1.pdf'] },
        { id: '05-one-time-pad', title: 'פנקס חד-פעמי (One Time Pad)', short: 'פנקס חד-פעמי',
          desc: 'הצפנה ב-XOR עם מפתח אקראי באורך ההודעה: למה היא בטוחה לגמרי ולמה היא לא מעשית', minutes: 15, sources: ['c1-crypto-1.pdf'] },
        { id: '06-prg-stream-ciphers', title: 'מחוללים פסאודו-אקראיים וצופני זרם (PRG, RC4)', short: 'צופני זרם',
          desc: 'מחליפים את המפתח הארוך בזרע קצר שמורחב לזרם מפתח, ודוגמת RC4', minutes: 25, sources: ['c1-crypto-1.pdf'] },
        { id: '07-lfsr-and-estream', title: 'צופני זרם בחומרה ובימינו (LFSR, A5/1, Salsa20)', short: 'LFSR ו-Salsa20',
          desc: 'אוגרי הזזה עם משוב, צפנים שנשברו בפועל, וצופני הזרם המודרניים', minutes: 25, sources: ['c1-crypto-1.pdf'] },
        { id: '08-stream-cipher-attacks', title: 'התקפות על צופני זרם (Two Time Pad, WEP)', short: 'התקפות על צופני זרם',
          desc: 'מה קורה כשמשתמשים באותו זרם מפתח פעמיים, ולמה אפשר לשנות טקסט מוצפן בלי לפענח', minutes: 35, sources: ['c1-crypto-1.pdf'] }
      ]
    },
    {
      title: 'הצפנה סימטרית: צופני בלוקים',
      modules: [
        { id: '09-block-cipher-basics', title: 'צופן בלוקים: מבוא (Block Cipher)', short: 'צופן בלוקים',
          desc: 'מהו צופן בלוקים, גודל בלוק ומפתח, וסבבים חוזרים', minutes: 20, sources: ['c2-crypto-2.pdf'] },
        { id: '10-feistel-network', title: 'רשת פייסטל (Feistel Network)', short: 'רשת פייסטל',
          desc: 'הרעיון שבלב DES: מבנה שאפשר להפוך גם כשהפונקציה הפנימית אינה הפיכה', minutes: 20, sources: ['c2-crypto-2.pdf'] },
        { id: '11-des-internals', title: 'מבנה DES ותיבות ההחלפה (DES, S-box)', short: 'DES',
          desc: '16 סבבי פייסטל, פונקציית הסבב ותיבות ההחלפה, ולמה DES כבר לא מספיק', minutes: 20, sources: ['c2-crypto-2.pdf'] },
        { id: '12-aes', title: 'צופן AES', short: 'AES',
          desc: 'תחרות NIST, רשת החלפה-תמורה ושלבי הסבב של AES', minutes: 30, sources: ['c2-crypto-2.pdf'] },
        { id: '13-ecb-and-det-ctr', title: 'אופני הפעלה עם מפתח חד-פעמי (ECB, CTR)', short: 'ECB ו-CTR',
          desc: 'למה ECB מדליף מידע, ואיך מצב מונה דטרמיניסטי עובד', minutes: 15, sources: ['c2-crypto-2.pdf'] },
        { id: '14-cbc-and-beast', title: 'CBC עם IV אקראי ומתקפת BEAST', short: 'CBC ו-BEAST',
          desc: 'שרשור בלוקים עם וקטור אתחול אקראי, ומה קורה כשה-IV צפוי', minutes: 30, sources: ['c2-crypto-2.pdf'] },
        { id: '15-nonce-cbc-ctr-gcm', title: 'CBC מבוסס nonce, ריפוד, מצב מונה ו-GCM', short: 'ריפוד, CTR ו-GCM',
          desc: 'איך מרפדים הודעה, מצב מונה אקראי, והצפנה מאומתת ב-GCM', minutes: 25, sources: ['c2-crypto-2.pdf'] },
        { id: '16-crypto-misuse', title: 'שימוש שגוי בהצפנה (Cryptographic Misuse)', short: 'שימוש שגוי',
          desc: 'מקרים אמיתיים שבהם הצפנה טובה נשברה כי השתמשו בה לא נכון', minutes: 20, sources: ['c2-crypto-2.pdf'] }
      ]
    },
    {
      title: 'הצפנה אסימטרית',
      modules: [
        { id: '17-why-asymmetric', title: 'למה צריך הצפנה אסימטרית', short: 'למה אסימטרית',
          desc: 'בעיית הפצת המפתחות, ושלושת השימושים: החלפת מפתחות, הצפנה וחתימה', minutes: 20, sources: ['c3-crypto-3.pdf'] },
        { id: '18-number-theory-recap', title: 'תזכורת: חשבון מודולרי, פונקציית אוילר ובעיות קשות', short: 'חשבון מודולרי',
          desc: 'חבורות מודולו n, הפיכות, φ(n), יוצרים, לוגריתם בדיד ופירוק לגורמים', minutes: 30, sources: ['c3-crypto-3.pdf'] },
        { id: '19-diffie-hellman', title: 'החלפת מפתחות דיפי-הלמן (Diffie-Hellman)', short: 'דיפי-הלמן',
          desc: 'איך שני צדדים מסכימים על מפתח סודי בערוץ גלוי, ועל מה הביטחון נשען', minutes: 25, sources: ['c3-crypto-3.pdf'] },
        { id: '20-rsa-encryption', title: 'הצפנת RSA', short: 'RSA',
          desc: 'פונקציה חד-כיוונית עם דלת סתרים, יצירת מפתחות, דוגמה מספרית וריפוד', minutes: 30, sources: ['c3-crypto-3.pdf'] },
        { id: '21-digital-signatures', title: 'חתימות דיגיטליות וחתימת RSA', short: 'חתימות דיגיטליות',
          desc: 'חתימה, אימות ואי-התכחשות, ולמה חותמים על הגיבוב של ההודעה', minutes: 25, sources: ['c3-crypto-3.pdf'] }
      ]
    },
    {
      title: 'שלמות ואימות: גיבוב, MAC וחתימות',
      modules: [
        { id: '22-hash-functions-intro', title: 'פונקציות גיבוב: שימושים ותכונות', short: 'פונקציות גיבוב',
          desc: 'מה פונקציית גיבוב קריפטוגרפית עושה, ושלוש דרישות הביטחון שלה', minutes: 20, sources: ['c4-crypto-4.pdf'] },
        { id: '23-collision-resistance-birthday', title: 'עמידות להתנגשויות ופרדוקס יום ההולדת', short: 'פרדוקס יום ההולדת',
          desc: 'למה אפשר למצוא התנגשות בכ-2^(n/2) ניסיונות, והמשמעות לאורך הגיבוב', minutes: 25, sources: ['c4-crypto-4.pdf'] },
        { id: '24-merkle-damgard', title: 'בניית Merkle-Damgård ו-SHA', short: 'Merkle-Damgård',
          desc: 'איך בונים גיבוב להודעה ארוכה מפונקציית דחיסה, ודוגמאות SHA', minutes: 25, sources: ['c4-crypto-4.pdf'] },
        { id: '25-mac-definition', title: 'קוד אימות הודעה (MAC): הגדרה', short: 'MAC',
          desc: 'ההבדל בין גיבוב, MAC וחתימה, מתי MAC בטוח, ולמה CRC לא מספיק', minutes: 25, sources: ['c4-crypto-4.pdf'] },
        { id: '26-mac-constructions', title: 'בניות MAC מצופן בלוקים (ECBC, NMAC, PMAC)', short: 'בניות MAC',
          desc: 'שלוש דרכים לבנות MAC להודעות ארוכות, והפשרה בין סדרתי למקבילי', minutes: 30, sources: ['c4-crypto-4.pdf'] },
        { id: '27-hmac', title: 'HMAC: קוד אימות מפונקציית גיבוב', short: 'HMAC',
          desc: 'למה גיבוב של מפתח והודעה לבד לא בטוח, ואיך HMAC בנוי', minutes: 20, sources: ['c4-crypto-4.pdf'] },
        { id: '28-signature-schemes', title: 'שיטות חתימה: RSA, DSA, ECDSA', short: 'RSA, DSA, ECDSA',
          desc: 'חתימה ואימות בשלוש השיטות, תמיד על הגיבוב של ההודעה', minutes: 25, sources: ['c4-crypto-4.pdf'] },
        { id: '29-mac-timing-attack', title: 'התקפת תזמון על אימות MAC', short: 'תזמון על MAC',
          desc: 'איך השוואה בית אחרי בית מדליפה את התג, ושתי דרכים להגן', minutes: 15, sources: ['c4-crypto-4.pdf'] },
        { id: '30-tls-record-protocol', title: 'הצפנה מאומתת ברשומת TLS', short: 'רשומת TLS',
          desc: 'מבנה רשומת TLS 1.2: מפתחות לכל כיוון, מונים, וקודם MAC ואז הצפנה', minutes: 20, sources: ['c4-crypto-4.pdf'] },
        { id: '31-padding-oracle', title: 'התקפת Padding Oracle', short: 'Padding Oracle',
          desc: 'איך הבדל בין שגיאת ריפוד לשגיאת MAC מאפשר לשחזר את הטקסט הגלוי', minutes: 30, sources: ['c4-crypto-4.pdf'] },
        { id: '32-integrity-lessons', title: 'לקחים: Encrypt-then-MAC, דליפת אורך ו-WEP', short: 'לקחי שלמות',
          desc: 'הסדר הנכון בין הצפנה ל-MAC, מה האורך מסגיר, ולמה WEP נשבר', minutes: 15, sources: ['c4-crypto-4.pdf'] }
      ]
    },
    {
      title: 'תקיפות רשת',
      modules: [
        { id: '33-network-attack-landscape', title: 'מפת התקיפות ברשת: מודל איום ושכבות', short: 'מפת תקיפות הרשת',
          desc: 'מה עובר בדרך כשגולשים לאתר, ובאיזו שכבה אפשר לתקוף', minutes: 25, sources: ['n1-network.pdf'] },
        { id: '34-link-layer-attacks', title: 'תקיפות בשכבת הקו (ARP, MAC)', short: 'שכבת הקו',
          desc: 'רשת מקומית משדרת לכולם: האזנה, הצפת MAC, זיוף MAC והרעלת ARP', minutes: 25, sources: ['n1-network.pdf'] },
        { id: '35-ip-spoofing-dos', title: 'זיוף IP ומתקפות מניעת שירות', short: 'זיוף IP ו-DoS',
          desc: 'שליחה בשם כתובת אחרת, ואיך מגבירים תעבורה כדי להפיל שרת', minutes: 20, sources: ['n1-network.pdf'] },
        { id: '36-dhcp-bgp-dns-poisoning', title: 'הרעלת DHCP, BGP ו-DNS', short: 'DHCP, BGP, DNS',
          desc: 'שלושה פרוטוקולי תשתית שמאמינים לכל מי שעונה, ואיך מנצלים את זה', minutes: 30, sources: ['n1-network.pdf'] },
        { id: '37-nat', title: 'תרגום כתובות (NAT)', short: 'NAT',
          desc: 'איך קופסת NAT מסתירה מחשבים רבים מאחורי כתובת אחת', minutes: 15, sources: ['n1-network.pdf'] },
        { id: '38-tcp-attacks', title: 'תקיפות על TCP: סריקה, הצפת SYN וחטיפה', short: 'תקיפות TCP',
          desc: 'לחיצת היד המשולשת, סריקת פורטים, הצפת SYN וחטיפת חיבור', minutes: 30, sources: ['n1-network.pdf'] },
        { id: '39-nation-state-cases', title: 'מקרים אמיתיים: מדינות ותקלות רשת', short: 'מקרים אמיתיים',
          desc: 'איך ממשלות וטעויות הגדרה השתמשו בחולשות הרשת, כולל נפילת פייסבוק ב-2021', minutes: 25, sources: ['n1-network.pdf'] }
      ]
    },
    {
      title: 'אבטחת הלקוח ו-TLS',
      modules: [
        { id: '40-https-certificates', title: 'HTTPS ותעודות דיגיטליות', short: 'תעודות',
          desc: 'איך הדפדפן יודע שהוא מדבר עם האתר הנכון: רשויות אישור ושרשרת אמון', minutes: 20, sources: ['n2-network-2.pdf'] },
        { id: '41-tls-basics', title: 'יסודות TLS ולחיצת היד', short: 'יסודות TLS',
          desc: 'מה TLS נותן, איך התפתח מ-SSL, ואיך נראית לחיצת היד', minutes: 25, sources: ['n2-network-2.pdf'] },
        { id: '42-beast-crime', title: 'התקפות BEAST ו-CRIME', short: 'BEAST ו-CRIME',
          desc: 'שתי התקפות שהיו ידועות בתיאוריה שנים לפני שהפכו למעשיות', minutes: 15, sources: ['n2-network-2.pdf'] },
        { id: '43-padding-oracle-lucky13', title: 'אורקל ריפוד ו-Lucky 13 ב-TLS', short: 'Lucky 13',
          desc: 'איך הבדל זמן זעיר בבדיקת הריפוד חושף את הטקסט הגלוי', minutes: 35, sources: ['n2-network-2.pdf'] },
        { id: '44-rc4-attacks', title: 'התקפות על RC4 ב-TLS', short: 'RC4 ב-TLS',
          desc: 'הטיות סטטיסטיות בזרם המפתח של RC4, ולמה הוא הוצא מ-TLS', minutes: 30, sources: ['n2-network-2.pdf'] },
        { id: '45-tls13', title: 'TLS 1.3 והמצב היום', short: 'TLS 1.3',
          desc: 'מה הוסר, מה השתפר, ואיך בודקים את הדפדפן', minutes: 15, sources: ['n2-network-2.pdf'] }
      ]
    },
    {
      title: 'אבטחת אפליקציות ווב',
      modules: [
        { id: '46-sql-injection', title: 'הזרקת SQL (SQL Injection)', short: 'הזרקת SQL',
          desc: 'קלט שנכנס ישר לשאילתה משנה אותה, ושאילתה עם פרמטרים עוצרת את זה', minutes: 20, sources: ['n4-network-4.pdf'] },
        { id: '47-same-origin-policy', title: 'מודל הדפדפן ומדיניות אותו מקור (Same Origin Policy)', short: 'אותו מקור',
          desc: 'מה נטען בדף, ממי, ולמה סקריפט מאתר אחד לא ניגש לאתר אחר', minutes: 30, sources: ['n4-network-4.pdf'] },
        { id: '48-cookies', title: 'עוגיות HTTP (Cookies)', short: 'עוגיות',
          desc: 'מה עוגייה מכילה, הדגלים שלה, ואיך היא נגנבת', minutes: 25, sources: ['n4-network-4.pdf'] },
        { id: '49-http-sessions', title: 'ניהול מושב ב-HTTP (Sessions)', short: 'מושבים',
          desc: 'HTTP חסר מצב, אז מזהה מושב נושא את הכניסה, ומי שמחזיק בו נכנס', minutes: 20, sources: ['n4-network-4.pdf'] },
        { id: '50-xss-types', title: 'הזרקת סקריפטים בין אתרים (XSS)', short: 'XSS',
          desc: 'שלושת הסוגים: מאוחסן, משתקף ומבוסס DOM', minutes: 25, sources: ['n4-network-4.pdf'] },
        { id: '51-xss-defenses-csp', title: 'הגנות מפני XSS ומדיניות אבטחת תוכן (CSP)', short: 'הגנות XSS ו-CSP',
          desc: 'סינון, קידוד בפלט, אימות בקלט, ומדיניות שקובעת מאיפה מותר לטעון סקריפט', minutes: 25, sources: ['n4-network-4.pdf'] },
        { id: '52-csrf', title: 'זיוף בקשות בין אתרים (CSRF)', short: 'CSRF',
          desc: 'אתר זר גורם לדפדפן המחובר שלך לבצע פעולה, ואסימון אקראי עוצר זאת', minutes: 20, sources: ['n4-network-4.pdf'] },
        { id: '53-owasp-and-web-homework', title: 'OWASP ותרגיל הבית בווב', short: 'OWASP',
          desc: 'סטטיסטיקת חולשות ווב, והמשימות של תרגיל הבית', minutes: 15, sources: ['n4-network-4.pdf'] }
      ]
    },
    {
      title: 'אנונימיות ומנגנוני הגנה ברשת',
      modules: [
        { id: '54-tor-onion-routing', title: 'ניתוב בצל ו-Tor', short: 'Tor',
          desc: 'איך Tor מסתיר מי מדבר עם מי בעזרת שכבות הצפנה', minutes: 20, sources: ['n3-network-3.pdf'] },
        { id: '55-tor-hidden-services', title: 'שירותים נסתרים ב-Tor', short: 'שירותים נסתרים',
          desc: 'איך שרת onion מקבל חיבורים בלי לחשוף את הכתובת שלו', minutes: 20, sources: ['n3-network-3.pdf'] },
        { id: '56-vpn-tunneling', title: 'רשת פרטית וירטואלית ומנהור (VPN)', short: 'VPN',
          desc: 'איך מחברים שני אתרים דרך האינטרנט בצינור מוצפן', minutes: 15, sources: ['n3-network-3.pdf'] },
        { id: '57-key-distribution-kerberos', title: 'הפצת מפתחות וקרברוס (Kerberos)', short: 'קרברוס',
          desc: 'למה צריך שרת מפתחות מרכזי, ואיך כרטיסים מחליפים סיסמאות', minutes: 25, sources: ['n3-network-3.pdf'] },
        { id: '58-zero-trust-firewalls', title: 'אפס אמון וארכיטקטורת חומת אש', short: 'אפס אמון',
          desc: 'לא סומכים על אף אחד, ומפרידים את הרשת לאזורים', minutes: 25, sources: ['n3-network-3.pdf'] },
        { id: '59-firewall-policy-rules', title: 'כללי חומת אש ומדיניות', short: 'כללי חומת אש',
          desc: 'איך טבלת כללים מחליטה אילו חבילות עוברות', minutes: 15, sources: ['n3-network-3.pdf'] }
      ]
    },
    {
      title: 'קוד מאובטח',
      modules: [
        { id: '60-variable-overflow', title: 'גלישת חוצץ וגלישת משתנה (Buffer Overflow)', short: 'גלישת חוצץ',
          desc: 'קלט ארוך מהמקום שהוקצה לו דורס את מה שנמצא לידו בזיכרון', minutes: 20, sources: ['s1-secure-coding.pdf'] },
        { id: '61-stack-frames-x86', title: 'המחסנית וקריאה לפונקציה ב-x86', short: 'מסגרת מחסנית',
          desc: 'איך נבנית מסגרת מחסנית: רגיסטרים, כתובת חזרה ומשתנים מקומיים', minutes: 30, sources: ['s1-secure-coding.pdf'] },
        { id: '62-return-address-overwrite', title: 'דריסת כתובת החזרה (Stack Smashing)', short: 'דריסת כתובת החזרה',
          desc: 'איך גלישה במחסנית מגיעה לכתובת החזרה ומשנה לאן התוכנית קופצת', minutes: 25, sources: ['s1-secure-coding.pdf'] },
        { id: '63-why-defense-is-hard', title: 'למה הגנה קשה', short: 'למה הגנה קשה',
          desc: 'תיקון באג אחד לא מספיק: עדיף הגנה שמחסלת מחלקה שלמה של באגים', minutes: 15, sources: ['s1-secure-coding.pdf'] },
        { id: '64-stack-canary-safe-stack', title: 'קנרית מחסנית ומחסנית בטוחה', short: 'קנרית מחסנית',
          desc: 'ערך שמירה לפני כתובת החזרה, ומחסנית נפרדת למה שחשוב', minutes: 25, sources: ['s1-secure-coding.pdf'] },
        { id: '65-aslr-dep-sandbox', title: 'ASLR, DEP וארגז חול', short: 'ASLR ו-DEP',
          desc: 'הגנות כלליות: להסתיר כתובות, לאסור הרצה מהמחסנית, ולכלוא את התוכנית', minutes: 30, sources: ['s1-secure-coding.pdf'] },
        { id: '66-timing-attacks', title: 'התקפות תזמון', short: 'התקפות תזמון',
          desc: 'השוואה שעוצרת בתו השגוי הראשון מדליפה בזמן התגובה כמה תווים נכונים', minutes: 15, sources: ['s1-secure-coding.pdf'] }
      ]
    },
    {
      title: 'אבטחת מערכת ההפעלה ובידוד',
      modules: [
        { id: '67-least-privilege-os', title: 'עקרון ההרשאה המינימלית ותפקיד מערכת ההפעלה', short: 'הרשאה מינימלית',
          desc: 'למה מגבילים כל רכיב למה שהוא צריך, ואיך מערכת ההפעלה אוכפת את זה', minutes: 20, sources: ['s2-system-2.pdf'] },
        { id: '68-unix-access-control', title: 'הפרדת הרשאות ביוניקס', short: 'הרשאות ביוניקס',
          desc: 'משתמשים, הרשאות קבצים ובידוד תהליכים', minutes: 30, sources: ['s2-system-2.pdf'] },
        { id: '69-setuid-and-chroot', title: 'החלפת זהות וכלא chroot', short: 'setuid ו-chroot',
          desc: 'איך תהליך מקבל ומוריד הרשאות, למה setuid מסוכן, ומה chroot נותן', minutes: 25, sources: ['s2-system-2.pdf'] },
        { id: '70-sandbox-types-seccomp', title: 'ארגזי חול וסינון קריאות מערכת (seccomp)', short: 'ארגזי חול',
          desc: 'דרכים לכלוא תוכנית: סינון קריאות מערכת ובקרת גישה חובה', minutes: 30, sources: ['s2-system-2.pdf'] },
        { id: '71-vms-and-containers', title: 'מכונות וירטואליות ומכולות', short: 'VM ומכולות',
          desc: 'שתי דרכים לבודד תוכנה: וירטואליזציה של חומרה ובידוד בתוך מערכת ההפעלה', minutes: 20, sources: ['s2-system-2.pdf'] },
        { id: '72-namespaces-cgroups-capabilities', title: 'מרחבי שמות, קבוצות בקרה ויכולות', short: 'אבני הבניין של מכולה',
          desc: 'namespaces, cgroups ו-capabilities: שלוש אבני הבניין של מכולה', minutes: 30, sources: ['s2-system-2.pdf'] },
        { id: '73-vm-vs-container-tradeoffs', title: 'מכונה וירטואלית מול מכולה: אבטחה וביצועים', short: 'VM מול מכולה',
          desc: 'מתי מכונה וירטואלית ומתי מכולה, ומה המחיר של כל אחת', minutes: 15, sources: ['s2-system-2.pdf'] }
      ]
    },
    {
      title: 'נוזקות ואנטי-וירוס',
      modules: [
        { id: '74-malware-types', title: 'סוגי נוזקות: וירוס, תולעת, סוס טרויאני', short: 'סוגי נוזקות',
          desc: 'שלוש דרכים שבהן נוזקה מתפשטת, ודוגמאות היסטוריות', minutes: 25, sources: ['malware.pdf'] },
        { id: '75-malware-purposes', title: 'למה כותבים נוזקות', short: 'מטרות נוזקות',
          desc: 'גניבה, התחזות, ריגול ולוחמת סייבר', minutes: 15, sources: ['malware.pdf'] },
        { id: '76-antivirus-signatures', title: 'אנטי-וירוס וחתימות, ואיך נוזקה מסתתרת', short: 'אנטי-וירוס',
          desc: 'סריקה לפי חתימות, ודרכי ההסתתרות של נוזקות', minutes: 20, sources: ['malware.pdf'] },
        { id: '77-polymorphic-metamorphic', title: 'וירוסים פולימורפיים ומטמורפיים', short: 'פולימורפיים',
          desc: 'מרוץ החתול והעכבר: הצפנה, אריזה ושכתוב קוד מול סריקה בזיכרון', minutes: 25, sources: ['malware.pdf'] },
        { id: '78-rootkits', title: 'רוטקיטים: תקיפת האנטי-וירוס ומערכת ההפעלה', short: 'רוטקיטים',
          desc: 'נוזקה שמעוורת את מי שמחפש אותה', minutes: 20, sources: ['malware.pdf'] }
      ]
    },
    {
      title: 'מבחני תרגול',
      modules: [
        { id: '79-exam-2024-a', title: 'מבחן תרגול 2024, מועד א׳', short: 'תרגול 2024 א׳',
          desc: 'השאלות של מבחן התרגול עם התשובות שבקובץ, והערות היכן התשובה שגויה', minutes: 45, sources: ['exam-2024-a.docx'] },
        { id: '80-exam-2024-b', title: 'מבחן תרגול 2024, מועד ב׳', short: 'תרגול 2024 ב׳',
          desc: 'השאלות של מבחן התרגול עם התשובות שבקובץ, וקישור לפרק של כל שאלה', minutes: 45, sources: ['exam-2024-b.docx'] },
        { id: '81-sample-exam', title: 'מבחן תרגול לדוגמה', short: 'תרגול לדוגמה',
          desc: 'מבחן תרגול בשלושה תחומים, עם התשובות שבקובץ והערות', minutes: 40, sources: ['sample-exam.docx'] },
        { id: '82-practice-questions', title: 'שאלות לתרגול לפי נושא', short: 'שאלות לתרגול',
          desc: 'רשימת שאלות התרגול של הקורס, מסודרות לפי נושא ועם הפניה לפרק', minutes: 30, sources: ['question-list.docx'] },
        { id: '83-exam-map', title: 'מפת המבחן: מה נשאל הכי הרבה', short: 'מפת המבחן',
          desc: 'אילו נושאים חוזרים במבחני התרגול ובשאלות התרגול, כמה משקל לכל אחד, ואיפה ללמוד אותו באתר', minutes: 15,
          sources: ['exam-2024-a.docx', 'exam-2024-b.docx', 'sample-exam.docx', 'question-list.docx'] },
        { id: '84-mock-exam-easy', title: 'מבחן תרגול: רמה קלה', short: 'מבחן תרגול: קל',
          desc: 'מבחן תרגול שנכתב לאתר בתבנית של מבחני התרגול: הפעלה של רעיון אחד על מקרה קטן, עם פתרונות מאחורי כפתור', minutes: 60,
          sources: ['c1-crypto-1.pdf', 'c2-crypto-2.pdf', 'c3-crypto-3.pdf', 'c4-crypto-4.pdf', 'n1-network.pdf', 'n2-network-2.pdf', 'n3-network-3.pdf', 'n4-network-4.pdf', 's1-secure-coding.pdf', 's2-system-2.pdf', 'malware.pdf'] },
        { id: '85-mock-exam-medium', title: 'מבחן תרגול: רמה בינונית', short: 'מבחן תרגול: בינוני',
          desc: 'מבחן תרגול שנכתב לאתר: להסביר, להשוות ולחשב חישובים קטנים, עם פתרונות מאחורי כפתור', minutes: 90,
          sources: ['c1-crypto-1.pdf', 'c2-crypto-2.pdf', 'c3-crypto-3.pdf', 'c4-crypto-4.pdf', 'n1-network.pdf', 'n2-network-2.pdf', 'n3-network-3.pdf', 'n4-network-4.pdf', 's1-secure-coding.pdf', 's2-system-2.pdf', 'malware.pdf'] },
        { id: '86-mock-exam-hard', title: 'מבחן תרגול: רמה קשה', short: 'מבחן תרגול: קשה',
          desc: 'מבחן תרגול שנכתב לאתר: תרחישים שמחברים כמה נושאים וחישובים במספרים חדשים, עם פתרונות מאחורי כפתור', minutes: 120,
          sources: ['c1-crypto-1.pdf', 'c2-crypto-2.pdf', 'c3-crypto-3.pdf', 'c4-crypto-4.pdf', 'n1-network.pdf', 'n2-network-2.pdf', 'n3-network-3.pdf', 'n4-network-4.pdf', 's1-secure-coding.pdf', 's2-system-2.pdf', 'malware.pdf'] }
      ]
    },
    {
      title: 'בהמשך הסמסטר',
      modules: [
        { soon: true, when: 'מפגש 11', title: 'ארכיטקטורת אבטחה בצד השרת (Server Side Security)',
          desc: 'ארכיטקטורת אבטחה בצד השרת, לפי דוגמאות כמו Apache, Windows IIS, OKWS ו-Google Cloud' }
      ]
    }
  ],

  resources: [
    { group: 'סילבוס', items: [
      { title: 'סילבוס הקורס, תשפ״ז', file: 'syllabus.pdf', pages: 4 }
    ] },
    { group: 'מצגות: מבוא וקריפטוגרפיה', items: [
      { title: 'מבוא: מושגי יסוד', file: 'intro.pdf', pages: 26 },
      { title: 'קריפטוגרפיה 1: צופני זרם', file: 'c1-crypto-1.pdf', pages: 45 },
      { title: 'קריפטוגרפיה 2: צופני בלוקים ואופני הפעלה', file: 'c2-crypto-2.pdf', pages: 61 },
      { title: 'קריפטוגרפיה 3: הצפנה אסימטרית', file: 'c3-crypto-3.pdf', pages: 39 },
      { title: 'קריפטוגרפיה 4: גיבוב, MAC וחתימות', file: 'c4-crypto-4.pdf', pages: 67 }
    ] },
    { group: 'מצגות: רשת', items: [
      { title: 'רשת 1: תקיפות רשת', file: 'n1-network.pdf', pages: 66 },
      { title: 'רשת 2: תעודות ו-TLS', file: 'n2-network-2.pdf', pages: 55 },
      { title: 'רשת 3: אנונימיות ומנגנוני הגנה', file: 'n3-network-3.pdf', pages: 40 },
      { title: 'רשת 4: אבטחת אפליקציות ווב', file: 'n4-network-4.pdf', pages: 88 }
    ] },
    { group: 'מצגות: מערכת', items: [
      { title: 'מערכת 1: קוד מאובטח', file: 's1-secure-coding.pdf', pages: 75 },
      { title: 'מערכת 2: אבטחת מערכת ההפעלה ובידוד', file: 's2-system-2.pdf', pages: 59 },
      { title: 'נוזקות ואנטי-וירוס', file: 'malware.pdf', pages: 48 }
    ] },
    { group: 'מבחנים ושאלות תרגול', items: [
      { title: 'מבחן 2024, מועד א׳', file: 'exam-2024-a.docx' },
      { title: 'מבחן 2024, מועד ב׳', file: 'exam-2024-b.docx' },
      { title: 'מבחן לדוגמה', file: 'sample-exam.docx' },
      { title: 'שאלות באבטחת מידע (רשימת תרגול)', file: 'question-list.docx' }
    ] }
  ]
};
