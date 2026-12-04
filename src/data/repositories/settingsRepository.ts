import { requireUserId, supabase, throwIfError } from '@/data/supabase/client';

export async function getSetting(key: string): Promise<string | null> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('player_id', userId)
    .eq('key', key)
    .maybeSingle();
  throwIfError(error, 'Could not load setting.');
  return data?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase.from('settings').upsert(
    {
      player_id: userId,
      key,
      value,
    },
    { onConflict: 'player_id,key' },
  );
  throwIfError(error, 'Could not save setting.');
}

export async function listSettingsByPrefix(prefix: string): Promise<Map<string, string>> {
  const userId = await requireUserId();
  const pageSize = 250;
  const result = new Map<string, string>();
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('settings')
      .select('key, value')
      .eq('player_id', userId)
      .like('key', prefix + '%')
      .order('key')
      .range(offset, offset + pageSize - 1);
    throwIfError(error, 'Could not load saved deadline data.');
    for (const row of data ?? []) result.set(row.key.slice(prefix.length), row.value);
    if (!data || data.length < pageSize) return result;
  }
}

export async function deleteSetting(key: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase.from('settings').delete().eq('player_id', userId).eq('key', key);
  throwIfError(error, 'Could not delete saved setting.');
}
