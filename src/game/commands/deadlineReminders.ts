import { partnerCohort, recordDeadlineMetric } from '@/game/commands/partnerLine';
import { saveDeadlineEvent } from '@/data/repositories/deadlineRepository';

export function deadlineVariant(playerId: string): 'A' | 'B' {
  return partnerCohort(playerId) === 'control' ? 'A' : 'B';
}

let session: { playerId: string; openedAt: number } | undefined;

export function clearDeadlineSession() {
  session = undefined;
}

export function recordDeadlineScreen(playerId: string) {
  if (process.env.EXPO_PUBLIC_DEADLINE_TRIAL !== '1') return;
  if (session?.playerId === playerId && Date.now() - session.openedAt < 1_800_000) return;
  session = { playerId, openedAt: Date.now() };
  void saveDeadlineEvent(deadlineVariant(playerId), 'screen_open').catch(() => undefined);
}

export function recordDeadlineInteraction(playerId: string) {
  if (session?.playerId !== playerId) return;
  const elapsed = Date.now() - session.openedAt;
  session = undefined;
  if (elapsed <= 1_800_000) {
    recordDeadlineMetric('deadline_opened', elapsed);
  }
}
