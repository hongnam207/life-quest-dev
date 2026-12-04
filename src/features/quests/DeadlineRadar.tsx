import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Panel, SectionHeader } from '@/components/ui';
import { QuestIllustration } from '@/components/quests/QuestIllustration';
import { AppText } from '@/components/ui/AppText';
import { isDeadlineInCurrentWeek, isReminderWindow, towerProgress } from '@/domain/services/questDeadline';
import { weeklyDeadlineItems } from './deadlineItems';
import { buildPartnerRequest, partnerPersona } from '@/domain/services/partnerService';
import { getPartnerLine } from '@/game/commands/partnerLine';
import { deadlineVariant, recordDeadlineScreen } from '@/game/commands/deadlineReminders';
import { usePlayerStore } from '@/stores/playerStore';
import { useQuestStore } from '@/stores/questStore';
import { spacing } from '@/theme';
import { questTitle } from './questText';

export function DeadlineRadar({ screen }: { screen: 'home' | 'quests' }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const playerId = usePlayerStore((state) => state.player?.id);
  const classId = usePlayerStore((state) => state.character?.classId ?? null);
  const playerName = usePlayerStore((state) => state.player?.displayName ?? '');
  const [partnerLine, setPartnerLine] = useState<string | null>(null);
  const { quests, occurrences, completions } = useQuestStore();
  const [filter, setFilter] = useState<'soon' | 'overdue'>('soon');
  const [now, setNow] = useState(() => new Date());

  useFocusEffect(useCallback(() => {
    setNow(new Date());
    if (playerId) recordDeadlineScreen(playerId);
  }, [playerId]));
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const items = weeklyDeadlineItems(quests, occurrences, now)
    .filter(({ status }) => filter === 'overdue' ? status === 'overdue' : status !== 'overdue');
  const partnerItem = filter === 'soon'
    ? items.find(({ deadline }) => isReminderWindow(deadline, now)) : undefined;
  const partnerQuest = partnerItem?.entry.quest;
  const hours = partnerItem ? Math.ceil((partnerItem.deadline.getTime() - now.getTime()) / 3_600_000) : 0;
  const activeQuestTitle = partnerQuest ? questTitle(partnerQuest, t) : null;

  useEffect(() => {
    setPartnerLine(null);
    if (!playerId || !partnerQuest || deadlineVariant(playerId) === 'A') return;
    const request = buildPartnerRequest({
      persona: partnerPersona(classId),
      situation: partnerQuest.purpose ? 'purposeDue' : 'due6h',
      language: i18n.language.startsWith('vi') ? 'vi' : 'en',
      category: partnerQuest.category,
      hoursLeft: hours,
      hasPurpose: Boolean(partnerQuest.purpose),
    });
    let active = true;
    void getPartnerLine(request, { name: playerName, quest: activeQuestTitle ?? '', purpose: partnerQuest.purpose ?? '', hours })
      .then((result) => {
        if (active) setPartnerLine(result && !result.text.includes('{{') ? result.text : null);
      }).catch(() => undefined);
    return () => { active = false; };
  }, [activeQuestTitle, classId, hours, i18n.language, partnerQuest, playerId, playerName]);

  if (!playerId || deadlineVariant(playerId) === 'A') return null;

  const tower = towerProgress(completions);
  const onTime = completions.filter((item) => {
    const deadline = item.deadlineAt ? new Date(item.deadlineAt) : null;
    return item.deadlineOutcome === 'onTime' && deadline && isDeadlineInCurrentWeek(deadline, now);
  }).length;

  return (
    <Panel>
      <SectionHeader title={t('quests.deadline.title')} />
      <AppText variant="label">{t(tower.next ? 'quests.deadline.towerNext' : 'quests.deadline.towerFloor', tower)}</AppText>
      <AppText variant="caption">{t('quests.deadline.rhythm', { count: onTime })}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Button label={t('quests.deadline.title')} tone={filter === 'soon' ? 'primary' : 'secondary'} onPress={() => setFilter('soon')} />
        <Button label={t('quests.deadline.overdue')} tone={filter === 'overdue' ? 'primary' : 'secondary'} onPress={() => setFilter('overdue')} />
      </View>
      {partnerQuest ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <QuestIllustration quiet variant="thumbnail" />
          <AppText variant="caption" style={{ flex: 1 }}>{partnerLine ?? t('quests.deadline.reminder')}</AppText>
        </View>
      ) : null}
      {items.length === 0 ? <AppText variant="caption">{t('quests.deadline.empty')}</AppText> : null}
      {(screen === 'home' ? items.slice(0, 3) : items).map(({ entry, status }) => (
        <View key={entry.quest.id} style={{ gap: spacing.xs }}>
          <AppText variant="caption">{t('quests.deadline.' + status)}</AppText>
          <QuestIllustration category={entry.quest.category} quiet={status === 'overdue'} />
          <Button label={questTitle(entry.quest, t)} tone="secondary" onPress={() => {
            router.push({ pathname: '/quest/[id]', params: { id: entry.quest.id } });
          }} />
        </View>
      ))}
    </Panel>
  );
}
