export interface ShiftWindow {
  open: string;
  close: string;
}

export interface DaySchedule {
  closed: boolean;
  shifts: ShiftWindow[];
}

export interface WeeklySchedule {
  v: 2;
  days: Record<string, DaySchedule>;
}

export const ARABIC_DAYS_ORDERED: { key: string; label: string }[] = [
  { key: '6', label: 'السبت' },
  { key: '0', label: 'الأحد' },
  { key: '1', label: 'الإثنين' },
  { key: '2', label: 'الثلاثاء' },
  { key: '3', label: 'الأربعاء' },
  { key: '4', label: 'الخميس' },
  { key: '5', label: 'الجمعة' },
];

export function createDefaultWeeklySchedule(
  openingTime: string = '09:00',
  closingTime: string = '23:00',
  legacyWorkingDays?: string | null
): WeeklySchedule {
  const wd = (legacyWorkingDays || '').trim();
  const isFridayClosed = wd.includes('السبت - الخميس') || wd.includes('ماعدا الجمعة') || wd.includes('عدا الجمعة');
  const days: Record<string, DaySchedule> = {};
  for (const d of ARABIC_DAYS_ORDERED) {
    days[d.key] = {
      closed: isFridayClosed && d.key === '5',
      shifts: [{ open: openingTime || '09:00', close: closingTime || '23:00' }],
    };
  }
  return { v: 2, days };
}

export function parseWeeklySchedule(
  workingDays?: string | null,
  openingTime?: string | null,
  closingTime?: string | null
): WeeklySchedule {
  if (workingDays && workingDays.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(workingDays);
      if (parsed && parsed.v === 2 && parsed.days && typeof parsed.days === 'object') {
        const normalizedDays: Record<string, DaySchedule> = {};
        for (const d of ARABIC_DAYS_ORDERED) {
          const entry = parsed.days[d.key];
          normalizedDays[d.key] = {
            closed: Boolean(entry?.closed),
            shifts:
              Array.isArray(entry?.shifts) && entry.shifts.length > 0
                ? entry.shifts.map((s: any) => ({
                    open: s?.open || openingTime || '09:00',
                    close: s?.close || closingTime || '23:00',
                  }))
                : [{ open: openingTime || '09:00', close: closingTime || '23:00' }],
          };
        }
        return { v: 2, days: normalizedDays };
      }
    } catch (_e) {}
  }
  return createDefaultWeeklySchedule(openingTime || '09:00', closingTime || '23:00', workingDays);
}

export function isOvernightShift(shift: ShiftWindow): boolean {
  if (!shift.open || !shift.close) return false;
  const [oh, om] = shift.open.split(':').map(Number);
  const [ch, cm] = shift.close.split(':').map(Number);
  if (isNaN(oh) || isNaN(ch)) return false;
  return ch * 60 + (cm || 0) < oh * 60 + (om || 0);
}
