import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { localDateKey } from '@/domain/services/recurrence';
import { deadlineEntries, deadlineStatus } from '@/domain/services/weeklyQuestView';
import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TextField } from '@/components/ui/TextField';
import { AppText } from '@/components/ui/AppText';
import {
  questEntries,
  recentCompletions,
  type QuestEntry,
  type QuestListFilter,
} from '@/domain/services/questService';
import { questLogSections } from '@/domain/services/systemQuestService';
import { DeadlineRadar } from '@/features/quests/DeadlineRadar';
import { QuestCard } from '@/features/quests/QuestCard';
import { StoryBoard } from '@/features/quests/StoryBoard';
import { catalogLabels } from '@/features/quests/questText';
import { assignSystemQuests } from '@/game/commands/assignSystemQuests';
import { useLocalClock } from '@/lib/useLocalClock';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

type JournalFilter = QuestListFilter | 'soon' | 'overdue';

const FILTERS: readonly JournalFilter[] = ['all', 'soon', 'overdue', 'today', 'main', 'side', 'weekly', 'completed'];

export function QuestsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const params = useLocalSearchParams<{ filter?: string | string[] }>();
  const requested = Array.isArray(params.filter) ? params.filter[0] : params.filter;
  const [filter, setFilter] = useState<JournalFilter>(
    requested && FILTERS.includes(requested as JournalFilter) ? (requested as JournalFilter) : 'all',
  );

  useEffect(() => {
    if (requested && FILTERS.includes(requested as JournalFilter)) {
      setFilter(requested as JournalFilter);
    }
  }, [requested]);
  const [query, setQuery] = useState('');
  const now = useLocalClock();
  const todayKey = localDateKey(now);

  useFocusEffect(
    useCallback(() => {
      assignSystemQuests().catch(() => undefined);
    }, [todayKey]),
  );

  const labels = catalogLabels(t);
  const isDeadlineFilter = filter === 'soon' || filter === 'overdue';
  const filtered = questEntries(quests, occurrences, isDeadlineFilter ? 'all' : filter, query, now, labels);
  const entries = isDeadlineFilter
    ? deadlineEntries(filtered, now, quests).filter((entry) => deadlineStatus(entry, now) === filter)
    : filtered;
  const showDashboard = filter === 'all' && query.trim().length === 0;
  const activeCount = quests.filter((quest) => quest.status === 'active' && !quest.archivedAt).length;
  const attention = deadlineEntries(questEntries(quests, occurrences, 'all', '', now, labels), now, quests);
  const soon = attention.filter((entry) => deadlineStatus(entry, now) === 'soon');
  const overdue = attention.filter((entry) => deadlineStatus(entry, now) === 'overdue');
  const priority = attention[0] ?? null;

  return (
    <Screen>
      <DestinationHeader
        eyebrow={t('quests.eyebrow')}
        title={t('quests.title')}
        subtitle={t('quests.subtitle')}
      />
      <View style={styles.toolbar}>
        <View style={styles.toolbarButton}>
          <Button label={t('quests.create')} onPress={() => router.push('/quest/edit')} />
        </View>
        <View style={styles.toolbarButton}>
          <Button label={t('quests.board.open')} onPress={() => router.push('/quest/board')} tone="secondary" />
        </View>
      </View>
      <TextField
        label={t('quests.searchLabel')}
        onChangeText={setQuery}
        placeholder={t('quests.searchPlaceholder')}
        autoCapitalize="none"
        value={query}
      />
      <AppText variant="label">{t('journalVisual.filterLabel')}</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {FILTERS.map((item) => {
          const selected = item === filter;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setFilter(item);
                router.setParams({ filter: item });
              }}
              style={({ pressed }) => [
                styles.filter,
                selected ? styles.filterSelected : null,
                pressed ? styles.filterPressed : null,
              ]}
            >
              <AppText
                variant="label"
                color={selected ? colors.ink : colors.gold}
                numberOfLines={2}
                style={styles.filterLabel}
              >
                {item === 'soon' || item === 'overdue'
                  ? `${t(`deadlines.${item}`)} · ${formatNumber(item === 'soon' ? soon.length : overdue.length)}`
                  : t(`quests.filters.${item}`)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {showDashboard ? (
        <Dashboard activeCount={activeCount} now={now} priority={priority} />
      ) : entries.length === 0 ? (
        <Panel>
          <EmptyState
            icon="map-outline"
            message={t('quests.emptyMessage')}
            title={
              query.trim().length > 0 ? t('quests.empty.search') : filter === 'soon' || filter === 'overdue' ? t('deadlines.empty') : t(`quests.empty.${filter === 'all' ? 'search' : filter}`)
            }
          />
        </Panel>
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => (
            <QuestCard
              entry={entry}
              key={entry.occurrence?.id ?? entry.quest.id}
              showComplete={filter !== 'completed'}
            />
          ))}
        </View>
      )}
      <DeadlineRadar screen="quests" />
    </Screen>
  );
}

function Dashboard({ activeCount, now, priority }: { activeCount: number; now: Date; priority: QuestEntry | null }) {
  const { t } = useTranslation();
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const labels = catalogLabels(t);
  const sections = questLogSections(quests, occurrences, now, labels);
  const recent = recentCompletions(quests, occurrences, 5);
  const empty = quests.length === 0;
  const withoutPriority = (entries: QuestEntry[]) => entries.filter((entry) =>
    (entry.occurrence?.id ?? entry.quest.id) !== (priority?.occurrence?.id ?? priority?.quest.id),
  );

  if (empty) {
    return (
      <Panel>
        <EmptyState icon="map-outline" message={t('quests.emptyMessage')} title={t('quests.emptyTitle')} />
      </Panel>
    );
  }

  return (
    <View style={styles.list}>
      <SectionHeader aside={formatNumber(activeCount)} title={t('quests.dashboard.summary')} />
      {priority ? (
        <View style={styles.focus}>
          <SectionHeader title={t('journalVisual.nextAction')} />
          <AppText variant="caption">{t('journalVisual.nextActionHint')}</AppText>
          <QuestCard entry={priority} />
        </View>
      ) : null}
      <StoryBoard />
      <QuestSection empty={t('quests.empty.today')} entries={withoutPriority(sections.dailies)} title={t('quests.dashboard.today')} />
      <QuestSection empty={t('quests.empty.weekly')} entries={withoutPriority(sections.weeklies)} title={t('quests.dashboard.weekly')} />
      <QuestSection
        empty={t('quests.empty.accepted')}
        entries={withoutPriority(sections.acceptedSides)}
        title={t('quests.dashboard.accepted')}
      />
      <QuestSection empty={t('quests.empty.custom')} entries={withoutPriority(sections.custom)} title={t('quests.dashboard.custom')} />
      <SectionHeader title={t('quests.dashboard.recent')} />
      {recent.length === 0 ? (
        <AppText variant="caption">{t('quests.empty.completed')}</AppText>
      ) : (
        recent.map((entry) => (
          <QuestCard
            entry={entry}
            key={entry.occurrence?.id ?? entry.quest.id}
            showComplete={false}
          />
        ))
      )}
    </View>
  );
}

function QuestSection({
  title,
  entries,
  empty,
}: {
  title: string;
  entries: QuestEntry[];
  empty: string;
}) {
  return (
    <>
      <SectionHeader title={title} />
      {entries.length === 0 ? (
        <AppText variant="caption">{empty}</AppText>
      ) : (
        entries.map((entry) => <QuestCard entry={entry} key={entry.quest.id} />)
      )}
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  toolbarButton: {
    flexGrow: 1,
    flexBasis: 160,
  },
  focus: {
    gap: spacing.sm,
  },
  filters: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  filter: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.lineStrong,
    maxWidth: 220,
  },
  filterSelected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  filterPressed: {
    opacity: 0.72,
  },
  filterLabel: {
    textAlign: 'center',
    flexShrink: 1,
  },
  list: {
    gap: spacing.md,
  },
});
