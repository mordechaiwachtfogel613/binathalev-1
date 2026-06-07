# תכונת שיתוף אבחונים - תיעוד

## סקירה כללית

תכונת השיתוף המשופרת מאפשרת למשתמשים לשתף את תוצאות האבחון שלהם בכל פלטפורמה אפשרית, עם ממשק משתמש אינטואיטיבי ומגוון רחב של אפשרויות.

## רכיבים

### ShareMenu Component

רכיב מודולרי המספק ממשק שיתוף מקיף עם האפשרויות הבאות:

#### פלטפורמות שיתוף נתמכות:

1. **WhatsApp** - שיתוף ישיר דרך WhatsApp Web/App
2. **Telegram** - שיתוף ישיר דרך Telegram
3. **Facebook** - שיתוף דרך Facebook Sharer
4. **Messenger** - שיתוף דרך Facebook Messenger
5. **LinkedIn** - שיתוף מקצועי ב-LinkedIn
6. **Twitter (X)** - שיתוף ציוצים
7. **Email** - שליחה באימייל עם תבנית מוכנה
8. **SMS** - שליחה ב-SMS (תמיכה במובייל)
9. **Viber** - שיתוף דרך Viber
10. **Instagram** - העתקת קישור עם הנחיות לשיתוף
11. **QR Code** - יצירת קוד QR לסריקה קלה

#### תכונות נוספות:

- **שיתוף מהיר נייטיב** - שימוש ב-Web Share API במכשירים ניידים
- **העתקת קישור** - העתקה מהירה של הקישור ללוח
- **שמירת טקסט** - ייצוא פרטי השיתוף לקובץ טקסט
- **QR Code** - יצירה אוטומטית של קוד QR למעבר מהיר

## שימוש

### דוגמה בסיסית:

```tsx
import ShareMenu from '@/components/ShareMenu'

function MyComponent() {
  const [showShare, setShowShare] = useState(false)

  return (
    <>
      <button onClick={() => setShowShare(true)}>
        שתף
      </button>
      
      {showShare && (
        <ShareMenu
          diagnosisId="diagnosis-123"
          title="האבחון שלי"
          shareUrl="https://example.com/share/abc123" // אופציונלי
          onClose={() => setShowShare(false)}
        />
      )}
    </>
  )
}
```

### Props:

- `diagnosisId` (string, required) - מזהה האבחון
- `title` (string, required) - כותרת האבחון לשיתוף
- `shareUrl` (string, optional) - URL מותאם אישית לשיתוף. אם לא מסופק, ייווצר אוטומטית
- `onClose` (function, required) - פונקציה לסגירת המודל

## אינטגרציה בדפים

### DiagnosisResultPage

דף תוצאות האבחון כולל כפתור שיתוף בולט שפותח את תפריט השיתוף:

```tsx
<button onClick={() => setShowShareMenu(true)}>
  <Share2 size={18} />
  שיתוף
</button>
```

### UserDashboardPage

בדשבורד המשתמש, כל אבחון מושלם כולל כפתור שיתוף מהיר:

```tsx
<Button onClick={() => {
  setShareMenuDiagnosisId(item.id)
  setShareMenuTitle(item.productTitle)
}}>
  <Share2 className="w-4 h-4" />
  שתף
</Button>
```

### SharedResultPage

אפילו בדפים משותפים, משתמשים יכולים לשתף הלאה את התוצאות:

```tsx
<Button onClick={() => setShowShareMenu(true)}>
  <Share2 className="w-4 h-4" />
  שתף
</Button>
```

## תכונות מיוחדות

### Web Share API

הרכיב מזהה אוטומטית אם המכשיר תומך ב-Web Share API (בעיקר מכשירים ניידים) ומציג אפשרות "שיתוף מהיר" שפותחת את תפריט השיתוף המקורי של המכשיר.

### Fallback למובייל/דסקטופ

עבור פיצ'רים כמו SMS:
- במובייל: פותח את אפליקציית ה-SMS עם הטקסט מוכן
- בדסקטופ: מעתיק את הטקסט ומציג הודעה למשתמש

### QR Code

משתמש ב-API חיצוני (qrserver.com) ליצירת קודי QR באופן דינמי ללא צורך בספריות נוספות.

## עיצוב ו-UX

- **צבעים ייחודיים** - כל פלטפורמה בעלת צבע מזהה משלה
- **אנימציות חלקות** - hover effects ו-transitions לחוויית משתמש משופרת
- **responsive** - עובד מצוין גם במובייל וגם בדסקטופ
- **RTL Support** - תמיכה מלאה בעברית מימין לשמאל
- **נגישות** - כפתורים ברורים עם אייקונים ותוויות

## טכנולוגיות

- React + TypeScript
- Lucide Icons
- Tailwind CSS
- Web APIs (Clipboard, Share)
- External QR Code API

## תאימות דפדפנים

- Chrome/Edge: תמיכה מלאה
- Firefox: תמיכה מלאה
- Safari: תמיכה מלאה כולל Web Share API
- Mobile browsers: תמיכה מלאה עם תכונות מובייל נוסxxxxxxxxn## הערות למפתחים

1. ה-`shareUrl` יכול להיות מותאם אישית לכל צורך (למשל, קישור משותף קיים)
2. ניתן להוסיף פלטפורמות נוסxxx בקלות על ידי הוספה למערך `shareOptions`
3. כל פונקציות השיתוף פועלות בצד הלקוח ללא צורך בשרת
4. הרכיב מטפל בכל ה-edge cases (למשל, דפדפן לא תומך ב-share API)

## שיפורים עתידיים אפשריים

- [ ] אינטגרציה עם URL shortener (Bitly, TinyURL)
- [ ] שמירה והצגת סטטיסטיקות שיתוף
- [ ] תבניות שיתוף מותאמות אישית
- [ ] שיתוף עם תמונת preview מותאמת
- [ ] תמיכה ב-deep links לאפליקציות מובייל
- [ ] שיתוף ב-Stories (Instagram, Facebook)

## תמיכה

לשאלות או בעיות, אנא פנה לצוות הפיתוח.
