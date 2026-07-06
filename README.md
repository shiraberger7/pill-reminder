# תזכורת גלולה

אפליקציית PWA אישית לתזכורת יומית לקיחת גלולה + לוח שנה למעקב מחזור.
כל הקבצים בתיקייה הזו הם כל מה שצריך — בלי שרת, בלי התקנות, בלי בנייה (build).

## איך מעלים את זה לאינטרנט לצמיתות (GitHub Pages, בחינם)

**שלב 1 - יצירת חשבון GitHub** (אם עוד אין לך)
לכי ל-https://github.com/signup והירשמי.

**שלב 2 - יצירת ריפו חדש**
1. לחצי על ה-+ למעלה מימין ← New repository
2. תני שם, למשל `pill-reminder`
3. סמני **Public**
4. **אל תסמני** "Add a README file" (יש לנו כבר אחד)
5. Create repository

**שלב 3 - העלאת הקבצים**
1. בדף הריפו החדש לחצי על **uploading an existing file** (או Add file ← Upload files)
2. גררי לתוכו את **כל** הקבצים מהתיקייה הזו (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, וגם את הקובץ הזה `README.md`)
3. Commit changes

**שלב 4 - הפעלת GitHub Pages**
1. בריפו: Settings ← בתפריט הצד Pages
2. תחת "Build and deployment" ← Source: **Deploy from a branch**
3. Branch: **main**, תיקייה: **/ (root)** ← Save
4. חכי דקה-שתיים, ורעננו את הדף - יופיע קישור כמו:
   `https://<שם-המשתמש-שלך>.github.io/pill-reminder/`

**שלב 5 - התקנה בטלפון**
פתחי את הקישור הזה בדפדפן בטלפון ← "הוספה למסך הבית" (Safari: שיתוף ← Add to Home Screen; Chrome: תפריט ← Add to Home screen).
מעכשיו האתר הזה זמין לצמיתות, גם כשהמחשב כבוי.

## עדכונים בעתיד

כל שינוי עתידי בקבצים האלה צריך להיות מועלה מחדש לריפו (Upload files ← גררי את הקבצים המעודכנים ← Commit), כדי שהאתר החי יתעדכן.
