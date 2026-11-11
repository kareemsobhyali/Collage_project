// تحويل أيام العمل الإنجليزية إلى نص عربي واضح وسهل القراءة
export function formatWorkingDaysArabic(workingDays?: string | null): string {
  if (!workingDays) return 'يومياً';
  const daysMap: Record<string, string> = {
    SUN: 'الأحد',
    MON: 'الإثنين',
    TUE: 'الثلاثاء',
    WED: 'الأربعاء',
    THU: 'الخميس',
    FRI: 'الجمعة',
    SAT: 'السبت',
  };
  const codes = workingDays
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  if (codes.length >= 7 || codes.length === 0) return 'طوال أيام الأسبوع';
  return codes.map((c) => daysMap[c] || c).join('، ');
}

// تحويل الوقت 24 ساعة إلى 12 ساعة بالعربية (ص / م)
export function formatTime12Arabic(time24?: string | null): string {
  if (!time24) return '';
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  const h = parseInt(parts[0], 10);
  const m = parts[1];
  if (isNaN(h)) return time24;
  if (h === 0) return `12:${m} ص`;
  if (h === 12) return `12:${m} م`;
  if (h > 12) return `${h - 12}:${m} م`;
  return `${h}:${m} ص`;
}

export const ADDRESS_QUICK_CHIPS = [
  'بجوار البوابة',
  'أمام الكافتيريا',
  'مدخل العمارة',
  'بجوار المسجد',
  'اتصل بي عند الوصول',
];

export const SAVE_ADDRESS_PRESETS = [
  { id: 'المنزل', label: 'المنزل', emoji: '🏠' },
  { id: 'السكن', label: 'السكن', emoji: '🏢' },
  { id: 'العمل', label: 'العمل', emoji: '💼' },
  { id: 'الجامعة', label: 'الجامعة', emoji: '🎓' },
  { id: 'أخرى', label: 'اسم آخر', emoji: '📍' },
];

export const ORDER_NOTE_CHIPS = [
  'بدون بصل',
  'زيادة كاتشب',
  'زيادة تومية',
  'الأكل سخن جداً',
  'اتصل عند الوصول',
];

export const checkIsTimeInBranchHours = (
  timeStr: string,
  openingTime?: string | null,
  closingTime?: string | null
): boolean => {
  if (!openingTime || !closingTime || !timeStr) return true;
  const targetParts = timeStr.split(':').map(Number);
  const openParts = openingTime.split(':').map(Number);
  const closeParts = closingTime.split(':').map(Number);
  if (targetParts.length < 2 || openParts.length < 2 || closeParts.length < 2) return true;
  if (isNaN(targetParts[0]) || isNaN(openParts[0]) || isNaN(closeParts[0])) return true;

  const targetMins = targetParts[0] * 60 + (targetParts[1] || 0);
  const openMins = openParts[0] * 60 + (openParts[1] || 0);
  const closeMins = closeParts[0] * 60 + (closeParts[1] || 0);

  if (openMins === closeMins) return true;

  if (closeMins > openMins) {
    return targetMins >= openMins && targetMins <= closeMins;
  } else {
    // فترة مسائية تمتد لما بعد منتصف الليل (مثلاً: 18:00 إلى 02:00)
    return targetMins >= openMins || targetMins <= closeMins;
  }
};

// فحص صلاحية أيام وأوقات عرض التوصيل المجاني
export const checkIsFreeDeliveryValid = (
  daysStr?: string | null,
  startTime?: string | null,
  endTime?: string | null,
  scheduledTimeStr?: string | null,
  isScheduled?: boolean
): boolean => {
  const now = new Date();
  const dayIndex = now.getDay();
  const dayCodes = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const currentCode = dayCodes[dayIndex];
  const arabicDays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const arabicAlt = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس', 'الجمعة', 'السبت'];

  if (daysStr && daysStr.trim()) {
    const raw = daysStr.trim();
    const upperRaw = raw.toUpperCase();
    const matchesDay =
      upperRaw.includes(currentCode) ||
      raw.includes(arabicDays[dayIndex]) ||
      raw.includes(arabicAlt[dayIndex]) ||
      raw.split(',').map((s) => s.trim()).includes(String(dayIndex));
    if (!matchesDay) return false;
  }

  if (startTime && endTime && startTime.trim() && endTime.trim()) {
    const sParts = startTime.trim().split(':').map(Number);
    const eParts = endTime.trim().split(':').map(Number);
    if (sParts.length >= 2 && eParts.length >= 2 && !isNaN(sParts[0]) && !isNaN(eParts[0])) {
      const sMins = sParts[0] * 60 + (sParts[1] || 0);
      const eMins = eParts[0] * 60 + (eParts[1] || 0);
      if (sMins !== eMins) {
        let currentMins = now.getHours() * 60 + now.getMinutes();
        if (isScheduled && scheduledTimeStr) {
          const parts = scheduledTimeStr.split(':').map(Number);
          if (parts.length >= 2 && !isNaN(parts[0])) {
            currentMins = parts[0] * 60 + (parts[1] || 0);
          }
        }

        if (eMins > sMins) {
          if (currentMins < sMins || currentMins > eMins) return false;
        } else {
          if (currentMins < sMins && currentMins > eMins) return false;
        }
      }
    }
  }

  return true;
};
