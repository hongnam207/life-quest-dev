import assert from 'node:assert/strict';

import {
  completionOnTime,
  deadlineMoment,
  deadlineStatus,
  pickReminderTime,
  towerFloor,
} from '../src/domain/services/deadlineService';
import {
  buildPartnerRequest,
  experimentCohort,
  fillPartnerLine,
  moderatePartnerLine,
  partnerPersona,
  resolveSituation,
} from '../src/domain/services/partnerService';
import { validatePortrait, validatePurposeName } from '../src/domain/services/purposeService';


// Deadline = 23:59 local on the due date.
assert.equal(deadlineMoment('2026-12-10').getHours(), 23);
assert.equal(deadlineMoment('2026-12-10').getMinutes(), 59);
assert.throws(() => deadlineMoment('2026-02-31'));

assert.equal(deadlineStatus(null, new Date()), null);
assert.equal(deadlineStatus('2026-12-10', new Date(2026, 11, 10, 20, 0)), 'urgent'); // ~4 h
assert.equal(deadlineStatus('2026-12-10', new Date(2026, 11, 10, 10, 0)), 'soon'); // ~14 h
assert.equal(deadlineStatus('2026-12-10', new Date(2026, 11, 9, 20, 0)), 'later'); // ~28 h
assert.equal(deadlineStatus('2026-12-10', new Date(2026, 11, 11, 0, 1)), 'overdue');

// On time / late, and no deadline is not counted.
assert.equal(completionOnTime('2026-12-10', new Date(2026, 11, 10, 23, 58)), true);
assert.equal(completionOnTime('2026-12-10', new Date(2026, 11, 11, 0, 5)), false);
assert.equal(completionOnTime(null, new Date()), null);
assert.equal(towerFloor([{ onTime: true }, { onTime: false }, { onTime: null }, {}, { onTime: true }]), 2);

// Reminder inside the 3–6 h window (17:59–20:59 for a 23:59 deadline).
const early = new Date(2026, 11, 9, 9, 0);
const withHistory = pickReminderTime('2026-12-10', early, [19, 19, 20, 8])!;
assert.equal(withHistory.getHours(), 19);
const noHistory = pickReminderTime('2026-12-10', early, [])!; // 21:00 clamps to 20:59
assert.equal(noHistory.getHours(), 20);
assert.equal(noHistory.getMinutes(), 59);
const lateStart = new Date(2026, 11, 10, 19, 30);
assert.equal(pickReminderTime('2026-12-10', lateStart, [8, 8, 8])!.getTime(), lateStart.getTime());
assert.equal(pickReminderTime('2026-12-10', new Date(2026, 11, 10, 21, 30), []), null);

// The request type carries no personal fields.
const request = buildPartnerRequest({ persona: 'mage', situation: 'due6h', language: 'vi', hoursLeft: 4.4 });
assert.deepEqual(Object.keys(request).sort(), [
  'category', 'done', 'floor', 'hasPurpose', 'hoursLeft', 'language', 'persona', 'situation', 'total',
]);
assert.equal(request.hoursLeft, 4);
assert.equal(partnerPersona('mage'), 'mage');
assert.equal(partnerPersona('rogue'), 'default');
assert.equal(partnerPersona(null), 'default');
assert.equal(resolveSituation('due6h', true), 'purposeDue');
assert.equal(resolveSituation('purposeLate', false), 'late');

// Moderation: only a clean single line passes.
assert.equal(moderatePartnerLine('  "Còn {{hours}} giờ" '.replace('{{hours}}', '4')), 'Còn 4 giờ');
assert.equal(moderatePartnerLine('{{name}}, mình đi cùng bạn.'), '{{name}}, mình đi cùng bạn.');
for (const bad of [
  '',
  'x'.repeat(91),
  'Bạn thật lười.',
  'Do not fail now.',
  'Xem tại https://example.com',
  'Cố lên 🔥',
  'Hai dòng\nnày',
  'Chào {{email}}',
  'Chào {{name',
  'Nhận thêm vàng nhé',
]) {
  assert.equal(moderatePartnerLine(bad), null, bad);
}
assert.equal(moderatePartnerLine('Ngày mai tuyệt vời'), 'Ngày mai tuyệt vời'); // "tệ" is not inside a word
assert.equal(fillPartnerLine('{{name}} có {{hours}} giờ {{x}}', { name: 'A', hours: 3 }), 'A có 3 giờ {{x}}');

// Cohort is stable per account and splits both ways.
assert.equal(experimentCohort('abc'), experimentCohort('abc'));
const cohorts = new Set(Array.from({ length: 40 }, (_, i) => experimentCohort(`user-${i}`)));
assert.equal(cohorts.size, 2);

// Purposes: 3 max, 40 chars, no duplicates, rename allowed at the limit.
const have = [{ id: '1', name: 'Sức khỏe' }, { id: '2', name: 'Đổi việc' }, { id: '3', name: 'Học' }];
assert.equal(validatePurposeName('  Du  lịch ', have.slice(0, 2)), 'Du lịch');
assert.throws(() => validatePurposeName('', have), { message: 'required' });
assert.throws(() => validatePurposeName('x'.repeat(41), []), { message: 'tooLong' });
assert.throws(() => validatePurposeName('đổi việc', have.slice(0, 2)), { message: 'duplicate' });
assert.throws(() => validatePurposeName('Mới', have), { message: 'limit' });
assert.equal(validatePurposeName('Học nhiều', have, '3'), 'Học nhiều');
assert.throws(() => validatePortrait('   '), { message: 'required' });

console.log('Deadline and partner rules checked.');
