import { ImageBackground, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { questArtwork } from './QuestIllustration';
import { AppText } from '@/components/ui/AppText';
import type { Quest, QuestCompletion } from '@/domain/types';
import { questTitle } from '@/features/quests/questText';
import { formatNumber } from '@/lib/format';
import { colors, spacing } from '@/theme';

export function QuestResultCard({ quest, completion }: { quest: Quest | null; completion: QuestCompletion }) {
  const { t } = useTranslation();
  const category = completion.recordedCategory ?? quest?.category;
  const title = quest ? questTitle(quest, t) : t('activity.unknownQuest');
  const state = completion.deadlineOutcome
    ? t('quests.resultArt.' + completion.deadlineOutcome)
    : t('quests.resultArt.done');

  return (
    <ImageBackground source={questArtwork(category, completion.deadlineOutcome === 'late')} resizeMode="cover" style={styles.card}>
      <View style={styles.caption}>
        <AppText variant="label" color={colors.goldBright}>{state}</AppText>
        <AppText variant="heading" numberOfLines={2} accessibilityRole="header">{title}</AppText>
        <View style={styles.stats}>
          <AppText variant="caption" color={colors.parchment}>{t('quests.resultArt.reward', {
            exp: formatNumber(completion.experienceAwarded),
            gold: formatNumber(completion.goldAwarded),
          })}</AppText>
          {typeof completion.towerFloor === 'number' ? (
            <AppText variant="caption" color={colors.goldBright}>{t('quests.resultArt.floor', { floor: formatNumber(completion.towerFloor) })}</AppText>
          ) : null}
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 212,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderColor: colors.lineStrong,
    borderWidth: 1,
    backgroundColor: colors.surfaceMuted,
  },
  caption: {
    backgroundColor: 'rgba(11, 10, 8, 0.88)',
    gap: spacing.xs,
    padding: spacing.md,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
