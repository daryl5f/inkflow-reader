import { AppLanguage, ReadingSession, ReadingStats } from '../types/book';

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateKey(daysAgo: number, base: Date = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - daysAgo);
  return toDateKey(d);
}

export function computeCheckInStreak(checkInDates: string[], today: Date = new Date()): number {
  const set = new Set(checkInDates);
  const todayKey = toDateKey(today);
  const yesterdayKey = offsetDateKey(1, today);

  let startOffset = 0;
  if (set.has(todayKey)) {
    startOffset = 0;
  } else if (set.has(yesterdayKey)) {
    startOffset = 1;
  } else {
    return 0;
  }

  let streak = 0;
  while (set.has(offsetDateKey(startOffset + streak, today))) {
    streak += 1;
  }
  return streak;
}

export interface DayBarItem {
  dateKey: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

export function getLast7DaysBars(
  stats: ReadingStats,
  lang: AppLanguage,
  today: Date = new Date()
): DayBarItem[] {
  const zhDays = ['日', '一', '二', '三', '四', '五', '六'];
  const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const labels = lang === 'zh' ? zhDays : enDays;

  const bars: DayBarItem[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = toDateKey(d);
    const secs = stats.dailySeconds[key] ?? 0;
    bars.push({
      dateKey: key,
      label: offset === 0 ? (lang === 'zh' ? '今日' : 'Today') : labels[d.getDay()],
      minutes: Math.round(secs / 60),
      isToday: offset === 0,
    });
  }
  return bars;
}

export interface CalendarCell {
  day: number | null;
  dateKey?: string;
  checkedIn?: boolean;
  minutes?: number;
  isToday?: boolean;
}

export function buildMonthCalendar(
  stats: ReadingStats,
  today: Date = new Date()
): { year: number; month: number; cells: CalendarCell[]; checkedCount: number } {
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const firstDayWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const todayKey = toDateKey(today);
  const checkInSet = new Set(stats.checkInDates);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < firstDayWeekday; i += 1) {
    cells.push({ day: null });
  }

  let checkedCount = 0;
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const minutes = Math.round((stats.dailySeconds[key] ?? 0) / 60);
    const checkedIn = checkInSet.has(key) || minutes > 0;
    if (checkedIn) checkedCount += 1;
    cells.push({
      day,
      dateKey: key,
      checkedIn,
      minutes,
      isToday: key === todayKey,
    });
  }

  return { year, month, cells, checkedCount };
}

export function formatDurationReadable(totalSeconds: number, lang: AppLanguage): string {
  const totalMins = Math.round(totalSeconds / 60);
  if (totalMins < 60) {
    return lang === 'zh' ? `${totalMins} 分钟` : `${totalMins}m`;
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (lang === 'zh') {
    return mins > 0 ? `${hours} 小时 ${mins} 分` : `${hours} 小时`;
  }
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function buildSampleReadingStats(now: Date = new Date()): ReadingStats {
  const d0 = offsetDateKey(0, now);
  const d1 = offsetDateKey(1, now);
  const d2 = offsetDateKey(2, now);
  const d3 = offsetDateKey(3, now);
  const d4 = offsetDateKey(4, now);
  const d6 = offsetDateKey(6, now);

  const dailySeconds: Record<string, number> = {
    [d6]: 22 * 60,
    [d4]: 35 * 60,
    [d3]: 28 * 60,
    [d2]: 42 * 60,
    [d1]: 31 * 60,
    [d0]: 18 * 60,
  };

  const checkInDates = [d6, d4, d3, d2, d1, d0];

  const ts = now.getTime();
  const sessions: ReadingSession[] = [
    {
      id: 'seed-sess-1',
      bookId: 'sample-txt-1',
      bookTitle: '旧书店与星图',
      bookAuthor: '沈听雨',
      bookFormat: 'txt',
      coverColor: '#2C3E50',
      coverAccent: '#E0B482',
      chapterTitle: '第一章 风起青萍之末',
      durationSeconds: 18 * 60,
      endedAt: ts - 600_000,
      dateKey: d0,
    },
    {
      id: 'seed-sess-2',
      bookId: 'sample-epub-1',
      bookTitle: '海雾与灯塔手记',
      bookAuthor: '林清远',
      bookFormat: 'epub',
      coverColor: '#5C3A2E',
      coverAccent: '#F0D3B8',
      chapterTitle: '卷一 · 岛屿来信',
      durationSeconds: 31 * 60,
      endedAt: ts - 86_400_000,
      dateKey: d1,
    },
    {
      id: 'seed-sess-3',
      bookId: 'sample-md-1',
      bookTitle: '现代移动应用设计手记',
      bookAuthor: '墨韵设计实验室',
      bookFormat: 'md',
      coverColor: '#2E4B3E',
      coverAccent: '#C5DEC9',
      chapterTitle: '一、以阅读为中心的排版原则',
      durationSeconds: 42 * 60,
      endedAt: ts - 86_400_000 * 2,
      dateKey: d2,
    },
  ];

  return {
    dailySeconds,
    checkInDates,
    sessions,
  };
}
