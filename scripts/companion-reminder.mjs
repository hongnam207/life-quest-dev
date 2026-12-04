const fallback = {
  vi: 'Một nhiệm vụ sắp đến hạn. Nếu rảnh, bạn có thể làm một phần nhỏ trước.',
  en: 'A quest is due soon. If you have a moment, you could start with one small step.',
};

const voices = new Map([
  ['warrior', 'steady and warm'], ['mage', 'curious and gentle'],
  ['assassin', 'quiet and concise'], ['ranger', 'grounded and encouraging'],
]);

export async function companionReminder({ locale, persona, key, model, request = fetch }) {
  const language = locale === 'vi' ? 'vi' : 'en';
  if (!key || !model) return fallback[language];
  const voice = voices.get(persona) ?? 'friendly and calm';

  async function post(path, body) {
    const response = await request('https://api.openai.com/v1/' + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw new Error('Companion service unavailable');
    return response.json();
  }

  try {
    const result = await post('responses', {
      model, store: false, max_output_tokens: 200,
      input: `Write one gentle RPG companion reminder in ${language} about a task due soon. Voice: ${voice}. Suggest a small optional step. No names, guilt, threats, links, markdown, or rewards. At most 90 characters. Return only the reminder.`,
    });
    const output = result.output?.flatMap((item) => item.content ?? [])
      .find((item) => item.type === 'output_text')?.text;
    if (typeof output !== 'string') return fallback[language];
    const text = output.trim().normalize('NFC');
    const pressure = ['lười', 'thất bại', 'phạt', 'đáng lẽ', 'phải làm', 'làm ngay', 'mất chuỗi',
      'lazy', 'fail', 'punish', 'you must', 'do it now', 'lose your streak'];
    if (!text || [...text].length > 90 || /[\r\n<>@:/]/u.test(text) ||
        pressure.some((term) => text.toLowerCase().includes(term))) return fallback[language];
    const moderation = await post('moderations', { model: 'omni-moderation-latest', input: text });
    return moderation.results?.[0]?.flagged === false ? text : fallback[language];
  } catch {
    return fallback[language];
  }
}
