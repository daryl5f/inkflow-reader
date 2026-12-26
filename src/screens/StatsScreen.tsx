import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppChromePalette } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import {
  Annotation,
  AppLanguage,
  Book,
  ReadingStats,
} from '../types/book';
import { formatRelativeTime } from '../utils/formatters';
import { computeReadingBadges } from '../utils/badges';
import {
  buildMonthCalendar,
  computeCheckInStreak,
  formatDurationReadable,
  getLast7DaysBars,
  toDateKey,
} from '../utils/stats';

interface StatsScreenProps {
  books: Book[];
  annotations: Annotation[];
  stats: ReadingStats;
  dailyGoalMinutes: number;
  chrome: AppChromePalette;
  language: AppLanguage;
  onCheckInToday: () => void;
  onOpenBookById: (bookId: string) => void;
  onJumpToSettings: () => void;
}

export const StatsScreen: React.FC<StatsScreenProps> = ({
  books,
  annotations,
  stats,
  dailyGoalMinutes,
  chrome,
  language,
  onCheckInToday,
  onOpenBookById,
  onJumpToSettings,
}) => {
  const insets = useSafeAreaInsets();
  const t = TRANSLATIONS[language];

  const todayKey = toDateKey();
  const todaySeconds = stats.dailySeconds[todayKey] ?? 0;
  const todayMinutes = Math.round(todaySeconds / 60);
  const goalPercent = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoalMinutes)) * 100));
  const isCheckedInToday = stats.checkInDates.includes(todayKey);
  const streakDays = useMemo(() => computeCheckInStreak(stats.checkInDates), [stats.checkInDates]);

  const totalSeconds = useMemo(
    () => Object.values(stats.dailySeconds).reduce((acc, s) => acc + s, 0),
    [stats.dailySeconds]
  );

  const totalCheckInDays = useMemo(() => {
    const set = new Set(stats.checkInDates);
    for (const [k, v] of Object.entries(stats.dailySeconds)) {
      if (v > 0) set.add(k);
    }
    return set.size;
  }, [stats.checkInDates, stats.dailySeconds]);

  const weekBars = useMemo(() => getLast7DaysBars(stats, language), [stats, language]);
  const maxBarMinutes = useMemo(
    () => Math.max(dailyGoalMinutes, ...weekBars.map((b) => b.minutes), 10),
    [weekBars, dailyGoalMinutes]
  );

  const calendar = useMemo(() => buildMonthCalendar(stats), [stats]);

  const badges = useMemo(
    () => computeReadingBadges(books, annotations, stats, language),
    [books, annotations, stats, language]
  );
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const sortedSessions = useMemo(
    () => [...stats.sessions].sort((a, b) => b.endedAt - a.endedAt).slice(0, 15),
    [stats.sessions]
  );

  return (
    <View style={[styles.root, { backgroundColor: chrome.groupedBg, paddingTop: insets.top }]}>
      <View style={styles.maxWidthWrap}>
        {/* iOS Large Title Header */}
        <View style={styles.header}>
          <View>
            <Text accessibilityRole="header" style={[styles.largeTitle, { color: chrome.label }]}>
              {t.stats.title}
            </Text>
            <Text style={[styles.subtitle, { color: chrome.secondaryLabel }]}>
              {t.stats.subtitle}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onJumpToSettings}
            style={[styles.goalAdjustBtn, { backgroundColor: chrome.cardBg }]}
          >
            <Ionicons name="flag-outline" size={16} color={chrome.accentText} />
            <Text style={[styles.goalAdjustText, { color: chrome.accentText }]}>
              {t.stats.adjustGoal}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 116 }]}
        >
          {/* Today's Reading & Check-In Hero Card */}
          <View style={[styles.heroCard, { backgroundColor: chrome.cardBg }]}>
            <View style={styles.heroTopRow}>
              <View>
                <Text style={[styles.heroEyebrow, { color: chrome.secondaryLabel }]}>
                  {t.stats.todayReading}
                </Text>
                <View style={styles.bigMetricRow}>
                  <Text style={[styles.bigNumber, { color: chrome.label }]}>{todayMinutes}</Text>
                  <Text style={[styles.bigUnit, { color: chrome.secondaryLabel }]}>
                    {t.stats.minutesUnit}
                  </Text>
                </View>
              </View>

              <View style={[styles.streakBadge, { backgroundColor: chrome.accentSoft }]}>
                <Ionicons name="flame" size={18} color={chrome.accentOnSoft} />
                <Text style={[styles.streakBadgeText, { color: chrome.accentOnSoft }]}>
                  {t.stats.streakLabel(streakDays)}
                </Text>
              </View>
            </View>

            <View style={styles.goalBarWrap}>
              <View style={styles.goalLabelRow}>
                <Text style={[styles.goalSubLabel, { color: chrome.secondaryLabel }]}>
                  {goalPercent >= 100
                    ? t.stats.goalReached
                    : t.stats.dailyGoal(dailyGoalMinutes)}
                </Text>
                <Text style={[styles.goalPctText, { color: chrome.accentText }]}>
                  {goalPercent}%
                </Text>
              </View>
              <View style={[styles.goalTrack, { backgroundColor: chrome.fieldBg }]}>
                <View
                  style={[
                    styles.goalFill,
                    {
                      backgroundColor: chrome.accentFill,
                      width: `${Math.max(4, goalPercent)}%`,
                    },
                  ]}
                />
              </View>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ selected: isCheckedInToday }}
              onPress={onCheckInToday}
              disabled={isCheckedInToday}
              style={[
                styles.checkInBtn,
                {
                  backgroundColor: isCheckedInToday ? chrome.accentSoft : chrome.accentFill,
                },
              ]}
            >
              <Ionicons
                name={isCheckedInToday ? 'checkmark-circle' : 'calendar-outline'}
                size={19}
                color={isCheckedInToday ? chrome.accentOnSoft : '#FFFFFF'}
              />
              <Text
                style={[
                  styles.checkInBtnText,
                  { color: isCheckedInToday ? chrome.accentOnSoft : '#FFFFFF' },
                ]}
              >
                {isCheckedInToday ? t.stats.checkedInBtn : t.stats.checkInBtn}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 4 KPI Summary Cards */}
          <View style={styles.kpiGrid}>
            {[
              {
                icon: 'time-outline' as const,
                label: t.stats.totalDuration,
                value: formatDurationReadable(totalSeconds, language),
              },
              {
                icon: 'flame-outline' as const,
                label: t.stats.totalDays,
                value: `${totalCheckInDays} ${t.stats.daysUnit}`.trim(),
              },
              {
                icon: 'book-outline' as const,
                label: t.stats.totalBooks,
                value: `${books.length} ${t.stats.booksUnit}`.trim(),
              },
              {
                icon: 'create-outline' as const,
                label: t.stats.totalNotes,
                value: `${annotations.length} ${t.stats.notesUnit}`.trim(),
              },
            ].map((item) => (
              <View key={item.label} style={[styles.kpiCard, { backgroundColor: chrome.cardBg }]}>
                <View style={[styles.kpiIconBox, { backgroundColor: chrome.accentSoft }]}>
                  <Ionicons name={item.icon} size={17} color={chrome.accentOnSoft} />
                </View>
                <Text style={[styles.kpiValue, { color: chrome.label }]} numberOfLines={1}>
                  {item.value}
                </Text>
                <Text style={[styles.kpiLabel, { color: chrome.secondaryLabel }]}>
                  {item.label}
                </Text>
              </View>
            ))}
          </View>

          {/* Last 7 Days Bar Chart */}
          <View style={[styles.card, { backgroundColor: chrome.cardBg }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: chrome.label }]}>
                {t.stats.last7DaysTitle}
              </Text>
              <Text style={[styles.cardMeta, { color: chrome.secondaryLabel }]}>
                {t.stats.dailyGoal(dailyGoalMinutes)}
              </Text>
            </View>

            <View style={styles.chartArea}>
              {weekBars.map((bar) => {
                const heightPct = Math.max(6, Math.round((bar.minutes / maxBarMinutes) * 100));
                return (
                  <View key={bar.dateKey} style={styles.barColumn}>
                    <Text
                      style={[
                        styles.barValueLabel,
                        { color: bar.isToday ? chrome.accentText : chrome.secondaryLabel },
                      ]}
                    >
                      {bar.minutes > 0 ? bar.minutes : ''}
                    </Text>
                    <View style={[styles.barTrack, { backgroundColor: chrome.fieldBg }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${heightPct}%`,
                            backgroundColor: bar.isToday
                              ? chrome.accentFill
                              : bar.minutes > 0
                              ? chrome.accentText
                              : 'transparent',
                            opacity: bar.isToday ? 1 : 0.55,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.barDayLabel,
                        {
                          color: bar.isToday ? chrome.accentText : chrome.secondaryLabel,
                          fontWeight: bar.isToday ? '700' : '500',
                        },
                      ]}
                    >
                      {bar.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Monthly Check-In Calendar */}
          <View style={[styles.card, { backgroundColor: chrome.cardBg }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: chrome.label }]}>
                {t.stats.monthCalendarTitle(calendar.year, calendar.month)}
              </Text>
              <View style={[styles.monthCountChip, { backgroundColor: chrome.accentSoft }]}>
                <Text style={[styles.monthCountText, { color: chrome.accentOnSoft }]}>
                  {t.stats.monthCheckInCount(calendar.checkedCount)}
                </Text>
              </View>
            </View>

            <View style={styles.weekHeaderRow}>
              {t.stats.weekdays.map((wd, idx) => (
                <Text
                  key={`${wd}-${idx}`}
                  style={[styles.weekHeaderCell, { color: chrome.secondaryLabel }]}
                >
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendar.cells.map((cell, idx) => (
                <View key={`cal-${idx}`} style={styles.calendarCell}>
                  {cell.day !== null ? (
                    <View
                      style={[
                        styles.dayCircle,
                        cell.checkedIn && { backgroundColor: chrome.accentFill },
                        cell.isToday &&
                          !cell.checkedIn && {
                            borderWidth: 2,
                            borderColor: chrome.accentFill,
                          },
                        cell.isToday &&
                          cell.checkedIn && {
                            borderWidth: 2,
                            borderColor: chrome.label,
                          },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          {
                            color: cell.checkedIn
                              ? '#FFFFFF'
                              : cell.isToday
                              ? chrome.accentText
                              : chrome.label,
                            fontWeight: cell.checkedIn || cell.isToday ? '700' : '500',
                          },
                        ]}
                      >
                        {cell.day}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </View>

          {/* Reading Achievement Badges */}
          <View style={[styles.card, { backgroundColor: chrome.cardBg }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: chrome.label }]}>{t.stats.badgesTitle}</Text>
              <View style={[styles.monthCountChip, { backgroundColor: chrome.accentSoft }]}>
                <Text style={[styles.monthCountText, { color: chrome.accentOnSoft }]}>
                  {t.stats.badgesUnlockedCount(unlockedBadgesCount, badges.length)}
                </Text>
              </View>
            </View>

            <View style={styles.badgeGrid}>
              {badges.map((badge) => (
                <View
                  key={badge.id}
                  style={[
                    styles.badgeItem,
                    {
                      backgroundColor: badge.unlocked ? chrome.accentSoft : chrome.fieldBg,
                      opacity: badge.unlocked ? 1 : 0.72,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.badgeIconCircle,
                      {
                        backgroundColor: badge.unlocked ? chrome.accentFill : chrome.cardBg,
                      },
                    ]}
                  >
                    <Ionicons
                      name={badge.icon as keyof typeof Ionicons.glyphMap}
                      size={18}
                      color={badge.unlocked ? '#FFFFFF' : chrome.secondaryLabel}
                    />
                  </View>
                  <Text
                    style={[
                      styles.badgeTitle,
                      { color: badge.unlocked ? chrome.label : chrome.secondaryLabel },
                    ]}
                    numberOfLines={1}
                  >
                    {badge.title}
                  </Text>
                  <Text style={[styles.badgeSub, { color: chrome.secondaryLabel }]} numberOfLines={1}>
                    {badge.unlocked ? '✓' : badge.progressText}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Reading Log / Sessions */}
          <View style={styles.logSection}>
            <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
              {t.stats.readingLogTitle}
            </Text>

            {sortedSessions.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: chrome.cardBg }]}>
                <Ionicons name="journal-outline" size={32} color={chrome.secondaryLabel} />
                <Text style={[styles.emptyTitle, { color: chrome.label }]}>{t.stats.logEmpty}</Text>
                <Text style={[styles.emptySub, { color: chrome.secondaryLabel }]}>
                  {t.stats.logEmptySub}
                </Text>
              </View>
            ) : (
              <View style={[styles.logListCard, { backgroundColor: chrome.cardBg }]}>
                {sortedSessions.map((sess, idx) => {
                  const mins = Math.round(sess.durationSeconds / 60);
                  const isLast = idx === sortedSessions.length - 1;
                  const bookExists = books.some((b) => b.id === sess.bookId);

                  return (
                    <View key={sess.id}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={!bookExists}
                        onPress={() => onOpenBookById(sess.bookId)}
                        style={styles.logRow}
                      >
                        <View style={[styles.logCoverDot, { backgroundColor: sess.coverColor }]}>
                          <View
                            style={[styles.logCoverStripe, { backgroundColor: sess.coverAccent }]}
                          />
                        </View>

                        <View style={styles.logBody}>
                          <Text
                            style={[styles.logBookTitle, { color: chrome.label }]}
                            numberOfLines={1}
                          >
                            {sess.bookTitle}
                          </Text>
                          <Text
                            style={[styles.logChapter, { color: chrome.secondaryLabel }]}
                            numberOfLines={1}
                          >
                            {sess.chapterTitle} · {formatRelativeTime(sess.endedAt, language)}
                          </Text>
                        </View>

                        <View style={[styles.logDurationPill, { backgroundColor: chrome.accentSoft }]}>
                          <Text style={[styles.logDurationText, { color: chrome.accentOnSoft }]}>
                            {t.stats.logDurationMin(mins)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      {!isLast ? (
                        <View
                          style={[styles.logSeparator, { backgroundColor: chrome.separator }]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  maxWidthWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 12,
  },
  largeTitle: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  goalAdjustBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  goalAdjustText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroEyebrow: {
    fontSize: 13,
    fontWeight: '600',
  },
  bigMetricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 4,
  },
  bigNumber: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  bigUnit: {
    fontSize: 15,
    fontWeight: '600',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  streakBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  goalBarWrap: {
    gap: 6,
  },
  goalLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalSubLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  goalPctText: {
    fontSize: 13,
    fontWeight: '700',
  },
  goalTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    borderRadius: 4,
  },
  checkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
  },
  checkInBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    flexGrow: 1,
    flexBasis: '46%',
    borderRadius: 16,
    padding: 14,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  kpiIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  card: {
    borderRadius: 18,
    padding: 18,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardMeta: {
    fontSize: 12,
    fontWeight: '500',
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 150,
    paddingTop: 10,
    gap: 8,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barValueLabel: {
    fontSize: 11,
    fontWeight: '600',
    height: 15,
  },
  barTrack: {
    width: 22,
    flex: 1,
    borderRadius: 11,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 11,
  },
  barDayLabel: {
    fontSize: 12,
  },
  monthCountChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  monthCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
  weekHeaderRow: {
    flexDirection: 'row',
  },
  weekHeaderCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeItem: {
    width: '31%',
    flexGrow: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 5,
  },
  badgeIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgeSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  logSection: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  emptyCard: {
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  logListCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
    minHeight: 62,
  },
  logCoverDot: {
    width: 34,
    height: 44,
    borderRadius: 6,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  logCoverStripe: {
    height: 5,
    width: '100%',
    opacity: 0.85,
  },
  logBody: {
    flex: 1,
    gap: 3,
  },
  logBookTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  logChapter: {
    fontSize: 12,
  },
  logDurationPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  logDurationText: {
    fontSize: 12,
    fontWeight: '700',
  },
  logSeparator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 60,
  },
});
