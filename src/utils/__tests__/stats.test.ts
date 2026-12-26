import { describe, expect, it } from 'vitest';
import {
  buildMonthCalendar,
  buildSampleReadingStats,
  computeCheckInStreak,
  formatDurationReadable,
  getLast7DaysBars,
  offsetDateKey,
} from '../stats';

describe('Reading stats utilities', () => {
  const fixedToday = new Date(2026, 11, 26, 10, 0, 0); // 2026-12-26

  it('computes consecutive check-in streak accurately', () => {
    const dates = [
      offsetDateKey(0, fixedToday),
      offsetDateKey(1, fixedToday),
      offsetDateKey(2, fixedToday),
      offsetDateKey(4, fixedToday), // gap breaks streak
    ];
    expect(computeCheckInStreak(dates, fixedToday)).toBe(3);
  });

  it('builds 7-day reading bar data and monthly calendar accurately', () => {
    const sample = buildSampleReadingStats(fixedToday);
    const bars = getLast7DaysBars(sample, 'zh', fixedToday);
    expect(bars).toHaveLength(7);
    expect(bars[6].isToday).toBe(true);
    expect(bars[6].minutes).toBe(18);

    const cal = buildMonthCalendar(sample, fixedToday);
    expect(cal.year).toBe(2026);
    expect(cal.month).toBe(12);
    expect(cal.checkedCount).toBeGreaterThanOrEqual(5);
  });

  it('formats durations cleanly in both Chinese and English', () => {
    expect(formatDurationReadable(25 * 60, 'zh')).toBe('25 分钟');
    expect(formatDurationReadable(135 * 60, 'zh')).toBe('2 小时 15 分');
    expect(formatDurationReadable(135 * 60, 'en')).toBe('2h 15m');
  });
});
