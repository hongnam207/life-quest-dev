import assert from 'node:assert/strict';
import { companionReminder } from './companion-reminder.mjs';

const input = { locale: 'vi', persona: 'ranger', key: 'test', model: 'test' };
const valid = 'Nếu còn chút thời gian, mình có thể đi thêm một bước nhỏ.';
const fallback = await companionReminder({ ...input, key: undefined });

function mock(text, flagged = false) {
  return async (url, options) => {
    if (url.endsWith('/responses')) {
      assert.match(JSON.parse(options.body).input, /grounded and encouraging/);
      return Response.json({ output: [{ content: [{ type: 'output_text', text }] }] });
    }
    assert.ok(url.endsWith('/moderations'));
    return Response.json({ results: [{ flagged }] });
  };
}

assert.equal(await companionReminder({ ...input, request: mock(valid) }), valid);
assert.equal(await companionReminder({ ...input, request: mock(valid, true) }), fallback);
assert.equal(await companionReminder({ ...input, request: mock('Bạn lười quá!') }), fallback);
assert.equal(await companionReminder({ ...input, request: mock('x'.repeat(91)) }), fallback);
assert.equal(await companionReminder({ ...input, request: mock('Đọc tại https://example.com') }), fallback);
assert.equal(await companionReminder({ ...input, request: async () => new Response(null, { status: 503 }) }), fallback);
console.log('Companion copy, moderation, and fallback checked.');
