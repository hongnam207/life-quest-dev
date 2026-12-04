import type { QuestCompletion } from '../src/domain/types';
import { planQuestReminders, suggestReminderHour } from '../src/domain/services/questNotificationPlan';
import assert from 'node:assert/strict';
import { deadlineSnapshot, deadlineStatus, isDeadlineInCurrentWeek, isReminderWindow, questDeadline } from '../src/domain/services/questDeadline';
import { createQuest } from '../src/domain/services/questService';

const input = {
  id: 'test',
  title: 'Read',
  description: '',
  category: 'learning',
  difficulty: 'normal',
  createdAt: '2026-12-01T08:00:00.000Z',
  questType: 'side',
  dueOn: '2026-12-04',
} as const;
const quest = createQuest(input);
const entry = { quest, occurrence: null };
const deadline = new Date(2026, 11, 4, 23, 59, 0, 0);
const hours = 3_600_000;
const before = (distance: number) => new Date(deadline.getTime() - distance * hours);

assert.equal(questDeadline(quest, before(30))?.getTime(), deadline.getTime());
assert.equal(deadlineStatus(entry, before(24.01)), null);
assert.equal(deadlineStatus(entry, before(24)), 'soon');
assert.equal(deadlineStatus(entry, before(6)), 'soon');
assert.equal(isReminderWindow(deadline, before(6)), true);
assert.equal(isReminderWindow(deadline, before(3)), true);
assert.equal(isReminderWindow(deadline, before(2.99)), false);
assert.equal(isDeadlineInCurrentWeek(deadline, deadline), true);
assert.equal(isDeadlineInCurrentWeek(new Date(2026, 10, 29, 23, 59), deadline), false);
assert.equal(isDeadlineInCurrentWeek(new Date(2026, 11, 7), deadline), false);
assert.equal(deadlineStatus(entry, before(5.99)), 'urgent');
assert.equal(deadlineStatus(entry, deadline), 'urgent');
assert.equal(deadlineStatus(entry, new Date(deadline.getTime() + 1)), 'overdue');
assert.equal(deadlineSnapshot(quest, deadline).deadlineOutcome, 'onTime');
assert.equal(deadlineSnapshot(quest, new Date(deadline.getTime() + 1)).deadlineOutcome, 'late');
assert.equal(deadlineStatus({ quest: { ...quest, dueOn: null }, occurrence: null }, deadline), null);
assert.equal(deadlineStatus({ quest: { ...quest, archivedAt: input.createdAt }, occurrence: null }, deadline), null);

const weekly = createQuest({ ...input, questType: 'weekly' });
const nextWeek = new Date(2026, 11, 7, 12);
assert.equal(questDeadline(weekly, nextWeek)?.getDate(), 13);
assert.equal(deadlineStatus({
  quest: weekly, occurrence: {
    id: 'occurrence', questId: weekly.id, periodKey: 'week:2026-11-30',
    status: 'completed', completedAt: deadline.toISOString(), createdAt: input.createdAt,
    experienceReward: 0, goldReward: 0,
  },
}, deadline), null);

const reminderCopy = () => ({ title: 'LifeQuest', body: 'Reminder' });
const reminders = planQuestReminders([quest], [], before(24), reminderCopy);
assert.equal(reminders[0]?.fireAt, before(3).getTime());
assert.equal(reminders[0]?.latestAt, before(3).getTime());
assert.equal(planQuestReminders([quest], [], before(2), reminderCopy).length, 0);
assert.equal(planQuestReminders([{ ...quest, status: 'completed' }], [], before(24), reminderCopy).length, 0);
assert.equal(planQuestReminders([{ ...quest, archivedAt: input.createdAt }], [], before(24), reminderCopy).length, 0);
assert.notEqual(
  reminders[0]?.id,
  planQuestReminders([{ ...quest, dueOn: '2026-12-05' }], [], before(24), reminderCopy)[0]?.id,
);

const history = [3, 2, 1].map((day, index) => ({
  completedAt: new Date(2026, 11, day, index < 2 ? 19 : 14).toISOString(),
} as QuestCompletion));
assert.equal(suggestReminderHour(history, before(5)), 19);
assert.equal(suggestReminderHour(history.slice(0, 2), before(5)), null);
assert.equal(planQuestReminders([quest], [], before(24), reminderCopy, history)[0]?.fireAt, new Date(2026, 11, 4, 19).getTime());
assert.equal(planQuestReminders([quest], [], before(24), reminderCopy, history.map((item) => ({ ...item, completedAt: new Date(2026, 11, 3, 14).toISOString() })))[0]?.fireAt, before(6).getTime());

console.log('Deadline, golden-hour and reminder scheduling checked.');
