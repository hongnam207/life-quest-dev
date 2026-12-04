# Đề 01 trên Supabase demo của BTC

## Chạy ứng dụng

Giữ cấu hình Supabase mặc định của repo BTC. Để trống hoặc bỏ hai giá
trị `EXPO_PUBLIC_SUPABASE_URL` và `EXPO_PUBLIC_SUPABASE_ANON_KEY` nếu
đang có trong `.env`. Không cần tạo project, chạy migration hay xin khoá
quản trị. Chạy `npm install` và `npx expo start --web` cho web. Dùng
`npx expo run:android` nếu cần cài bản dev trên Android.

## Dữ liệu

Bản này giữ quy tắc deadline, Purpose và AI Partner của commit `b467780`.
Dự án BTC chạy trên schema gốc. Phần bổ sung được ghi qua bảng `settings`
với RLS của BTC, gồm Purpose và liên kết, kết quả đúng hạn, cache lời nhắc,
lịch sử nhắc và dữ liệu đo lường. Không cần chạy migration
`20261204090000_deadline_partner.sql` trên dự án BTC.

AI Partner trong app dùng lời nhắc mẫu theo nhân vật. Chỉ đặt
`EXPO_PUBLIC_BTC_PARTNER_FUNCTION=1` nếu chủ dự án BTC đã triển khai
Edge Function tương ứng trên dự án đó. Expo Push vẫn có thể dùng AI qua
tiến trình demo đã cấu hình riêng.

- Nhiệm vụ, lần lặp và điểm thưởng dùng các bảng gốc. Radar tính hạn từ
  ngày hạn và kỳ lặp, dùng giờ địa phương và giới hạn ở tuần hiện tại.
- `settings` lưu liên kết `de01:purpose:<questId>` và bản chụp
  `de01:completion:<completionId>` theo tài khoản. Bản chụp chỉ được
  đọc kèm bản ghi hoàn thành tương ứng. Các tài khoản và bản ghi cũ
  chưa có dữ liệu Đề 01 vẫn đọc được.
- RLS do BTC thiết lập. Các thao tác đọc/ghi vẫn qua repository và
  command. Trạng thái và tầng được tính lại từ lịch sử khi đăng nhập.
- Nhắc trong app và thông báo hệ thống dùng mẫu câu Anh/Việt. Bản chạy
  trên schema BTC không phụ thuộc Expo Push, Edge Function, LLM hay
  dịch vụ ngoài.

## Bật thông báo hệ thống

Trong Cài đặt, bấm Bật thông báo và cấp quyền cho thiết bị. App Android/iOS
lên lịch cục bộ trong khung 3–6 giờ trước hạn cho các nhiệm vụ đang mở. Các lịch
được cập nhật khi sửa, hoàn thành hoặc xoá nhiệm vụ trên thiết bị, và huỷ khi
đăng xuất. Thiết bị có thể trì hoãn giờ hiện theo chế độ tiết kiệm pin.
Cần build lại app native để có module thông báo. Các thay đổi trên thiết
bị khác sẽ được đồng bộ khi mở lại app.

Trên web, dùng localhost hoặc HTTPS. Giữ tab còn mở, kể cả ở chế độ nền.
Tab đóng hoặc bị trình duyệt tạm dừng sẽ không chạy bộ hẹn giờ. Để hỗ trợ
Web Push sau khi đóng tab, cần một dịch vụ gửi riêng ở phía server.

## Kiểm tra demo

Dùng tài khoản thử đã được phép sử dụng. Tạo hai nhiệm vụ một lần, một
việc đến hạn hôm nay và một việc đã quá hạn trong cùng tuần. Nếu thử vào
thứ Hai, thực hiện ca quá hạn vào ngày kế tiếp để cả hai hạn thuộc cùng
tuần. Mở Radar, hoàn thành hai việc và đối chiếu thông báo. Đăng xuất rồi
đăng nhập lại, kiểm tra trạng thái trong lịch sử và tầng trên Radar.

Bật `EXPO_PUBLIC_DEADLINE_TRIAL=1` riêng cho buổi thử A/B. Nhóm A không
thấy Radar, nhóm B thấy Radar và lời nhắc. Dữ liệu thời gian tương tác
được lưu theo tài khoản trong các khoá `de01:trial:`. Ghi danh sách quest
đã giao vào Validation Log để tính mẫu số, kể cả quest chưa hoàn thành.
Đo riêng thời gian tới lúc người thử chỉ đúng nhiệm vụ nếu cần đối chiếu
mốc 10 giây.

```sh
npm run typecheck
npx tsx scripts/check-game-rules.ts
npx tsx scripts/check-deadline-rules.ts
```

## Ba tính năng điểm cộng

Khung giờ vàng dùng quy tắc của Cao Văn Nhân. Khi có ít nhất ba lượt
hoàn thành, chọn giờ thường hoàn thành nhất. Nếu chưa đủ lịch sử, chọn
21:00 và giới hạn giờ nhắc vào khung 3–6 giờ trước hạn.

### Demo Expo Push trên thiết bị thật

1. Chuẩn bị bản native có cấu hình đúng dự án Expo. Với Android, đặt
   `LIFEQUEST_GOOGLE_SERVICES_FILE` trỏ tới tệp Firebase của **đúng**
   package Android và cấu hình FCM V1 trên dự án Expo. Với iOS, cần cấu
   hình APNs cho bản native. Nếu dùng dự án Expo của đội, cấu hình
   `LIFEQUEST_EAS_PROJECT_ID` và `LIFEQUEST_EAS_OWNER` khi build.
2. Dùng một tài khoản demo riêng được phép sử dụng trên Supabase BTC.
   Trên thiết bị, đăng nhập tài khoản này, vào Cài đặt, chọn **Bật Expo
   Push** và cấp quyền. Mỗi tài khoản demo đăng ký một thiết bị. Bật Expo
   Push sẽ tạm dừng lịch nhắc cục bộ của thiết bị đó.
3. Sao chép `.env.push.example` thành `.env.push.local` trên máy chạy
   tiến trình gửi. Điền URL và publishable key của BTC, cùng thông tin
   đăng nhập của tài khoản demo. Tệp local này được Git bỏ qua. Nếu bật
   Expo Push Security, cấu hình thêm `EXPO_ACCESS_TOKEN`.
4. Chạy `node --env-file=.env.push.local scripts/send-quest-push.mjs --watch`.
   Tiến trình kiểm tra mỗi phút. Bỏ `--watch` để kiểm tra một lượt.
   Chuẩn bị việc có hạn trong ngày và chạy thử vào cửa sổ 3–6 giờ trước
   hạn. Mở app để đồng bộ lịch, sau đó đưa app về nền hoặc đóng app.
5. Kiểm tra lần lượt ticket trong log và thông báo trên thiết bị.
   Ticket thành công xác nhận Expo tiếp nhận, còn thông báo trên thiết
   bị là bằng chứng nhận được. Dừng tiến trình bằng Ctrl+C.

Tiến trình đăng nhập bằng quyền của tài khoản demo, đọc đúng dữ liệu
tài khoản đó theo RLS của BTC. Nó kiểm tra lại nhiệm vụ trước khi gửi
và dùng khoá duy nhất trong `settings` để ngăn hai lượt chạy gửi trùng.
Thiết kế này giữ nguyên schema và không yêu cầu service-role key.

### Lời nhắc AI theo giọng nhân vật

Điền `OPENAI_API_KEY` và `LIFEQUEST_AI_MODEL` trong `.env.push.local` nếu
muốn bật AI cho Expo Push. Chỉ gửi ngôn ngữ, giọng lớp nhân vật và tình
huống chung lên AI. Tên, email, nội dung nhiệm vụ và Purpose ở lại trong
LifeQuest. Câu trả lời tối đa 90 ký tự, được kiểm tra giọng gây áp lực,
liên kết và kiểm duyệt trước khi gửi. Nếu thiếu cấu hình, API lỗi hoặc
câu trả lời bị loại, tiến trình dùng mẫu tĩnh song ngữ.

Kiểm tra nhánh AI và kiểm duyệt: `node scripts/check-companion-reminder.mjs`.
