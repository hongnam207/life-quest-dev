import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { isCalendarDate, localDateKey, mondayOf } from '@/domain/services/recurrence';
import { colors, spacing } from '@/theme';

export function QuestCalendar({ value, today, onSelect }: {
  value: string;
  today: Date;
  onSelect: (date: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [month, setMonth] = useState(() => {
    const selected = isCalendarDate(value) ? new Date(value + 'T00:00:00') : today;
    return new Date(selected.getFullYear(), selected.getMonth(), 1);
  });
  const locale = i18n.language;
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const weekdayLabel = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const dateLabel = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const first = mondayOf(month);
  const moveMonth = (offset: number) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('questCalendar.previous')} onPress={() => moveMonth(-1)} style={styles.arrow}>
          <Ionicons name="chevron-back" size={20} color={colors.goldBright} />
        </Pressable>
        <AppText variant="label" accessibilityLiveRegion="polite">{monthLabel.format(month)}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={t('questCalendar.next')} onPress={() => moveMonth(1)} style={styles.arrow}>
          <Ionicons name="chevron-forward" size={20} color={colors.goldBright} />
        </Pressable>
      </View>
      <View style={styles.week}>
        {Array.from({ length: 7 }, (_, index) => {
          const date = new Date(first);
          date.setDate(first.getDate() + index);
          return <AppText key={index} variant="caption" style={styles.weekday}>{weekdayLabel.format(date)}</AppText>;
        })}
      </View>
      {Array.from({ length: 6 }, (_, row) => (
        <View key={row} style={styles.week}>
          {Array.from({ length: 7 }, (_, column) => {
            const date = new Date(first);
            date.setDate(first.getDate() + row * 7 + column);
            const key = localDateKey(date);
            const selected = key === value;
            const isToday = key === localDateKey(today);
            const inMonth = date.getMonth() === month.getMonth();
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={dateLabel.format(date)}
                accessibilityState={{ selected }}
                onPress={() => onSelect(key)}
                style={[styles.day, isToday && styles.today, selected && styles.selected]}
              >
                <AppText variant="caption" color={selected ? colors.ink : inMonth ? colors.ivory : colors.muted}>
                  {date.getDate()}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { borderWidth: 1, borderColor: colors.lineStrong, padding: spacing.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: spacing.xs },
  day: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: colors.goldDeep },
  selected: { backgroundColor: colors.gold },
});
