import { createClient } from '@supabase/supabase-js';
import { setTimeout as delay } from 'node:timers/promises';
import { companionReminder } from './companion-reminder.mjs';

const required = ['SUPABASE_BTC_URL', 'SUPABASE_BTC_PUBLISHABLE_KEY', 'LIFEQUEST_DEMO_EMAIL', 'LIFEQUEST_DEMO_PASSWORD'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error('Missing environment variables: ' + missing.join(', '));
  process.exit(1);
}

const tokenPattern = /^(?:ExponentPushToken|ExpoPushToken)\[[^\]\s]+\]$/;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const windowMs = 3 * 3_600_000;
const notificationImage = 'https://raw.githubusercontent.com/hongnam207/life-quest-dev/main/assets/quest-results/landing.jpg';
const db = createClient(process.env.SUPABASE_BTC_URL, process.env.SUPABASE_BTC_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: true },
});

function check(result, label) {
  if (result.error) throw new Error(label + ': ' + result.error.code);
  return result.data;
}

async function loadSetting(player, key) {
  const row = check(await db.from('settings').select('value').eq('player_id', player)
    .eq('key', key).maybeSingle(), 'Read setting');
  try {
    return row ? JSON.parse(row.value) : null;
  } catch {
    return null;
  }
}

async function eligible(player, job) {
  if (!job || !uuidPattern.test(job.questId) || !Number.isFinite(job.fireAt) || !Number.isFinite(job.latestAt) ||
      job.fireAt > Date.now() || job.latestAt < Date.now() || job.latestAt - job.fireAt > windowMs ||
      job.id !== job.questId + ':' + (job.latestAt + windowMs)) return false;
  const quest = check(await db.from('quests').select('status, archived_at, updated_at, recurrence')
    .eq('id', job.questId).eq('player_id', player).maybeSingle(), 'Check quest');
  if (!quest || quest.status !== 'active' || quest.archived_at ||
      Date.parse(quest.updated_at) !== Date.parse(job.questUpdatedAt)) return false;
  if (quest.recurrence === 'none') return job.periodKey === null;
  if (typeof job.periodKey !== 'string' || !/^(day|week):\d{4}-\d{2}-\d{2}$/.test(job.periodKey)) return false;
  const occurrence = check(await db.from('quest_occurrences').select('status')
    .eq('quest_id', job.questId).eq('player_id', player)
    .eq('period_key', job.periodKey).maybeSingle(), 'Check occurrence');
  return occurrence?.status !== 'completed';
}

async function send(message) {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = 'Bearer ' + process.env.EXPO_ACCESS_TOKEN;
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST', headers, body: JSON.stringify(message), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Expo HTTP ' + response.status);
  return (await response.json()).data;
}

async function run(player) {
  const [plan, device] = await Promise.all([
    loadSetting(player, 'de01:push:plan'), loadSetting(player, 'de01:push:device'),
  ]);
  if (!plan || !Array.isArray(plan.jobs) || !device || plan.installation !== device.installation ||
      !tokenPattern.test(device.token)) return;

  let body;
  for (const job of plan.jobs.slice(0, 48)) {
    if (!(await eligible(player, job))) continue;
    const row = { player_id: player, key: 'de01:push:sent:' + job.id };
    if (await loadSetting(player, row.key)) continue;
    body ??= await companionReminder({ locale: plan.locale, persona: plan.persona,
      key: process.env.OPENAI_API_KEY, model: process.env.LIFEQUEST_AI_MODEL });
    const current = await loadSetting(player, 'de01:push:device');
    if (current?.token !== device.token || current.installation !== device.installation) break;
    if (!(await eligible(player, job))) continue;

    const reserved = await db.from('settings').insert({ ...row, value: JSON.stringify({ status: 'sending' }) });
    if (reserved.error?.code === '23505') continue;
    check(reserved, 'Reserve reminder');
    try {
      const ticket = await send({ to: device.token, channelId: 'lifequest-deadlines', body,
        richContent: { image: notificationImage },
        title: plan.locale === 'vi' ? 'Nhắc nhẹ từ LifeQuest' : 'A gentle nudge from LifeQuest' });
      const result = { status: ticket?.status ?? 'unknown', ticket: ticket?.id, reason: ticket?.details?.error };
      check(await db.from('settings').update({ value: JSON.stringify(result) })
        .eq('player_id', player).eq('key', row.key), 'Save push ticket');
      console.log('Expo Push:', result.status, result.ticket ?? result.reason ?? '');
    } catch (error) {
      // Keep the reservation if Expo might have accepted the request.
      console.error('Push status could not be confirmed:', error.message);
    }
  }
}

try {
  const { user } = check(await db.auth.signInWithPassword({
    email: process.env.LIFEQUEST_DEMO_EMAIL, password: process.env.LIFEQUEST_DEMO_PASSWORD,
  }), 'Sign in to Supabase BTC');
  if (process.argv.includes('--watch')) {
    while (true) {
      await run(user.id).catch((error) => console.error(error.message));
      await delay(60_000);
    }
  } else {
    await run(user.id);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.auth.signOut({ scope: 'local' });
  await db.auth.stopAutoRefresh();
}
