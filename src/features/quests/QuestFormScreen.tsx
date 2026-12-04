import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { PURPOSE_NAME_MAX } from '@/domain/services/purposeService';
import { localDateKey } from '@/domain/services/recurrence';
import { useLocalClock } from '@/lib/useLocalClock';
import { DomainError } from '@/domain/errors';
import { rewardForDifficulty } from '@/domain/services/rewardService';
import { recurrenceForType } from '@/domain/services/questService';
import {
  QUEST_CATEGORIES,
  QUEST_DIFFICULTIES,
  QUEST_TYPES,
  type QuestCategory,
  type QuestDifficulty,
  type QuestType,
} from '@/domain/types';
import { QuestCalendar } from '@/features/quests/QuestCalendar';
import { createQuestCommand, updateQuestCommand } from '@/game/commands/saveQuest';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

interface QuestFormScreenProps {
  questId: string | null;
}

export function QuestFormScreen({ questId }: QuestFormScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const existing = questId ? (quests.find((quest) => quest.id === questId) ?? null) : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [purpose, setPurpose] = useState(existing?.purpose ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [questType, setQuestType] = useState<QuestType>(existing?.questType ?? 'side');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>(existing?.difficulty ?? 'normal');
  const [category, setCategory] = useState<QuestCategory>(existing?.category ?? 'home');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [dueOn, setDueOn] = useState(existing?.dueOn ?? '');
  const [parentQuestId, setParentQuestId] = useState<string | null>(existing?.parentQuestId ?? null);
  const [required, setRequired] = useState(existing?.required ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const reward = rewardForDifficulty(difficulty);
  const mains = quests.filter(
    (quest) => quest.questType === 'main' && quest.status === 'active' && !quest.archivedAt && quest.id !== questId,
  );
  const recurrence = recurrenceForType(questType);
  const today = useLocalClock();
  const suggestedDates = dueDateShortcuts(today);
  const hasHistory = useQuestStore((state) => state.completions.some((item) => item.questId === questId));
  const frequencyLocked = questType === 'main' || Boolean(parentQuestId) || hasHistory;

  const save = () => {
    if (saving) {
      return;
    }
    setSaving(true);
    setError(null);
    const draft = {
      title,
      description,
      purpose,
      category,
      difficulty,
      questType,
      parentQuestId: questType === 'side' ? parentQuestId : null,
      dueOn: dueOn.trim().length === 0 ? null : dueOn.trim(),
      required: questType === 'side' && parentQuestId ? required : false,
    };
    const action = existing ? updateQuestCommand(existing.id, draft) : createQuestCommand(draft);
    action
      .then(() => {
        router.back();
      })
      .catch((caught: unknown) => {
        const code = caught instanceof DomainError ? caught.message : 'generic';
        const key = ['required', 'tooLong', 'duplicate', 'limit'].includes(code)
          ? `purpose.validation.${code}` : `quests.validation.${code}`;
        setError(t(key, { defaultValue: t('quests.validation.generic') }));
      })
      .finally(() => {
        setSaving(false);
      });
  };

  if (existing?.source === 'system') {
    return (
      <Screen width="form">
        <ScreenHeader
          eyebrow={t('quests.eyebrow')}
          subtitle={t('quests.form.systemLocked')}
          title={t('quests.form.editTitle')}
        />
        <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      </Screen>
    );
  }

  return (
    <Screen width="form">
      <ScreenHeader
        eyebrow={t('quests.eyebrow')}
        subtitle={existing ? t('quests.form.editSubtitle') : t('quests.form.createSubtitle')}
        title={existing ? t('quests.form.editTitle') : t('quests.form.createTitle')}
      />
      <Panel>
        <TextField error={null} label={t('quests.form.title')} onChangeText={setTitle} value={title} />
        <TextField label={t('quests.deadline.purpose')} value={purpose} onChangeText={(value) => setPurpose(value.slice(0, PURPOSE_NAME_MAX))} />
        <TextField
          label={t('quests.form.description')}
          placeholder={t('weeklyFocus.planPrompt')}
          multiline
          onChangeText={setDescription}
          value={description}
        />
        <ChoiceGroup
          label={t('quests.form.type')}
          onSelect={(value) => {
            setQuestType(value);
            if (value !== 'side') {
              setParentQuestId(null);
            }
          }}
          options={QUEST_TYPES.map((value) => ({ id: value, label: t(`quests.types.${value}`) }))}
          selected={questType}
        />
        <ChoiceGroup
          label={t('quests.form.difficulty')}
          onSelect={setDifficulty}
          options={QUEST_DIFFICULTIES.map((value) => ({
            id: value,
            label: t(`quests.difficulties.${value}`),
          }))}
          selected={difficulty}
        />
        <ChoiceGroup
          label={t('quests.form.category')}
          onSelect={setCategory}
          options={QUEST_CATEGORIES.map((value) => ({
            id: value,
            label: t(`quests.categories.${value}`),
            icon: CATEGORY_ICONS[value],
          }))}
          selected={category}
        />
        <View style={styles.block}>
          <TextField
            label={t('quests.form.due')}
            onChangeText={setDueOn}
            placeholder={t('quests.form.duePlaceholder')}
            value={dueOn}
          />
          <View style={styles.calendarActions}>
            <Button label={t(calendarOpen ? 'questCalendar.close' : 'questCalendar.open')} tone="secondary" onPress={() => setCalendarOpen(!calendarOpen)} />
            {dueOn ? <Button label={t('questCalendar.clear')} tone="secondary" onPress={() => setDueOn('')} /> : null}
          </View>
          {calendarOpen ? (
            <QuestCalendar today={today} value={dueOn} onSelect={(date) => {
              setDueOn(date);
              setCalendarOpen(false);
            }} />
          ) : null}
          <ChoiceGroup
            options={suggestedDates.map(({ id }) => ({
              id,
              label: t(`questDateShortcuts.${id}`),
            }))}
            selected={suggestedDates.find((item) => item.date === dueOn)?.id ?? ''}
            onSelect={(id) => {
              const choice = suggestedDates.find((item) => item.id === id);
              if (choice) setDueOn(choice.date);
            }}
          />
        </View>
        {frequencyLocked ? (
          <View style={styles.block}>
            <AppText variant="label">{t('quests.form.recurrence')}</AppText>
            <AppText variant="caption">{t(`quests.recurrence.${recurrence}`)}</AppText>
          </View>
        ) : (
          <ChoiceGroup
            label={t('quests.form.recurrence')}
            options={(['none', 'daily', 'weekly'] as const).map((id) => ({
              id,
              label: t(`questCalendar.frequency.${id}`),
            }))}
            selected={recurrence}
            onSelect={(value) => setQuestType(value === 'none' ? 'side' : value)}
          />
        )}
        {questType === 'side' ? (
          <ChoiceGroup
            label={t('quests.form.parent')}
            onSelect={(value) => {
              setParentQuestId(value === 'none' ? null : value);
            }}
            options={[
              { id: 'none', label: t('quests.form.noParent') },
              ...mains.map((quest) => ({ id: quest.id, label: quest.title })),
            ]}
            selected={parentQuestId ?? 'none'}
          />
        ) : null}
        {questType === 'side' && parentQuestId ? (
          <ChoiceGroup
            label={t('quests.form.subquest')}
            onSelect={(value) => {
              setRequired(value === 'required');
            }}
            options={[
              { id: 'required', label: t('quests.required') },
              { id: 'optional', label: t('quests.optional') },
            ]}
            selected={required ? 'required' : 'optional'}
          />
        ) : null}
        <View style={styles.block}>
          <AppText variant="label">{t('quests.form.preview')}</AppText>
          <AppText variant="heading">
            {t('quests.reward', {
              exp: formatNumber(reward.experience),
              gold: formatNumber(reward.gold),
              goldLabel: t('common.gold'),
            })}
          </AppText>
        </View>
        {error ? (
          <AppText variant="caption" color={colors.danger}>
            {error}
          </AppText>
        ) : null}
      </Panel>
      <View style={styles.actions}>
        <Button
          disabled={saving}
          label={saving ? t('quests.saving') : t('quests.save')}
          onPress={save}
        />
        <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      </View>
    </Screen>
  );
}

const CATEGORY_ICONS = {
  health: 'heart-outline',
  fitness: 'barbell-outline',
  learning: 'book-outline',
  work: 'briefcase-outline',
  mindfulness: 'leaf-outline',
  social: 'people-outline',
  creative: 'color-palette-outline',
  exploration: 'compass-outline',
  home: 'home-outline',
} as const satisfies Record<QuestCategory, keyof typeof Ionicons.glyphMap>;

function dueDateShortcuts(today: Date) {
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const options = [
    { id: 'today', date: localDateKey(today) },
    { id: 'tomorrow', date: localDateKey(tomorrow) },
  ];
  const daysUntilSunday = (7 - today.getDay()) % 7;
  if (daysUntilSunday > 1) {
    const sunday = new Date(today);
    sunday.setDate(today.getDate() + daysUntilSunday);
    options.push({ id: 'sunday', date: localDateKey(sunday) });
  }
  return options;
}

function ChoiceGroup<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label?: string;
  options: readonly { id: T; label: string; icon?: keyof typeof Ionicons.glyphMap }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.block}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View style={styles.choices}>
        {options.map((option) => {
          const active = option.id === selected;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                onSelect(option.id);
              }}
              style={[styles.choice, active ? styles.choiceSelected : null]}
            >
              {option.icon ? (
                <Ionicons
                  name={option.icon}
                  size={16}
                  color={active ? colors.ink : colors.goldBright}
                />
              ) : null}
              <AppText variant="caption" color={active ? colors.ink : colors.parchment}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendarActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  block: {
    gap: spacing.sm,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceMuted,
  },
  choiceSelected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  actions: {
    gap: spacing.sm,
  },
});
