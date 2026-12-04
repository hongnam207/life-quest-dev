import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { QuestResultCard } from '@/components/quests/QuestResultCard';
import { deadlineVariant } from '@/game/commands/deadlineReminders';
import { Panel } from '@/components/ui/Panel';
import { questTitle } from '@/features/quests/questText';
import { formatNumber } from '@/lib/format';
import type { Quest, QuestCompletion, QuestOccurrence } from '@/domain/types';
import { colors, spacing } from '@/theme';

interface RewardHistoryProps {
  completions: readonly QuestCompletion[];
  quests: readonly Quest[];
  occurrences: readonly QuestOccurrence[];
  showQuestTitle?: boolean;
}

export function RewardHistory({
  completions,
  quests,
  occurrences,
  showQuestTitle = false,
}: RewardHistoryProps) {
  const { t } = useTranslation();
  const [openResultId, setOpenResultId] = useState<string | null>(null);

  if (completions.length === 0) {
    return null;
  }

  return (
    <View style={styles.list}>
      {completions.map((completion) => {
        const quest = quests.find((item) => item.id === completion.questId) ?? null;
        const occurrence = completion.occurrenceId
          ? (occurrences.find((item) => item.id === completion.occurrenceId) ?? null)
          : null;
        const period = occurrence ? occurrence.periodKey.replace(/^(day|week):/, '') : null;
        return (
          <Panel key={completion.id}>
            {showQuestTitle && quest ? (
              <AppText variant="heading">{questTitle(quest, t)}</AppText>
            ) : null}
            {completion.deadlineOutcome && deadlineVariant(completion.playerId) === 'B' ? (
              <AppText variant="caption">{t('quests.deadline.' + completion.deadlineOutcome)}</AppText>
            ) : null}
            {deadlineVariant(completion.playerId) === 'B' ? (
              <>
                <Button
                  tone="secondary"
                  label={t(openResultId === completion.id ? 'quests.resultArt.hide' : 'quests.resultArt.show')}
                  onPress={() => setOpenResultId(openResultId === completion.id ? null : completion.id)}
                />
                {openResultId === completion.id ? <QuestResultCard quest={quest} completion={completion} /> : null}
              </>
            ) : null}
            {period ? (
              <AppText variant="caption">
                {occurrence?.periodKey.startsWith('week:') ? t('quests.weekOf', { date: period }) : period}
              </AppText>
            ) : null}
            <AppText variant="caption">
              {t('quests.rewardBase', { exp: formatNumber(completion.baseExperience) })}
            </AppText>
            {completion.bonusLines.map((line, index) => (
              <AppText key={`${completion.id}-${line.skillId}-${index}`} variant="caption" color={colors.gold}>
                {t('quests.rewardSkill', {
                  name: t(`skills.${line.skillId}.name`),
                  exp: formatNumber(line.experience),
                })}
              </AppText>
            ))}
            <AppText variant="body">
              {t('quests.rewardTotal', { exp: formatNumber(completion.experienceAwarded) })}
            </AppText>
            <AppText variant="caption">
              {t('quests.rewardGold', { gold: formatNumber(completion.goldAwarded) })}
            </AppText>
          </Panel>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
});
