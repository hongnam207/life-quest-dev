import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CharacterMark } from '@/components/character/CharacterMark';
import { ResponsiveColumns } from '@/components/layout/ResponsiveColumns';
import { DestinationHeader } from '@/components/layout/DestinationHeader';
import {
  Button,
  CoinMark,
  EmptyState,
  InlineFeedback,
  Metric,
  Panel,
  ProgressBar,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { webMotion } from '@/components/ui/webMotion';
import { AppText } from '@/components/ui/AppText';
import {
  deadlineEntries,
  deadlineStatus,
  entryDeadline,
  closingWindow,
  preferredCompletionHour,
  weeklyDeadlineProgress,
} from '@/domain/services/weeklyQuestView';
import { experienceToAdvance } from '@/domain/services/levelService';
import { questEntries, requiredSubquestsOpen, type QuestEntry } from '@/domain/services/questService';
import { localDateKey, periodKey } from '@/domain/services/recurrence';
import { ActivityOverview } from '@/features/home/ActivityOverview';
import { DeadlineRadar } from '@/features/quests/DeadlineRadar';
import { WeekStrip } from '@/features/home/WeekStrip';
import { questDescription, questTitle } from '@/features/quests/questText';
import { DomainError } from '@/domain/errors';
import { completeQuest } from '@/game/commands/completeQuest';
import { assignSystemQuests } from '@/game/commands/assignSystemQuests';
import { formatNumber } from '@/lib/format';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { formatLocalDeadline, useLocalClock } from '@/lib/useLocalClock';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

/** Both dates are local calendar dates; UTC arithmetic avoids DST-length days. */
function dayDifference(dueOn: string, now: Date): number {
  const toDay = (value: string) => {
    const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  return toDay(dueOn) - toDay(localDateKey(now));
}

export function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const now = useLocalClock();
  const { mode } = useLayoutMode();
  const player = usePlayerStore((state) => state.player);
  const character = usePlayerStore((state) => state.character);
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const completions = useQuestStore((state) => state.completions);
  const unlocked = useProgressStore((state) => state.unlocked);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const completing = useRef(false);
  const todayKey = localDateKey(now);
  useFocusEffect(
    useCallback(() => {
      assignSystemQuests().catch(() => undefined);
    }, [todayKey]),
  );

  if (!player || !character) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('home.eyebrow')}
          title={t('home.title')}
          subtitle={t('character.saveNotReady')}
        />
      </Screen>
    );
  }

  const entries = questEntries(quests, occurrences, 'all', '', now).filter((entry) =>
    entry.quest.recurrence === 'none'
      ? entry.quest.status === 'active'
      : entry.occurrence?.status !== 'completed',
  );
  const attention = deadlineEntries(entries, now, quests);
  const priority = attention[0];
  const description = priority ? questDescription(priority.quest, t) : '';
  const preferredHour = preferredCompletionHour(completions);
  const overdue = attention.filter((entry) => deadlineStatus(entry, now) === 'overdue').length;
  const others = [...attention, ...entries]
    .filter(
      (entry, index, all) =>
        entry.quest.id !== priority?.quest.id &&
        all.findIndex((item) => item.quest.id === entry.quest.id) === index,
    )
    .slice(0, 3);
  const required = experienceToAdvance(character.level);
  const className = character.classId ? t(`classes.${character.classId}.name`) : t('character.unchosen');
  const completionByEntry = new Map(
    completions.map((completion) => [completion.occurrenceId ?? completion.questId, completion]),
  );
  const recorded = quests.flatMap<QuestEntry>((quest) =>
    quest.recurrence === 'none'
      ? [{ quest, occurrence: null }]
      : occurrences
          .filter((occurrence) => occurrence.questId === quest.id)
          .map((occurrence) => ({ quest, occurrence })),
  ).map((entry) => ({
    ...entry,
    completion: completionByEntry.get(entry.occurrence?.id ?? entry.quest.id),
  }));
  const weekly = weeklyDeadlineProgress(recorded, now);
  const weekPanel = (
    <Panel>
      <AppText variant="label" color={colors.gold}>
        {t('homeVisual.progress')}
      </AppText>
      {weekly.total > 0 ? (
        <>
          <AppText variant="stat" color={colors.goldBright}>
            {formatNumber(weekly.onTime)} / {formatNumber(weekly.total)}
          </AppText>
          <ProgressBar value={weekly.onTime} max={weekly.total} fill={colors.sage} />
          <AppText variant="caption">{t('weeklyFocus.recorded')}</AppText>
        </>
      ) : (
        <AppText variant="caption">{t('weeklyFocus.unavailable')}</AppText>
      )}
      {overdue > 0 ? (
        <Button
          tone="secondary"
          label={t('weeklyFocus.reviewOverdue', { count: overdue })}
          onPress={() => router.push('/quests?filter=overdue')}
        />
      ) : null}
    </Panel>
  );
  let dueLabel = '';
  const dueOn = priority ? entryDeadline(priority) : null;
  if (dueOn) {
    const diff = dayDifference(dueOn, now);
    if (diff === 0) dueLabel = t('weeklyFocus.today');
    else if (diff === 1) dueLabel = t('weeklyFocus.tomorrow');
    else if (diff === -1) dueLabel = t('weeklyFocus.yesterday');
    else dueLabel = formatLocalDeadline(dueOn, i18n.language);
  }
  const isOverdue = priority ? deadlineStatus(priority, now) === 'overdue' : false;
  const priorityStatus = isOverdue
    ? 'overdue'
    : (closingWindow(priority ? entryDeadline(priority) : null, now) ?? 'soon');
  const blocked = priority ? requiredSubquestsOpen(priority.quest, quests) : false;
  const currentOccurrence =
    priority?.quest.recurrence === 'none' ||
    Boolean(
      priority?.occurrence && priority.occurrence.periodKey === periodKey(priority.quest.recurrence, now),
    );
  const canComplete = Boolean(priority && !blocked && currentOccurrence);
  const finish = () => {
    if (!priority || !canComplete || completing.current) return;
    completing.current = true;
    setPending(true);
    setError(null);
    completeQuest(priority.quest.id)
      .catch((caught: unknown) => {
        const code = caught instanceof DomainError ? caught.message : 'generic';
        setError(
          t(`quests.validation.${code}`, {
            defaultValue: t('quests.validation.generic'),
          }),
        );
      })
      .finally(() => {
        completing.current = false;
        setPending(false);
      });
  };
  const identity = (
    <Panel style={styles.identityPanel}>
      <View style={styles.identity}>
        <CharacterMark avatarId={character.avatarId} name={character.name} />
        <View style={styles.identityText}>
          <AppText variant="heading" numberOfLines={2}>
            {character.name}
          </AppText>
          <AppText variant="caption">{className}</AppText>
        </View>
        <View style={styles.level}>
          <AppText variant="label">{t('character.levelShort')}</AppText>
          <AppText variant="stat">{character.level}</AppText>
        </View>
      </View>
      <ProgressBar value={character.experience} max={required} />
      <View style={styles.footer}>
        <AppText variant="caption">
          {t('character.expProgress', {
            current: formatNumber(character.experience),
            required: formatNumber(required),
          })}
        </AppText>
        <View style={styles.gold} accessibilityLabel={t('rewards.goldLabel', { amount: player.gold })}>
          <CoinMark />
          <AppText variant="caption" color={colors.goldBright}>
            {formatNumber(player.gold)}
          </AppText>
        </View>
      </View>
    </Panel>
  );

  return (
    <Screen>
      <DestinationHeader
        eyebrow={new Intl.DateTimeFormat(i18n.language, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        }).format(now)}
        title={t('homeVisual.title')}
      />
      <ResponsiveColumns
        main={
          <>
            {priority ? (
              <View style={styles.section}>
                <ImageBackground
                  {...webMotion.hero}
                  source={require('../../../assets/journey-dawn.jpg')}
                  resizeMode="cover"
                  style={styles.hero}
                  imageStyle={styles.heroImage}
                >
                  <View style={styles.heroContent}>
                    <View style={styles.heroTop}>
                      <View style={styles.heroLabel}>
                        <Ionicons name="sparkles-outline" size={16} color={colors.gold} />
                        <AppText variant="label" color={colors.gold}>
                          {t('weeklyFocus.priority')}
                        </AppText>
                      </View>
                      <View style={[styles.status, isOverdue && styles.statusLate]}>
                        <AppText variant="label" color={isOverdue ? '#E8AAA0' : colors.goldBright}>
                          {t(`deadlines.${priorityStatus}`)}
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="title" color={colors.ivory} numberOfLines={3}>
                      {questTitle(priority.quest, t)}
                    </AppText>
                    {description ? (
                      <AppText variant="body" color={colors.parchment} numberOfLines={3}>
                        {description}
                      </AppText>
                    ) : null}
                    <View style={styles.meta}>
                      <Ionicons name="time-outline" size={16} color={colors.gold} />
                      <AppText variant="body" color={colors.parchment} style={{ flex: 1 }}>
                        {dueLabel} · {t('deadlines.endOfDay')}
                      </AppText>
                    </View>
                    {currentOccurrence ? (
                      <AppText variant="caption">
                        {t('quests.reward', {
                          exp: formatNumber(
                            priority.occurrence?.experienceReward ?? priority.quest.experienceReward,
                          ),
                          gold: formatNumber(priority.occurrence?.goldReward ?? priority.quest.goldReward),
                          goldLabel: t('common.gold'),
                        })}
                      </AppText>
                    ) : null}
                    {isOverdue ? <AppText variant="caption">{t(currentOccurrence ? 'deadlines.recovery' : 'deadlines.expired')}</AppText> : null}
                    <View style={styles.heroActions}>
                      {canComplete ? (
                        <Pressable
                          accessibilityRole="button"
                          disabled={pending}
                          onPress={finish}
                          style={styles.actionPrimary}
                        >
                          <Ionicons name="checkmark" size={18} color={colors.ink} />
                          <AppText variant="label" color={colors.ink}>
                            {pending ? t('quests.completing') : t('quests.complete')}
                          </AppText>
                        </Pressable>
                      ) : null}
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push(`/quest/${priority.quest.id}`)}
                        style={styles.actionLink}
                      >
                        <AppText variant="label" color={colors.goldBright}>
                          {t('weeklyFocus.open')}
                        </AppText>
                        <Ionicons name="arrow-forward" size={16} color={colors.goldBright} />
                      </Pressable>
                    </View>
                    {blocked ? <AppText variant="caption">{t('quests.blocked')}</AppText> : null}
                    <InlineFeedback message={error} tone="danger" />
                  </View>
                </ImageBackground>
                {!isOverdue && preferredHour !== null ? (
                  <View style={styles.reminder}>
                    <Ionicons name="notifications-outline" size={20} color={colors.gold} />
                    <View style={styles.reminderText}>
                      <AppText variant="label" color={colors.goldBright}>
                        {t('weeklyFocus.reminder')}
                      </AppText>
                      <AppText variant="caption">
                        {t('weeklyFocus.reminderBody', {
                          hour: String(preferredHour).padStart(2, '0'),
                        })}
                      </AppText>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : (
              <Panel>
                <EmptyState
                  icon="book-outline"
                  title={t('deadlines.empty')}
                  message={t('deadlines.emptyBody')}
                />
                <Button label={t('quests.create')} onPress={() => router.push('/quest/edit')} />
              </Panel>
            )}
            <WeekStrip entries={recorded} now={now} />
            {mode === 'mobile' ? weekPanel : null}
            <View style={styles.nextSection}>
              <View style={styles.nextHeading}>
                <AppText variant="label" color={colors.gold}>
                  {t('homeVisual.next')}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/quests?filter=all')}
                  style={styles.actionLink}
                >
                  <AppText variant="label" color={colors.goldBright}>
                    {t('weeklyFocus.all')}
                  </AppText>
                  <Ionicons name="arrow-forward" size={16} color={colors.goldBright} />
                </Pressable>
              </View>
              {others.map((entry) => {
                const due = entryDeadline(entry);
                return (
                  <Pressable
                    key={entry.occurrence?.id ?? entry.quest.id}
                    accessibilityRole="button"
                    onPress={() => router.push(`/quest/${entry.quest.id}`)}
                    style={styles.questRow}
                  >
                    <View style={styles.rowIcon}>
                      <Ionicons name="bookmark-outline" size={18} color={colors.gold} />
                    </View>
                    <View style={styles.rowText}>
                      <AppText variant="heading" numberOfLines={2}>
                        {questTitle(entry.quest, t)}
                      </AppText>
                      <AppText variant="caption">
                        {due ? formatLocalDeadline(due, i18n.language) : t('homeVisual.noDeadline')}
                        {deadlineStatus(entry, now)
                          ? ` · ${t(`deadlines.${deadlineStatus(entry, now)}`)}`
                          : ''}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.gold} />
                  </Pressable>
                );
              })}
            </View>
            <ActivityOverview />
          </>
        }
        aside={
          <>
            {identity}
            {mode !== 'mobile' ? weekPanel : null}
            <Panel>
              <View style={styles.metrics}>
                <Metric label={t('home.achievements')} value={formatNumber(unlocked.length)} />
                <Metric label={t('home.unspent')} value={formatNumber(character.unspentStatPoints)} />
              </View>
            </Panel>
          </>
        }
      />
      <DeadlineRadar screen="home" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionPrimary: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.gold,
    borderRadius: 4,
  },
  actionLink: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  nextSection: { gap: spacing.xs },
  nextHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  questRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  rowIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#29251B',
    borderRadius: 4,
  },
  rowText: { flex: 1, gap: spacing.xs },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  section: { gap: spacing.md },
  hero: {
    backgroundColor: '#211D15',
    borderRadius: 6,
    overflow: 'hidden',
  },
  heroImage: { borderRadius: 6, width: '100%', height: '100%' },
  heroContent: {
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: 'rgba(11, 10, 8, 0.52)',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  heroLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  status: {
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: '#382D1C',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  statusLate: { borderColor: '#69423B', backgroundColor: '#3B2420' },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  reminder: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: '#211D15',
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  reminderText: { flex: 1, gap: spacing.xs },
  identityPanel: { borderColor: colors.lineStrong },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityText: { flex: 1, flexShrink: 1, gap: spacing.xs },
  level: { alignItems: 'flex-end', gap: 2 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  gold: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
