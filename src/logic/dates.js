// كل التواريخ في التطبيق تُخزَّن كنص بصيغة YYYY-MM-DD بالتوقيت المحلي
// هذا يجعل المقارنة والترتيب بسيطين ويمنع مشاكل المناطق الزمنية.

const pad = (n) => String(n).padStart(2, '0');

export const MONTH_NAMES = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

export const WEEKDAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  // منتصف النهار لتجنب أي انزياح بسبب التوقيت الصيفي
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(key, n) {
  const date = parseKey(key);
  date.setDate(date.getDate() + n);
  return toKey(date);
}

// عدد الأيام من a إلى b (b - a)
export function diffDays(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/**
 * "اليوم المنطقي": إذا كانت الساعة قبل بداية اليوم (مثلاً 4 فجراً)
 * فما زلنا نعتبر أننا في اليوم السابق — حتى لا ينقلب اليوم عند منتصف الليل.
 */
export function logicalToday(dayStartHour = 4, now = new Date()) {
  const shifted = new Date(now.getTime());
  if (shifted.getHours() < dayStartHour) shifted.setDate(shifted.getDate() - 1);
  return toKey(shifted);
}

export function weekdayOf(key) {
  return parseKey(key).getDay();
}

export function weekStartOf(key, weekStartsOn = 6) {
  const offset = (weekdayOf(key) - weekStartsOn + 7) % 7;
  return addDays(key, -offset);
}

export function weekDays(weekStart) {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function monthOf(key) {
  return key.slice(0, 7);
}

export function yearOf(key) {
  return Number(key.slice(0, 4));
}

export function addMonths(monthKey, n) {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + n, 1, 12);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function monthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function monthName(monthKey) {
  const m = Number(monthKey.split('-')[1]);
  return MONTH_NAMES[m - 1];
}

export function dayLabel(key) {
  const date = parseKey(key);
  return `${WEEKDAY_NAMES[date.getDay()]} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

export function shortDayLabel(key) {
  const date = parseKey(key);
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

export function weekRangeLabel(weekStart) {
  const start = parseKey(weekStart);
  const end = parseKey(addDays(weekStart, 6));
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${end.getDate()} ${MONTH_NAMES[end.getMonth()]}`;
  }
  return `${start.getDate()} ${MONTH_NAMES[start.getMonth()]} – ${end.getDate()} ${MONTH_NAMES[end.getMonth()]}`;
}

export function weekdayInitial(key) {
  const names = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  return names[weekdayOf(key)];
}
