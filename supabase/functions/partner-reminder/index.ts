// Deploy: supabase functions deploy partner-reminder
// Secret: supabase secrets set ANTHROPIC_API_KEY=...
// Thin proxy: forwards whitelisted fields only and returns the raw line. The app moderates it.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = 'claude-haiku-5-5';
const DAILY_CALLS = 40;
const SITUATIONS = [
  'due24h', 'due6h', 'overdue', 'onTime', 'late', 'weekGood', 'milestone', 'purposeDue', 'purposeLate',
];
const PERSONAS = ['default', 'warrior', 'mage', 'assassin', 'ranger'];
const CATEGORIES = [
  'health', 'fitness', 'learning', 'work', 'mindfulness', 'social', 'creative', 'exploration', 'home',
];

const SYSTEM_PROMPT = `Bạn là bạn đồng hành của người chơi trong LifeQuest, một game nhập vai dark fantasy biến việc thật thành nhiệm vụ.
Bạn là bạn cùng đi, không phải người thầy. Không giảng giải, không trách móc, không dọa.
Nói bằng giọng của lớp nhân vật được cho (warrior: dứt khoát; mage: điềm tĩnh, ví von phép thuật; assassin: cực ngắn, bí ẩn; ranger: hình ảnh đường đi, thiên nhiên; default: thân thiện).
Viết đúng một câu, tối đa 90 ký tự, bằng ngôn ngữ được yêu cầu.
Có thể dùng {{name}}, {{quest}} và {{purpose}} làm chỗ trống; không tự bịa tên.
Khi trễ hạn: ghi nhận, giữ tinh thần, gợi ý một bước nhỏ hơn.
Không dùng các từ: thất bại, lười, đáng lẽ, tệ, phạt. Không đường link, không emoji, không nhắc tới tiền.
Chỉ trả về câu đó, không giải thích.`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const num = (value: unknown, max: number): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value), 0), max) : null;

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'method' }, 405);
  }
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    return json({ error: 'not_configured' }, 503);
  }

  let input: Record<string, unknown>;
  try {
    input = await req.json();
  } catch {
    return json({ error: 'bad_json' }, 400);
  }

  // Only these fields are forwarded; anything else the caller sent is dropped.
  const persona = String(input.persona);
  const situation = String(input.situation);
  const language = input.language === 'en' ? 'en' : input.language === 'vi' ? 'vi' : null;
  if (!PERSONAS.includes(persona) || !SITUATIONS.includes(situation) || !language) {
    return json({ error: 'bad_request' }, 400);
  }
  const facts = {
    persona,
    situation,
    language: language === 'vi' ? 'tiếng Việt' : 'English',
    hoursLeft: num(input.hoursLeft, 24 * 30),
    category: CATEGORIES.includes(String(input.category)) ? input.category : null,
    done: num(input.done, 999),
    total: num(input.total, 999),
    floor: num(input.floor, 100000),
    hasPurpose: input.hasPurpose === true,
  };

  // The quota check runs with the caller's JWT, so auth.uid() is the player.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: allowed, error: quotaError } = await supabase.rpc('consume_partner_quota', {
    max_calls: DAILY_CALLS,
  });
  if (quotaError || allowed !== true) {
    return json({ error: 'quota' }, 429);
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 80,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: JSON.stringify(facts) }],
    }),
  });
  if (!response.ok) {
    return json({ error: 'upstream' }, 502);
  }
  const data = await response.json();
  const text = data?.content?.find((block: { type: string }) => block.type === 'text')?.text;
  return typeof text === 'string' ? json({ line: text }) : json({ error: 'empty' }, 502);
});
