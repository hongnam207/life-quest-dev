# Bộ chữ hiển thị Đề 01: Sát hạn, Đúng hạn/Trễ hạn, Bạn đồng hành

Người soạn: Dương Sơn (Product & UX Copy). Dành cho: Hà (frontend), Nhân (backend & AI).

Wireframe (Figma): https://www.figma.com/design/Ar3AqzhxquJvbvLOhjoeSh

## 0. Quy ước chung

**Hạn của nhiệm vụ.** Cột `dueOn` chỉ có ngày (YYYY-MM-DD). Quy ước: **hạn là 23:59 giờ máy của ngày đó.** Không thêm ô chọn giờ, để không đổi luồng tạo nhiệm vụ.

**Các mốc thời gian** (dùng chung cho UI và lời nhắc):

| Trạng thái | Điều kiện | Màu (token có sẵn trong `src/theme`) |
|---|---|---|
| `soon` | còn từ 6 đến 24 giờ | `gold` |
| `urgent` | còn dưới 6 giờ (khung nhắc 3–6 giờ của đề) | `goldBright`, viền `gold` |
| `overdue` | đã qua 23:59 của ngày hạn, chưa xong | `danger` |
| `onTime` | xong trước hoặc đúng 23:59 ngày hạn | `sage` |
| `late` | xong sau hạn | `muted` |

**Giọng văn.** Theo đúng giọng hiện có của app: ngắn, bình tĩnh, hơi cổ điển kiểu dark fantasy. Tiếng Việt dùng "nhiệm vụ", không dùng "quest". Gọi người dùng là "bạn".

**Không gây tội lỗi.** Không dùng các từ: thất bại, lười, đáng lẽ, tệ, mất hết, phạt. Khi trễ hạn: ghi nhận, giữ phần thưởng, gợi ý một bước nhỏ hơn.

**Độ dài.** Banner và lời nhắc tối đa khoảng 90 ký tự, để đọc được trong 10 giây trên điện thoại.

## 1. Khóa i18n cho `quests.deadline`

Dán vào `src/locales/vi/index.ts` và `src/locales/en/index.ts`, trong khối `quests`. Tiếng Anh dùng `_one`/`_other` cho số nhiều theo chuẩn i18next. Tiếng Việt không chia số nhiều nên chỉ cần `_other`.

### Tiếng Việt

```ts
deadline: {
  sectionTitle: 'Sát hạn',
  soon: 'Sắp đến hạn',
  overdue: 'Quá hạn',
  filterSoon: 'Sắp đến hạn',
  filterOverdue: 'Quá hạn',
  banner_other: '{{count}} nhiệm vụ đến hạn trong 24 giờ tới.',
  bannerUrgent_other: '{{count}} nhiệm vụ chỉ còn dưới 6 giờ.',
  bannerOverdue_other: '{{count}} nhiệm vụ đã quá hạn. Vẫn có thể hoàn thành.',
  bannerAction: 'Xem ngay',
  leftDays_other: 'Còn {{count}} ngày',
  leftHours_other: 'Còn {{count}} giờ',
  leftMinutes_other: 'Còn {{count}} phút',
  dueTonight: 'Hạn 23:59 hôm nay',
  lateDays_other: 'Trễ {{count}} ngày',
  lateToday: 'Vừa quá hạn',
  empty: 'Không có việc nào sắp đến hạn. Nhịp tuần đang ổn.',
  badgeOnTime: 'Đúng hạn',
  badgeLate: 'Trễ hạn',
  noticeOnTimeTitle: 'Hoàn thành đúng hạn',
  noticeOnTimeBody: 'Xong trước hạn {{time}}. Nhịp tuần được giữ.',
  noticeLateTitle: 'Đã hoàn thành',
  noticeLateBody: 'Trễ {{time}}, phần thưởng vẫn giữ nguyên. Lần tới thử chia việc thành bước nhỏ hơn.',
  weekTitle: 'Nhịp tuần',
  weekProgress: '{{done}}/{{total}} nhiệm vụ đúng hạn tuần này',
  weekEmpty: 'Tuần này chưa có nhiệm vụ nào có hạn.',
  weekAllDone: 'Cả tuần đều đúng hạn. Đường lên vẫn thông.',
  weekStreak_other: 'Chuỗi đúng hạn: {{count}}',
  weekBroken: 'Nhịp tuần bị ngắt một nhịp. Nhiệm vụ kế tiếp sẽ nối lại.',
},
```

### English

```ts
deadline: {
  sectionTitle: 'Due soon',
  soon: 'Due soon',
  overdue: 'Overdue',
  filterSoon: 'Due soon',
  filterOverdue: 'Overdue',
  banner_one: '{{count}} quest is due in the next 24 hours.',
  banner_other: '{{count}} quests are due in the next 24 hours.',
  bannerUrgent_one: '{{count}} quest has less than 6 hours left.',
  bannerUrgent_other: '{{count}} quests have less than 6 hours left.',
  bannerOverdue_one: '{{count}} quest is overdue. You can still finish it.',
  bannerOverdue_other: '{{count}} quests are overdue. You can still finish them.',
  bannerAction: 'View',
  leftDays_one: '{{count}} day left',
  leftDays_other: '{{count}} days left',
  leftHours_one: '{{count}} hour left',
  leftHours_other: '{{count}} hours left',
  leftMinutes_one: '{{count}} minute left',
  leftMinutes_other: '{{count}} minutes left',
  dueTonight: 'Due 23:59 today',
  lateDays_one: '{{count}} day late',
  lateDays_other: '{{count}} days late',
  lateToday: 'Just passed the deadline',
  empty: 'Nothing is due soon. Your week is on pace.',
  badgeOnTime: 'On time',
  badgeLate: 'Late',
  noticeOnTimeTitle: 'Completed on time',
  noticeOnTimeBody: 'Done {{time}} before the deadline. Your weekly pace holds.',
  noticeLateTitle: 'Completed',
  noticeLateBody: '{{time}} late, and your reward stays the same. Next time, try a smaller first step.',
  weekTitle: 'Weekly pace',
  weekProgress: '{{done}}/{{total}} quests on time this week',
  weekEmpty: 'No quests with a deadline this week.',
  weekAllDone: 'Every quest this week was on time. The road ahead is clear.',
  weekStreak_one: 'On-time streak: {{count}}',
  weekStreak_other: 'On-time streak: {{count}}',
  weekBroken: 'Your weekly pace skipped a beat. The next quest picks it up again.',
},
```

`{{time}}` trong `noticeOnTimeBody` / `noticeLateBody` là chuỗi đã định dạng sẵn từ `leftHours`, `leftDays` hoặc `lateDays`, ví dụ "5 giờ", "1 ngày".

## 2. Lời nhắc theo giọng nhân vật (câu soạn sẵn)

Dùng ngay cho bản demo, không cần AI. Khi có AI thì đây cũng là **câu dự phòng** lúc AI lỗi hoặc hết lượt.

Khóa: `partner.<classId>.<situation>`. `classId` là `warrior`, `mage`, `assassin`, `ranger`, giống `classes` trong locales. Thêm `default` cho nhân vật chưa chọn lớp.

Biến dùng được: `{{name}}` (tên nhân vật), `{{quest}}` (tên nhiệm vụ), `{{hours}}`, `{{done}}`, `{{total}}`.

| Tình huống | Khi nào hiện |
|---|---|
| `due24h` | Nhiệm vụ vào trạng thái `soon` |
| `due6h` | Nhiệm vụ vào trạng thái `urgent`, tức khung nhắc 3–6 giờ |
| `overdue` | Nhiệm vụ quá hạn |
| `onTime` | Vừa hoàn thành đúng hạn |
| `late` | Vừa hoàn thành trễ |
| `weekGood` | Tuần này đúng hạn từ 80% trở lên |

### Tiếng Việt

```ts
partner: {
  default: {
    due24h: '{{name}}, "{{quest}}" còn một ngày. Mình đi cùng bạn.',
    due6h: 'Còn {{hours}} giờ cho "{{quest}}". Làm phần đầu tiên thôi cũng được.',
    overdue: '"{{quest}}" đã qua hạn, nhưng đường vẫn mở. Mình làm nốt nhé?',
    onTime: 'Đúng hạn! Thêm một bậc nữa, {{name}}.',
    late: 'Xong rồi, thế là tốt. Lần tới mình nhắc sớm hơn.',
    weekGood: '{{done}}/{{total}} đúng hạn tuần này. Mình tự hào về bạn.',
  },
  warrior: {
    due24h: '{{name}}, trận "{{quest}}" diễn ra trong 24 giờ. Sẵn sàng chưa?',
    due6h: 'Còn {{hours}} giờ. Một đòn dứt khoát là đủ, {{name}}.',
    overdue: 'Trận này kéo dài hơn dự tính. Cùng đánh nốt "{{quest}}" nào.',
    onTime: 'Hạ gục đúng hạn! Khiên còn nguyên, giáp còn sáng.',
    late: 'Trận thắng muộn vẫn là trận thắng. Nghỉ chút rồi đi tiếp.',
    weekGood: '{{done}}/{{total}} trận đúng hạn. Cả đội đang theo bước bạn.',
  },
  mage: {
    due24h: 'Câu thần chú "{{quest}}" cần hoàn tất trước nửa đêm mai.',
    due6h: 'Còn {{hours}} giờ trước khi phép tan. Niệm câu đầu tiên đi, {{name}}.',
    overdue: 'Phép chưa thành, nhưng mana vẫn còn. Thử lại "{{quest}}" nhé.',
    onTime: 'Phép thành đúng lúc. Sách phép thêm một trang.',
    late: 'Phép muộn vẫn là phép. Lần sau mình chuẩn bị nguyên liệu sớm hơn.',
    weekGood: '{{done}}/{{total}} phép thành đúng giờ. Tháp pháp sư sáng đèn.',
  },
  assassin: {
    due24h: 'Mục tiêu "{{quest}}" lộ diện. 24 giờ, {{name}}.',
    due6h: '{{hours}} giờ. Nhẹ, nhanh, một nhát.',
    overdue: 'Mục tiêu còn đó. Bóng tối vẫn che cho bạn.',
    onTime: 'Gọn. Đúng lúc. Không ai kịp thấy.',
    late: 'Muộn một nhịp, nhưng việc đã xong. Ẩn đi, rồi tính tiếp.',
    weekGood: '{{done}}/{{total}} mục tiêu đúng hạn. Hội Bóng đêm ghi nhận.',
  },
  ranger: {
    due24h: 'Dấu vết "{{quest}}" còn mới. Một ngày nữa là tới đích.',
    due6h: 'Còn {{hours}} giờ trước khi trời tối. Đi thêm một quãng ngắn thôi.',
    overdue: 'Lạc đường một chút cũng không sao. Mình tìm lại lối cho "{{quest}}".',
    onTime: 'Tới trạm nghỉ đúng giờ. Lửa trại đã nhóm.',
    late: 'Tới muộn vẫn là tới. Ghi lại lối đi để lần sau nhanh hơn.',
    weekGood: '{{done}}/{{total}} chặng đúng hạn. Bản đồ tuần đã sáng gần hết.',
  },
},
```

### English

```ts
partner: {
  default: {
    due24h: '{{name}}, "{{quest}}" has one day left. I\'m with you.',
    due6h: '{{hours}} hours left for "{{quest}}". Even the first step counts.',
    overdue: '"{{quest}}" passed its deadline, but the road is still open. Finish it together?',
    onTime: 'On time! One more step up, {{name}}.',
    late: 'Done, and that matters. I\'ll remind you earlier next time.',
    weekGood: '{{done}}/{{total}} on time this week. Proud to walk with you.',
  },
  warrior: {
    due24h: '{{name}}, the battle of "{{quest}}" is within 24 hours. Ready?',
    due6h: '{{hours}} hours left. One clean strike is enough, {{name}}.',
    overdue: 'This fight ran long. Let\'s finish "{{quest}}" together.',
    onTime: 'Victory on time! Shield intact, armor shining.',
    late: 'A late victory is still a victory. Rest, then march on.',
    weekGood: '{{done}}/{{total}} battles on time. The party follows your lead.',
  },
  mage: {
    due24h: 'The "{{quest}}" spell must be complete before tomorrow midnight.',
    due6h: '{{hours}} hours before the spell fades. Cast the first line, {{name}}.',
    overdue: 'The spell isn\'t done, but your mana remains. Try "{{quest}}" again.',
    onTime: 'Cast right on time. Another page in your spellbook.',
    late: 'A late spell is still a spell. Next time we gather ingredients earlier.',
    weekGood: '{{done}}/{{total}} spells on time. The tower is lit.',
  },
  assassin: {
    due24h: 'Target "{{quest}}" spotted. 24 hours, {{name}}.',
    due6h: '{{hours}} hours. Quiet, quick, one strike.',
    overdue: 'The target is still there. The shadows still cover you.',
    onTime: 'Clean. On time. No one saw it coming.',
    late: 'One beat late, but it\'s done. Vanish, then plan the next.',
    weekGood: '{{done}}/{{total}} targets on time. The Night Guild takes note.',
  },
  ranger: {
    due24h: 'The trail of "{{quest}}" is fresh. One day to the goal.',
    due6h: '{{hours}} hours before dark. Just a short stretch more.',
    overdue: 'A little lost is fine. Let\'s find the way back to "{{quest}}".',
    onTime: 'Reached camp on time. The fire is lit.',
    late: 'Arriving late is still arriving. Mark the path to go faster next time.',
    weekGood: '{{done}}/{{total}} legs on time. Your weekly map is almost lit.',
  },
},
```

## 3. Prompt nhân vật AI Partner (cho Nhân, phần điểm cộng)

Chỉ dùng khi có Edge Function riêng. Thiếu AI thì dùng mục 2.

**Chỉ gửi lên AI những dữ liệu sau** (không có dữ liệu định danh):
`classId`, `situation`, `hoursLeft` (số), `category` (loại nhiệm vụ, ví dụ `health`), `done`/`total` của tuần, `language` (`vi` hoặc `en`).
**Không gửi:** email, tên nhân vật, tên nhiệm vụ, mô tả nhiệm vụ. App tự chèn `{{name}}` và `{{quest}}` vào sau khi nhận câu trả lời.

**System prompt:**

```
Bạn là bạn đồng hành của người chơi trong LifeQuest, một game nhập vai dark fantasy biến việc thật thành nhiệm vụ.
Bạn là bạn cùng đi, không phải người thầy. Không giảng giải, không trách móc, không dọa.
Nói bằng giọng của lớp nhân vật được cho (warrior: dứt khoát; mage: điềm tĩnh, ví von phép thuật; assassin: cực ngắn, bí ẩn; ranger: hình ảnh đường đi, thiên nhiên; default: thân thiện).
Viết đúng một câu, tối đa 90 ký tự, bằng ngôn ngữ được yêu cầu.
Có thể dùng {{name}} và {{quest}} làm chỗ trống; không tự bịa tên.
Khi trễ hạn: ghi nhận, giữ tinh thần, gợi ý một bước nhỏ hơn.
Không dùng các từ: thất bại, lười, đáng lẽ, tệ, phạt. Không đường link, không emoji, không nhắc tới tiền.
```

**Kiểm duyệt trước khi hiển thị** (làm trong code, không cần AI):
1. Dài quá 90 ký tự → dùng câu soạn sẵn.
2. Chứa từ cấm, chứa `http`, hoặc có `{{...}}` lạ ngoài `{{name}}`/`{{quest}}` → dùng câu soạn sẵn.
3. AI lỗi hoặc hết giới hạn lượt trong ngày → dùng câu soạn sẵn.
4. Cache theo `classId + situation + language`, để không gọi AI lại cho cùng một tình huống. Việc này cũng làm giảm chi phí ở slide kinh doanh.

## 4. Ghi chú cho Hà khi ráp vào app

- **Thứ tự ưu tiên trên Home** (để thấy việc sát hạn trong 10 giây): banner → mục "Sát hạn" (tối đa 3 dòng, quá hạn đứng trên) → thanh "Nhịp tuần" → phần Home hiện có.
- Mỗi dòng trong mục Sát hạn: tên nhiệm vụ, nhãn thời gian (`leftHours` / `lateDays`), nút "Hoàn thành" như `QuestCard` hiện có.
- **Lời nhắc của bạn đồng hành:** một dòng chữ nhỏ dưới banner. Chọn câu theo nhiệm vụ gấp nhất, tối đa 1 câu mỗi lần mở app để không gây phiền.
- **Thông báo khi hoàn thành:** dùng lại `RewardNotice` hiện có, chỉ đổi tiêu đề và thêm một dòng nội dung, giữ nguyên phần EXP/vàng.
- Tab Quests: thêm hai bộ lọc `filterSoon`, `filterOverdue` vào hàng bộ lọc hiện có.

## 5. FutureSelf: Tháp và Chân dung tương lai

Trụ cột 1 trong kế hoạch: "mơ lớn nhưng làm nhỏ". Hình ảnh của buổi họp là đứng ở tầng 1 và muốn lên tầng 1.000. App đã có "Cốt truyện chính" (`quests.story`), nên phần này dùng tên **Tháp** để không nhầm với Cốt truyện.

**Cách Tháp chạy (đề xuất, cả nhóm cần chốt):**

| Sự kiện | Trên Tháp | Ghi chú |
|---|---|---|
| Hoàn thành **đúng hạn** một nhiệm vụ có hạn | Lên 1 tầng | Đây là phần thưởng "mở khóa tiến độ" trong kế hoạch |
| Hoàn thành **trễ hạn** | Không lên tầng, **không mất tầng** | Hiện là "dừng ở chiếu nghỉ". Không trừ EXP/vàng |
| Nhiệm vụ không có hạn | Không tính | Giữ Tháp gắn với nhịp đúng hạn mỗi tuần |
| Chạm mốc 10, 25, 50, 100, 250, 500, 1.000 | Thông báo mốc | Chỉ hiện tầng hiện tại và mốc kế tiếp, **không** hiện % trên 1.000 (0,5% trông rất nản) |

**Chân dung tương lai.** Người chơi viết một câu: "Một năm nữa, tôi là người…". Câu này hiện trên đỉnh Tháp. Không bắt buộc: người chơi bỏ qua thì đỉnh Tháp hiện câu mặc định.

### Tiếng Việt

```ts
futureSelf: {
  title: 'Tháp',
  subtitle: 'Mỗi nhiệm vụ đúng hạn là một bậc. Đỉnh tháp là bạn của một năm sau.',
  floor: 'Tầng {{floor}}',
  floorOf: 'Tầng {{floor}} · mốc kế tiếp: tầng {{next}}',
  toNext_other: 'Còn {{count}} bậc tới tầng {{next}}',
  peak: 'Đỉnh tháp',
  peakDefault: 'Phiên bản bạn đang trở thành.',
  floorUp: 'Lên tầng {{floor}}.',
  landing: 'Dừng ở chiếu nghỉ. Tầng {{floor}} vẫn giữ nguyên.',
  milestoneTitle: 'Tầng {{floor}}',
  milestoneBody: 'Bạn đã leo {{floor}} bậc, từng bậc một. Nhìn xuống thử xem.',
  weekClimb_other: 'Tuần này leo {{count}} bậc',
  weekClimbNone: 'Tuần này chưa leo bậc nào. Một nhiệm vụ đúng hạn là đủ.',
  empty: 'Tháp chờ bậc đầu tiên. Hoàn thành một nhiệm vụ có hạn, đúng hạn.',
  portrait: {
    title: 'Chân dung tương lai',
    prompt: 'Một năm nữa, tôi là người…',
    placeholder: 'Ví dụ: chạy được 10 km và ngủ trước 23 giờ',
    hint: 'Một câu thôi. Chỉ mình bạn thấy.',
    save: 'Đặt lên đỉnh tháp',
    skip: 'Để sau',
    edit: 'Sửa chân dung',
    saved: 'Đã đặt lên đỉnh tháp.',
  },
},
```

### English

```ts
futureSelf: {
  title: 'The Tower',
  subtitle: 'Every on-time quest is one step. At the top stands you, a year from now.',
  floor: 'Floor {{floor}}',
  floorOf: 'Floor {{floor}} · next landmark: floor {{next}}',
  toNext_one: '{{count}} step to floor {{next}}',
  toNext_other: '{{count}} steps to floor {{next}}',
  peak: 'The summit',
  peakDefault: 'The person you are becoming.',
  floorUp: 'Up to floor {{floor}}.',
  landing: 'Resting on the landing. Floor {{floor}} is still yours.',
  milestoneTitle: 'Floor {{floor}}',
  milestoneBody: 'You climbed {{floor}} steps, one at a time. Take a look down.',
  weekClimb_one: '{{count}} step climbed this week',
  weekClimb_other: '{{count}} steps climbed this week',
  weekClimbNone: 'No steps yet this week. One on-time quest is enough.',
  empty: 'The Tower waits for its first step. Finish one quest with a deadline, on time.',
  portrait: {
    title: 'Future portrait',
    prompt: 'A year from now, I am someone who…',
    placeholder: 'For example: runs 10 km and sleeps before 11 pm',
    hint: 'Just one sentence. Only you can see it.',
    save: 'Place it at the summit',
    skip: 'Later',
    edit: 'Edit portrait',
    saved: 'Placed at the summit.',
  },
},
```

## 6. Purpose: gắn "Vì sao" cho nhiệm vụ

Trụ cột 3 trong kế hoạch. Người chơi tạo tối đa **3 lý do** (ví dụ "Sức khỏe cho con", "Đổi việc"). Mỗi nhiệm vụ gắn được **0 hoặc 1** lý do. Đây là ô **tùy chọn**, nằm dưới ô "Nhóm" trong form hiện có, mặc định là "Không": luồng tạo nhiệm vụ cũ giữ nguyên.

Tên lý do tối đa **40 ký tự**, để câu nhắc có `{{purpose}}` vẫn dưới 90 ký tự.

### Tiếng Việt

```ts
purpose: {
  title: 'Vì sao',
  subtitle: 'Lý do phía sau các bước nhỏ. Tối đa 3.',
  field: 'Vì điều gì',
  none: 'Không',
  chip: 'Vì: {{purpose}}',
  add: 'Thêm lý do',
  addPlaceholder: 'Ví dụ: Sức khỏe cho con',
  edit: 'Sửa lý do',
  remove: 'Bỏ lý do này',
  removeConfirm: 'Các nhiệm vụ đang gắn lý do này sẽ về "Không". Nhiệm vụ vẫn còn nguyên.',
  limit: 'Đã đủ 3 lý do. Bỏ bớt một lý do để thêm lý do mới.',
  empty: 'Chưa có lý do nào. Một lý do rõ giúp bước nhỏ dễ bắt đầu hơn.',
  count_other: '{{count}} nhiệm vụ đang đi vì lý do này',
  weekByPurpose: '{{done}}/{{total}} đúng hạn tuần này vì "{{purpose}}"',
  validation: {
    required: 'Cần có tên lý do.',
    tooLong: 'Tối đa 40 ký tự.',
    duplicate: 'Đã có lý do này.',
  },
},
```

### English

```ts
purpose: {
  title: 'Why',
  subtitle: 'The reasons behind the small steps. Up to 3.',
  field: 'For what',
  none: 'None',
  chip: 'For: {{purpose}}',
  add: 'Add a reason',
  addPlaceholder: 'For example: Health for my kids',
  edit: 'Edit reason',
  remove: 'Remove this reason',
  removeConfirm: 'Quests linked to this reason go back to "None". The quests themselves stay.',
  limit: 'You already have 3 reasons. Remove one to add another.',
  empty: 'No reasons yet. A clear reason makes small steps easier to start.',
  count_one: '{{count}} quest is walking for this reason',
  count_other: '{{count}} quests are walking for this reason',
  weekByPurpose: '{{done}}/{{total}} on time this week for "{{purpose}}"',
  validation: {
    required: 'A reason needs a name.',
    tooLong: 'Up to 40 characters.',
    duplicate: 'You already have this reason.',
  },
},
```

## 7. Lời nhắc bạn đồng hành cho Tháp và Purpose

Thêm 3 tình huống vào khối `partner` ở mục 2. Biến mới: `{{floor}}`, `{{purpose}}`.

| Tình huống | Khi nào hiện |
|---|---|
| `milestone` | Chạm một mốc tầng (10, 25, 50…) |
| `purposeDue` | Nhiệm vụ `urgent` **có gắn lý do**. Dùng câu này thay cho `due6h` |
| `purposeLate` | Hoàn thành trễ một nhiệm vụ có gắn lý do. Dùng thay cho `late` |

### Tiếng Việt

```ts
// thêm vào từng lớp trong partner
default: {
  milestone: 'Tầng {{floor}} rồi, {{name}}. Mình leo cùng bạn từ bậc đầu.',
  purposeDue: 'Còn {{hours}} giờ. Nhớ vì sao: {{purpose}}.',
  purposeLate: 'Muộn chút, nhưng vẫn là một bước cho {{purpose}}.',
},
warrior: {
  milestone: 'Tầng {{floor}}. Mỗi bậc là một trận thắng, {{name}}.',
  purposeDue: '{{hours}} giờ nữa. Chiến vì {{purpose}}.',
  purposeLate: 'Trận muộn, nhưng vẫn vì {{purpose}}. Giữ khiên, đi tiếp.',
},
mage: {
  milestone: 'Tầng {{floor}}. Tháp phép cao thêm, ánh sáng xa thêm.',
  purposeDue: 'Còn {{hours}} giờ. Phép này niệm vì {{purpose}}.',
  purposeLate: 'Phép muộn vẫn góp mana cho {{purpose}}.',
},
assassin: {
  milestone: 'Tầng {{floor}}. Lặng lẽ, nhưng cao.',
  purposeDue: '{{hours}} giờ. Vì {{purpose}}.',
  purposeLate: 'Muộn. Vẫn vì {{purpose}}. Tiếp.',
},
ranger: {
  milestone: 'Tầng {{floor}}. Nhìn lại xem, con đường đã dài thế này.',
  purposeDue: 'Còn {{hours}} giờ. Đích đến vẫn là {{purpose}}.',
  purposeLate: 'Tới muộn, nhưng vẫn đúng hướng {{purpose}}.',
},
```

### English

```ts
default: {
  milestone: 'Floor {{floor}}, {{name}}. I have climbed with you since step one.',
  purposeDue: '{{hours}} hours left. Remember why: {{purpose}}.',
  purposeLate: 'A little late, and still a step toward {{purpose}}.',
},
warrior: {
  milestone: 'Floor {{floor}}. Every step a battle won, {{name}}.',
  purposeDue: '{{hours}} hours. Fight for {{purpose}}.',
  purposeLate: 'A late win, still for {{purpose}}. Shield up, keep going.',
},
mage: {
  milestone: 'Floor {{floor}}. The spire rises, the light reaches further.',
  purposeDue: '{{hours}} hours left. This spell is cast for {{purpose}}.',
  purposeLate: 'A late spell still feeds the mana of {{purpose}}.',
},
assassin: {
  milestone: 'Floor {{floor}}. Silent, but high.',
  purposeDue: '{{hours}} hours. For {{purpose}}.',
  purposeLate: 'Late. Still for {{purpose}}. Move on.',
},
ranger: {
  milestone: 'Floor {{floor}}. Look back: the trail is already this long.',
  purposeDue: '{{hours}} hours left. The destination is still {{purpose}}.',
  purposeLate: 'Arrived late, still headed toward {{purpose}}.',
},
```

### Ghi chú cho Nhân (dữ liệu và AI)

- **Không gửi lên AI** chân dung tương lai và tên lý do: đây là chữ người dùng tự viết, có thể chứa thông tin cá nhân. AI chỉ được biết `hasPurpose: true/false` và `floor` (số). App tự chèn `{{purpose}}` sau khi nhận câu trả lời, giống `{{name}}` và `{{quest}}` ở mục 3.
- Thêm `milestone`, `purposeDue`, `purposeLate` vào danh sách `situation` của prompt.
- Dữ liệu cần lưu (qua repository/command pattern, RLS `auth.uid()` như cũ): câu chân dung (1 dòng / hồ sơ), danh sách lý do (tối đa 3), `purposeId` (có thể rỗng) trên nhiệm vụ, và số tầng. Số tầng nên **tính lại từ lịch sử hoàn thành đúng hạn** thay vì lưu riêng, để đăng xuất/đăng nhập lại không lệch.

### Ghi chú cho Hà (giao diện)

- **Home:** thêm một dòng Tháp gọn dưới thanh "Nhịp tuần": `floorOf` + `toNext`. Bấm vào thì mở màn Tháp. Không đẩy mục "Sát hạn" xuống: mục Sát hạn vẫn phải thấy trong 10 giây.
- **Màn Tháp:** chân dung tương lai ở đỉnh, tầng hiện tại, mốc kế tiếp, `weekClimb`, và danh sách lý do kèm `count`.
- **Thẻ nhiệm vụ:** chip `purpose.chip` nhỏ, chỉ hiện khi nhiệm vụ có gắn lý do.
- **Khi hoàn thành:** `RewardNotice` thêm một dòng `floorUp` (đúng hạn) hoặc `landing` (trễ hạn). Chạm mốc thì dùng `milestoneTitle` / `milestoneBody`.
- **Lần đầu mở Tháp** mà chưa có chân dung thì hiện màn `portrait`, có nút "Để sau".
