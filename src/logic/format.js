// صياغة الأعداد والمدد باللغة العربية

// "يوم / يومين / 3 أيام / 11 يوماً"
export function daysPhrase(n) {
  if (n === 1) return 'يوم';
  if (n === 2) return 'يومين';
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوماً`;
}

export function tasksPhrase(n) {
  if (n === 0) return 'لا مهام';
  if (n === 1) return 'مهمة واحدة';
  if (n === 2) return 'مهمتان';
  if (n >= 3 && n <= 10) return `${n} مهام`;
  return `${n} مهمة`;
}

export function countPhrase(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

// 90 ← "1س 30د"
export function formatMinutes(total) {
  if (!total) return '0د';
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}س ${m}د`;
  if (h) return `${h}س`;
  return `${m}د`;
}

// العزل (LRI…PDI) يُبقي "17%" بهذا الشكل داخل النص العربي بدل "%17"
export function percent(value) {
  return `⁦${Math.round((value || 0) * 100)}%⁩`;
}
