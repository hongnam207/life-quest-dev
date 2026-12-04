import { useRootNavigationState, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { QuestIllustration } from '@/components/quests/QuestIllustration';
import { AppText } from '@/components/ui/AppText';
import { Button, Panel, SectionHeader } from '@/components/ui';
import { deadlineVariant, recordDeadlineScreen } from '@/game/commands/deadlineReminders';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';
import { weeklyDeadlineItems } from './deadlineItems';
import { questTitle } from './questText';

export function DeadlineWelcome({ playerId }: { playerId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useRootNavigationState();
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const [dismissed, setDismissed] = useState(false);

  const items = weeklyDeadlineItems(quests, occurrences, new Date());
  const enabled = Boolean(navigation?.key) && deadlineVariant(playerId) === 'B';
  const visible = enabled && !dismissed && items.length > 0;

  useEffect(() => {
    if (visible) recordDeadlineScreen(playerId);
  }, [playerId, visible]);

  if (!visible) return null;

  const groups = [
    { label: 'title', items: items.filter(({ status }) => status !== 'overdue') },
    { label: 'overdue', items: items.filter(({ status }) => status === 'overdue') },
  ] as const;
  const dismiss = () => setDismissed(true);

  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismiss}>
      <View style={styles.overlay} accessibilityViewIsModal>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessible={false} />
        <Panel style={styles.dialog}>
          <AppText variant="heading" accessibilityRole="header">{t('quests.deadline.welcome')}</AppText>
          <QuestIllustration quiet style={styles.hero} />
          <ScrollView style={styles.list} contentContainerStyle={styles.groups}>
            {groups.map((group) => (
              <View key={group.label} style={styles.group}>
                <SectionHeader title={t('quests.deadline.' + group.label)} aside={String(group.items.length)} />
                {group.items.length === 0 ? (
                  <AppText variant="caption">{t('quests.deadline.empty')}</AppText>
                ) : group.items.slice(0, 3).map(({ entry, status }) => (
                  <Pressable key={entry.quest.id} accessibilityRole="button" style={styles.row} onPress={() => {
                    dismiss();
                    router.push({ pathname: '/quest/[id]', params: { id: entry.quest.id } });
                  }}>
                    <View style={styles.rowText}>
                      <AppText variant="body">{questTitle(entry.quest, t)}</AppText>
                      <AppText variant="caption" color={status === 'overdue' ? colors.danger : colors.gold}>
                        {t('quests.deadline.' + status)}
                      </AppText>
                    </View>
                    <QuestIllustration category={entry.quest.category} quiet={status === 'overdue'} variant="thumbnail" />
                  </Pressable>
                ))}
              </View>
            ))}
          </ScrollView>
          <View style={styles.actions}>
            <Button tone="secondary" label={t('quests.deadline.dismiss')} onPress={dismiss} />
            <Button label={t('quests.deadline.viewAll')} onPress={() => {
              dismiss();
              router.push('/quests');
            }} />
          </View>
        </Panel>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  dialog: { width: '100%', maxWidth: 540, maxHeight: '90%' },
  list: { flexGrow: 0, flexShrink: 1 },
  groups: { gap: spacing.lg },
  group: { gap: spacing.sm },
  hero: { height: 108 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: 1, paddingVertical: spacing.sm, gap: spacing.md },
  rowText: { flex: 1, gap: spacing.xs },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: spacing.sm },
});
