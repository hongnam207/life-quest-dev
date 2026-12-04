import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { completionTiming, entryDeadline } from '@/domain/services/weeklyQuestView';
import type { QuestEntry } from '@/domain/services/questService';
import type { QuestCompletion } from '@/domain/types';
import { localDateKey, mondayOf } from '@/domain/services/recurrence';
import { colors, spacing } from '@/theme';

/** Marks saved deadlines, not days of activity or a streak. */
export function WeekStrip({ entries, now }: { entries: (QuestEntry & { completion?: QuestCompletion })[]; now: Date }) {
  const { t, i18n } = useTranslation();
  const monday = mondayOf(now);
  const locale = i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US';
  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <AppText variant="label" color={colors.gold}>
          {t('homeVisual.week')}
        </AppText>
        <AppText variant="caption">{t('homeVisual.weekHint')}</AppText>
      </View>
      <View style={styles.days}>
        {Array.from({ length: 7 }, (_, index) => {
          const date = new Date(monday);
          date.setDate(monday.getDate() + index);
          const key = localDateKey(date);
          const due = entries.filter(
            (entry) =>
              entryDeadline(entry) === key &&
              !(entry.quest.archivedAt && !entry.occurrence?.completedAt && !entry.quest.completedAt),
          );
          const completed = due.filter((entry) =>
            Boolean(entry.occurrence?.completedAt ?? entry.quest.completedAt),
          );
          const late = completed.filter((entry) => completionTiming(entry) === 'late').length;
          const today = key === localDateKey(now);
          const dayNames =
            locale === 'vi-VN'
              ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
              : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
          const dayName = dayNames[index];
          const label = t('homeVisual.dayA11y', {
            day: formatDate(date, locale),
            count: due.length,
            done: completed.length,
            late,
          });
          return (
            <View
              key={key}
              style={[styles.day, today && styles.today]}
              accessible
              accessibilityLabel={label}
            >
              <AppText variant="caption" color={today ? colors.goldBright : colors.muted} numberOfLines={1}>
                {dayName}
              </AppText>
              <AppText variant="heading" color={today ? colors.goldBright : colors.parchment}>
                {date.getDate()}
              </AppText>
              <View
                style={[
                  styles.dot,
                  due.length > 0 && styles.dotDue,
                  due.length > 0 && completed.length === due.length && styles.dotDone,
                ]}
              />
              <AppText variant="caption" color={colors.parchmentDim}>
                {due.length ? `${completed.length}/${due.length}` : '—'}
              </AppText>
            </View>
          );
        })}
      </View>
      <AppText variant="caption">{t('homeVisual.dayLegend')}</AppText>
    </View>
  );
}

function formatDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

const styles = StyleSheet.create({
  container: { gap: spacing.md, paddingVertical: spacing.lg },
  heading: { gap: spacing.xs },
  days: { flexDirection: 'row', gap: 3 },
  day: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    backgroundColor: '#171611',
    borderRadius: 4,
  },
  today: { backgroundColor: '#30291D' },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#5E564C' },
  dotDue: { backgroundColor: colors.gold },
  dotDone: { backgroundColor: colors.sage },
});
