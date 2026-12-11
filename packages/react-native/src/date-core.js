// Calendar dates for Monodot date pickers. Pure functions, no React, no Intl (works on Hermes).
// Shared with React Native (copied by npm run sync:native).
// A date is an ISO string 'YYYY-MM-DD': a calendar day with no time zone. "Today" is the date in India (IST, UTC+05:30, no DST).

const pad = (n) => String(n).padStart(2, '0');
const IST_MS = 330 * 60000;

/** 'YYYY-MM-DD' -> { y, m (1-12), d } or null when it is not a real date. */
export function parseISODate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''));
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  return { y, m: mo, d };
}
export const toISODate = (y, m, d) => `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;
export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInMonth = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
const utc = (iso) => { const p = parseISODate(iso); return Date.UTC(p.y, p.m - 1, p.d); };
const fromUTC = (t) => { const x = new Date(t); return toISODate(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); };

/** Today's date in India, whatever the device time zone. */
export const todayIST = (now = Date.now()) => fromUTC(+now + IST_MS);
export const addDays = (iso, n) => fromUTC(utc(iso) + n * 86400000);
/** Adds months; the day is clamped (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso, n) {
  const p = parseISODate(iso); const idx = p.y * 12 + (p.m - 1) + n; const y = Math.floor(idx / 12), m = (idx % 12) + 1;
  return toISODate(y, m, Math.min(p.d, daysInMonth(y, m)));
}
export const compareDates = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // ISO strings sort as dates
export const weekday = (iso) => new Date(utc(iso)).getUTCDay(); // 0 = Sunday
export const startOfMonth = (iso) => iso.slice(0, 8) + '01';
export const endOfMonth = (iso) => { const p = parseISODate(iso); return toISODate(p.y, p.m, daysInMonth(p.y, p.m)); };
export const startOfWeek = (iso, weekStart = 0) => addDays(iso, -((weekday(iso) - weekStart + 7) % 7));
export const endOfWeek = (iso, weekStart = 0) => addDays(startOfWeek(iso, weekStart), 6);
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);
export const clampDate = (iso, min, max) => (min && iso < min ? min : max && iso > max ? max : iso);
export const inRange = (iso, start, end) => !!start && !!end && iso >= start && iso <= end;

/** 6 weeks x 7 days for the month of `iso`. weekStart: 0 = Sunday (India, CLDR), 1 = Monday. */
export function monthGrid(iso, weekStart = 0) {
  const first = startOfWeek(startOfMonth(iso), weekStart); const month = iso.slice(0, 7);
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, i) => { const d = addDays(first, w * 7 + i); return { date: d, outside: d.slice(0, 7) !== month }; }));
}

/** Indian financial year (1 April to 31 March) containing `iso`. */
export function financialYear(iso) {
  const p = parseISODate(iso); const y = p.m >= 4 ? p.y : p.y - 1;
  return { start: toISODate(y, 4, 1), end: toISODate(y + 1, 3, 31), label: `FY ${y}-${pad((y + 1) % 100)}` };
}

export const LABELS = {
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    daysShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    prevMonth: 'Previous month', nextMonth: 'Next month', today: 'Today', clear: 'Clear', apply: 'Apply', cancel: 'Cancel',
    start: 'Start date', end: 'End date', choose: 'Choose dates', chooseDate: 'Choose date', error: 'Error:', selected: 'selected', presets: 'Quick ranges',
    format: 'DD/MM/YYYY', invalid: 'Enter a real date, like 31/03/2027', beforeMin: 'Date must be on or after', afterMax: 'Date must be on or before', order: 'End date must be on or after the start date',
    p: { today: 'Today', yesterday: 'Yesterday', last7: 'Last 7 days', last30: 'Last 30 days', thisMonth: 'This month', lastMonth: 'Last month', thisFY: 'This financial year', lastFY: 'Last financial year' },
  },
  hi: {
    months: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    monthsShort: ['जन॰', 'फ़र॰', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल॰', 'अग॰', 'सित॰', 'अक्टू॰', 'नव॰', 'दिस॰'],
    days: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    daysShort: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    prevMonth: 'पिछला महीना', nextMonth: 'अगला महीना', today: 'आज', clear: 'हटाएँ', apply: 'लागू करें', cancel: 'रद्द करें',
    start: 'शुरू की तारीख़', end: 'आख़िरी तारीख़', choose: 'तारीख़ें चुनें', chooseDate: 'तारीख़ चुनें', error: 'त्रुटि:', selected: 'चुनी गई', presets: 'तुरंत चुनें',
    format: 'दिन/महीना/साल', invalid: 'सही तारीख़ लिखें, जैसे 31/03/2027', beforeMin: 'तारीख़ इससे पहले की नहीं हो सकती:', afterMax: 'तारीख़ इसके बाद की नहीं हो सकती:', order: 'आख़िरी तारीख़ शुरू की तारीख़ से पहले नहीं हो सकती',
    p: { today: 'आज', yesterday: 'कल', last7: 'पिछले 7 दिन', last30: 'पिछले 30 दिन', thisMonth: 'इस महीने', lastMonth: 'पिछले महीने', thisFY: 'इस वित्त वर्ष', lastFY: 'पिछले वित्त वर्ष' },
  },
};
export const labelsFor = (locale) => (String(locale || 'en').toLowerCase().startsWith('hi') ? LABELS.hi : LABELS.en);

/** numeric: 10/12/2026 · medium: 10 Dec 2026 · long: Thursday, 10 December 2026. Hindi keeps Western digits (CLDR hi default). */
export function formatDate(iso, { style = 'medium', locale = 'en' } = {}) {
  const p = parseISODate(iso); if (!p) return '';
  const L = labelsFor(locale);
  if (style === 'numeric') return `${pad(p.d)}/${pad(p.m)}/${p.y}`;
  if (style === 'long') return `${L.days[weekday(iso)]}, ${p.d} ${L.months[p.m - 1]} ${p.y}`;
  if (style === 'month') return `${L.months[p.m - 1]} ${p.y}`;
  return `${p.d} ${L.monthsShort[p.m - 1]} ${p.y}`;
}
export function formatDateRange(start, end, opts = {}) {
  if (!start) return '';
  if (!end || start === end) return formatDate(start, opts);
  return `${formatDate(start, opts)} – ${formatDate(end, opts)}`;
}

/** Typed dates: 31/03/2027, 31-3-2027, 31.03.27, 2027-03-31. Day first (India). Returns ISO or null. */
export function parseDateInput(text) {
  const s = String(text ?? '').trim();
  if (parseISODate(s)) return s;
  const m = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2}|\d{4})$/.exec(s);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const iso = toISODate(y, +m[2], +m[1]);
  return parseISODate(iso) ? iso : null;
}

/** Common ranges, relative to today in IST. */
export function rangePresets(today = todayIST(), locale = 'en') {
  const L = labelsFor(locale).p; const fy = financialYear(today); const lfy = financialYear(addDays(fy.start, -1)); const lm = addMonths(startOfMonth(today), -1);
  return [
    { id: 'today', label: L.today, start: today, end: today },
    { id: 'yesterday', label: L.yesterday, start: addDays(today, -1), end: addDays(today, -1) },
    { id: 'last7', label: L.last7, start: addDays(today, -6), end: today },
    { id: 'last30', label: L.last30, start: addDays(today, -29), end: today },
    { id: 'thisMonth', label: L.thisMonth, start: startOfMonth(today), end: today },
    { id: 'lastMonth', label: L.lastMonth, start: lm, end: endOfMonth(lm) },
    { id: 'thisFY', label: `${L.thisFY} (${fy.label})`, start: fy.start, end: today },
    { id: 'lastFY', label: `${L.lastFY} (${lfy.label})`, start: lfy.start, end: lfy.end },
  ];
}
