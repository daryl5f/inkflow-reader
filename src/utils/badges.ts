import { Annotation, AppLanguage, Book, ReadingStats } from '../types/book';
import { computeCheckInStreak } from './stats';

export interface ReadingBadge {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  unlocked: boolean;
  progressText: string;
}

export function computeReadingBadges(
  books: Book[],
  annotations: Annotation[],
  stats: ReadingStats,
  language: AppLanguage = 'zh'
): ReadingBadge[] {
  const isEn = language === 'en';
  const totalMinutes = Math.round(
    Object.values(stats.dailySeconds).reduce((sum, s) => sum + s, 0) / 60
  );
  const streak = computeCheckInStreak(stats.checkInDates);
  const finishedCount = books.filter((b) => b.isFinished).length;

  return [
    {
      id: 'first-hour',
      icon: 'hourglass-outline',
      title: isEn ? 'First Hour' : '初启书卷',
      subtitle: isEn ? 'Read 60 min total' : '累计阅读满 1 小时',
      unlocked: totalMinutes >= 60,
      progressText: `${Math.min(totalMinutes, 60)}/60m`,
    },
    {
      id: 'streak-3',
      icon: 'flame-outline',
      title: isEn ? '3-Day Streak' : '三日不辍',
      subtitle: isEn ? 'Check in 3 days in a row' : '连续阅读打卡 3 天',
      unlocked: streak >= 3,
      progressText: `${Math.min(streak, 3)}/3`,
    },
    {
      id: 'streak-7',
      icon: 'ribbon-outline',
      title: isEn ? '7-Day Habit' : '七日成习',
      subtitle: isEn ? 'Check in 7 days in a row' : '连续阅读打卡 7 天',
      unlocked: streak >= 7,
      progressText: `${Math.min(streak, 7)}/7`,
    },
    {
      id: 'deep-reader',
      icon: 'sparkles-outline',
      title: isEn ? 'Deep Reader' : '沉浸书海',
      subtitle: isEn ? 'Read 5 hours total' : '累计阅读满 5 小时',
      unlocked: totalMinutes >= 300,
      progressText: `${Math.min(totalMinutes, 300)}/300m`,
    },
    {
      id: 'note-taker',
      icon: 'create-outline',
      title: isEn ? 'Thoughtful' : '勤思笔记',
      subtitle: isEn ? 'Save 5 highlights or notes' : '累计记录 5 条划线笔记',
      unlocked: annotations.length >= 5,
      progressText: `${Math.min(annotations.length, 5)}/5`,
    },
    {
      id: 'finisher',
      icon: 'trophy-outline',
      title: isEn ? 'Book Finisher' : '手不释卷',
      subtitle: isEn ? 'Finish your first book' : '标记读完第 1 本书',
      unlocked: finishedCount >= 1,
      progressText: `${Math.min(finishedCount, 1)}/1`,
    },
  ];
}

export function estimateRemainingMinutes(
  remainingWords: number,
  wordsPerMinute = 340
): number {
  if (remainingWords <= 0) return 0;
  return Math.max(1, Math.ceil(remainingWords / wordsPerMinute));
}
