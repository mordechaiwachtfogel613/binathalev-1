/**
 * BookPod Appendix B — supported book category values.
 *
 * The first column ("value") is the exact string BookPod expects in the
 * `category`/`subcategory` arrays. The Hebrew label is shown in the admin UI.
 *
 * Source: BookPod_API_Documentation_Create_Book_Oct2025_v3 (Appendix B).
 */
export interface BookPodCategoryOption {
  value: string
  label: string
}

export const BOOKPOD_CATEGORIES: BookPodCategoryOption[] = [
  { value: 'Children', label: 'ילדים' },
  { value: 'YoungAdult', label: 'נוער' },
  { value: 'Fiction', label: 'פרוזה / סיפורת' },
  { value: 'NonFiction', label: 'עיון' },
  { value: 'Biography', label: 'ביוגרפיה' },
  { value: 'Memoir', label: 'זיכרונות' },
  { value: 'Poetry', label: 'שירה' },
  { value: 'Drama', label: 'מחזות' },
  { value: 'Religion', label: 'יהדות / דת' },
  { value: 'SelfHelp', label: 'עזרה עצמית' },
  { value: 'Psychology', label: 'פסיכולוגיה' },
  { value: 'Philosophy', label: 'פילוסופיה' },
  { value: 'History', label: 'היסטוריה' },
  { value: 'Politics', label: 'פוליטיקה' },
  { value: 'Science', label: 'מדע' },
  { value: 'Technology', label: 'טכנולוגיה' },
  { value: 'Computers', label: 'מחשבים' },
  { value: 'Business', label: 'עסקים' },
  { value: 'Economics', label: 'כלכלה' },
  { value: 'Marketing', label: 'שיווק' },
  { value: 'Finance', label: 'פיננסים' },
  { value: 'Education', label: 'חינוך' },
  { value: 'Parenting', label: 'הורות' },
  { value: 'Family', label: 'משפחה' },
  { value: 'Cooking', label: 'בישול' },
  { value: 'Health', label: 'בריאות' },
  { value: 'Fitness', label: 'כושר' },
  { value: 'Medicine', label: 'רפואה' },
  { value: 'Travel', label: 'מסעות' },
  { value: 'Nature', label: 'טבע' },
  { value: 'Animals', label: 'בעלי חיים' },
  { value: 'Art', label: 'אמנות' },
  { value: 'Music', label: 'מוזיקה' },
  { value: 'Photography', label: 'צילום' },
  { value: 'Design', label: 'עיצוב' },
  { value: 'Architecture', label: 'אדריכלות' },
  { value: 'Sports', label: 'ספורט' },
  { value: 'Hobbies', label: 'תחביבים' },
  { value: 'Crafts', label: 'מלאכת יד' },
  { value: 'Reference', label: 'ספרי עזר' },
  { value: 'Dictionary', label: 'מילונים' },
  { value: 'Textbook', label: 'ספרי לימוד' },
  { value: 'Academic', label: 'אקדמיה' },
  { value: 'Law', label: 'משפטים' },
  { value: 'Comics', label: 'קומיקס' },
  { value: 'GraphicNovel', label: 'רומן גרפי' },
  { value: 'Mystery', label: 'מסתורין' },
  { value: 'Thriller', label: 'מתח' },
  { value: 'Romance', label: 'רומנטיקה' },
  { value: 'Fantasy', label: 'פנטזיה' },
  { value: 'ScienceFiction', label: 'מדע בדיוני' },
  { value: 'Horror', label: 'אימה' },
]

export const BOOKPOD_LANGUAGES: BookPodCategoryOption[] = [
  { value: 'he', label: 'עברית' },
  { value: 'en', label: 'אנגלית' },
  { value: 'ar', label: 'ערבית' },
  { value: 'ru', label: 'רוסית' },
  { value: 'fr', label: 'צרפתית' },
  { value: 'es', label: 'ספרדית' },
]

export const BOOKPOD_SHEET_TYPES: BookPodCategoryOption[] = [
  { value: 'white70', label: 'לבן 70 גרם' },
  { value: 'white80', label: 'לבן 80 גרם (ברירת מחדל)' },
  { value: 'white90', label: 'לבן 90 גרם' },
  { value: 'white110', label: 'לבן 110 גרם' },
  { value: 'cream80', label: 'שמנת 80 גרם' },
  { value: 'cream110', label: 'שמנת 110 גרם' },
  { value: 'chromo115', label: 'כרומו 115 גרם' },
  { value: 'chromo130', label: 'כרומו 130 גרם' },
  { value: 'chromo170', label: 'כרומו 170 גרם' },
]

export const BOOKPOD_LAMINATIONS: BookPodCategoryOption[] = [
  { value: 'none', label: 'ללא' },
  { value: 'matt', label: 'מט' },
  { value: 'glossy', label: 'מבריק' },
]

export const BOOKPOD_FINISHES: BookPodCategoryOption[] = [
  { value: 'soft', label: 'כריכה רכה' },
  { value: 'hard', label: 'כריכה קשה' },
]

export const BOOKPOD_PRINT_COLORS: BookPodCategoryOption[] = [
  { value: 'bw', label: 'שחור-לבן' },
  { value: 'color', label: 'צבע' },
]

export const BOOKPOD_READING_DIRECTIONS: BookPodCategoryOption[] = [
  { value: 'right', label: 'ימין לשמאל (עברית)' },
  { value: 'left', label: 'שמאל לימין' },
]

export const PAGE_NUMBER_FORMATS: BookPodCategoryOption[] = [
  { value: 'decimal', label: 'מספרים (1, 2, 3)' },
  { value: 'lower-roman', label: 'רומיות קטנות (i, ii, iii)' },
  { value: 'upper-roman', label: 'רומיות גדולות (I, II, III)' },
  { value: 'hebrew', label: 'אותיות עבריות (א, ב, ג)' },
]

export const PAGE_NUMBER_POSITIONS: BookPodCategoryOption[] = [
  { value: 'bottom-center', label: 'תחתית מרכז' },
  { value: 'bottom-left', label: 'תחתית שמאל' },
  { value: 'bottom-right', label: 'תחתית ימין' },
  { value: 'top-center', label: 'עליון מרכז' },
  { value: 'top-left', label: 'עליון שמאל' },
  { value: 'top-right', label: 'עליון ימין' },
]
