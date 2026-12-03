# Báo cáo rà soát LifeQuest và khả năng phát hành ứng dụng di động

**Phạm vi:** bản clone tại commit `fb27c13`, kiểm tra ngày 03/12/2026 trên Windows với Node 24.20.0 và npm 12.1.0. Báo cáo dựa trên mã, migrations, tài liệu repo và các lệnh kiểm tra cục bộ.

## 1. Kết luận

**Có thể đóng gói LifeQuest cho cả Android và iOS từ cùng mã nguồn hiện tại.** Đây là ứng dụng Expo + React Native đã có route, giao diện điện thoại và cấu hình đa nền tảng. Android đã có cấu hình APK nội bộ. iOS có cấu hình nền, nhưng còn thiếu bundle identifier và thiết lập ký/phân phối cho bản phát hành riêng.

Ưu tiên làm bản Android thử nội bộ, kiểm tra dữ liệu với Supabase riêng, rồi phát hành iOS qua TestFlight khi đã có tài khoản Apple phù hợp. Rủi ro lớn nhất trước khi mở cho nhiều người dùng nằm ở tính nhất quán của bản lưu khi mất mạng hoặc thao tác từ hai thiết bị.

## 2. Sản phẩm và kiến trúc

LifeQuest biến hoạt động ngoài đời thành nhiệm vụ. Hoàn thành nhiệm vụ đem lại EXP và vàng để lên cấp, mở kỹ năng, mua trang bị và tiến qua chiến dịch đánh theo lượt. Repo có sáu mục chính gồm Trang chủ, Nhiệm vụ, Chiến dịch, Nhân vật, Phần thưởng và Tiến độ, cùng màn hình đăng nhập, tạo nhân vật và cài đặt. Mỗi tài khoản có một bản lưu. Giao diện có tiếng Việt và tiếng Anh, thanh tab trên điện thoại và thanh bên từ chiều rộng 768 px.

| Thành phần | Vai trò |
| --- | --- |
| `app/`, `src/features/` | Expo Router và giao diện theo từng tính năng. Root layout khôi phục phiên, điều hướng đăng nhập/tạo nhân vật và nạp dữ liệu. |
| `src/domain/` | Luật EXP, phần thưởng, trang bị, kỹ năng, chiến đấu và thành tựu. Tách khỏi giao diện và cơ sở dữ liệu nên tái sử dụng được trên cả ba nền tảng. |
| `src/game/` | Điều phối thao tác và khởi tạo bản lưu. Command gọi luật, ghi dữ liệu, sau đó cập nhật Zustand. |
| `src/data/` | Supabase Auth và repositories gọi Postgres. Zod kiểm tra dữ liệu đầu vào tại ranh giới lưu trữ. AsyncStorage giữ phiên trên thiết bị. |
| `supabase/migrations/` | Tạo bảng, chỉ mục, RLS và dữ liệu cửa hàng. Migration thứ hai tự xác nhận email để phục vụ demo. |
| `vercel.json` | Xuất web tĩnh bằng Metro, chuyển route về trang gốc. APK và bản iOS dùng quy trình build native của Expo. |

Postgres là nguồn dữ liệu bản lưu. Zustand phục vụ hiển thị trong phiên đang mở. Việc đăng nhập cùng tài khoản trên thiết bị khác có thể nạp cùng bản lưu khi kết nối Supabase. Cần kiểm thử hai máy hoạt động đồng thời vì các thao tác hiện chưa có cơ chế giải quyết xung đột rõ ràng.

## 3. Kết quả kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| `npm ci --no-audit --no-fund` | Thành công, cài 546 package theo lockfile. |
| `npm run typecheck` | Đạt. |
| `npx tsx scripts/check-game-rules.ts` | Đạt. Bộ kiểm tra bao gồm luật game và các kịch bản lưu trữ giả lập. |
| `npm run build:web` | Xuất web thành công. Metro báo 1.748 module và 55 asset. |
| `npx expo install --check` | Báo 7 package lệch phiên bản Expo kỳ vọng, gồm Expo, Router, Splash Screen, AsyncStorage, React, React DOM và Worklets. |
| Bundle Android/iOS | Metro xuất bundle Hermes thành công cho cả hai nền tảng, khoảng 6,2 MB mỗi bundle. Đây là kết quả đóng gói JavaScript, chưa phải gói cài đặt. |
| APK/AAB/IPA và thiết bị thật | Chưa build gói native, ký ứng dụng hoặc chạy thử trên điện thoại. Chưa kiểm thử Supabase bằng tài khoản thật. |

## 4. Các điểm cần xử lý

| Ưu tiên | Phát hiện | Hành động |
| --- | --- | --- |
| Cao | `src/data/db/client.ts` đặt tên `withTransactionAsync` nhưng chỉ gọi `await work()`. `completeQuest` ghi người chơi, nhân vật và nhiệm vụ trước khi thêm bản ghi hoàn thành. Ràng buộc chống trùng của bảng hoàn thành không hoàn tác các lệnh ghi đã thành công. | Gói hoàn thành nhiệm vụ vào một RPC Postgres có kiểm tra chủ sở hữu và khóa chống xử lý trùng. Kiểm thử mất mạng và hai máy hoàn thành cùng nhiệm vụ. Áp dụng nguyên tắc tương tự cho mua đồ và các thao tác tài nguyên khác. |
| Cao | `createCharacter` tạo player, character và dữ liệu khởi tạo bằng nhiều request. Nếu lỗi sau khi tạo player, nhánh kiểm tra player đã tồn tại có thể chặn việc tạo lại. | Khởi tạo bản lưu bằng một transaction phía Postgres hoặc thiết kế quy trình khởi tạo có thể tiếp tục an toàn. |
| Cao trước phát hành | RLS tách dữ liệu theo từng tài khoản nhưng client có quyền cập nhật dữ liệu của chính mình. Luật thưởng chạy ở client nên dữ liệu EXP/vàng chưa thích hợp để làm nguồn điểm cho bảng xếp hạng hoặc giải thưởng. | Giữ mô hình hiện tại cho demo chơi đơn. Nếu bổ sung điểm cạnh tranh, thực thi và xác thực quy tắc ở backend. Kiểm thử RLS bằng hai tài khoản riêng. |
| Cao trước phát hành | Khi thiếu biến môi trường, client dùng Supabase demo. Migration demo tự xác nhận email. Luồng auth hiện tập trung vào đăng nhập/đăng ký. | Tách Supabase thử nghiệm và production, cấu hình URL và anon/publishable key cho từng bản build. Thiết kế xác minh email, khôi phục mật khẩu và xoá tài khoản nếu phát hành công khai. Kiểm thử callback/deep link trên điện thoại. |
| Trung bình | Các truy vấn lịch sử nhiệm vụ chưa thấy phân trang rõ ràng. Bản lưu dựa trên cloud, chưa thấy hàng đợi ghi offline. | Kiểm thử lịch sử dài, mạng yếu và mở app khi mất mạng. Bổ sung phân trang hoặc truy vấn tổng hợp khi dữ liệu tăng. Nếu offline là yêu cầu, thiết kế lưu cục bộ và xử lý xung đột thành hạng mục riêng. |
| Trung bình | Kiểm tra tương thích Expo báo phiên bản lệch. Tài liệu Agent.md vẫn có đoạn nói dùng SQLite và transaction thật, trong khi bản hiện tại dùng Supabase. | Đồng bộ dependency trên nhánh riêng rồi chạy lại kiểm tra. Cập nhật tài liệu kiến trúc và tránh xem test với dữ liệu giả lập là bằng chứng transaction production. |

## 5. Lộ trình Android và iOS

| Mục tiêu | Công việc |
| --- | --- |
| Android thử nội bộ | Dùng profile `preview` có sẵn để tạo APK. Nếu bản riêng do nhóm quản lý, kiểm tra quyền đối với EAS Project ID hiện tại, liên kết project của nhóm và chọn package name riêng nếu cần. Cài trên thiết bị thật và kiểm tra đăng nhập, tạo nhân vật, hoàn thành quest, đóng mở lại và đồng bộ. |
| Google Play | Thêm profile production cho AAB, quản lý keystore và versionCode, cấu hình Play Console. |
| iPhone thử nội bộ | Thêm `ios.bundleIdentifier`. Dùng EAS Build từ Windows hoặc dùng Xcode trên macOS cho build native cục bộ. Chọn bản phân phối nội bộ theo thiết bị đã đăng ký hoặc TestFlight tùy nhóm thử nghiệm. |
| App Store | Cấu hình Apple Developer, ký app, thiết lập App Store Connect và kiểm thử TestFlight. Kiểm tra quyền riêng tư và vòng đời tài khoản trước khi gửi duyệt. |

Tài liệu chính thức về [thiết lập EAS Build](https://docs.expo.dev/build/setup/) và [phân phối nội bộ](https://docs.expo.dev/build/internal-distribution/).

**Tiêu chí nghiệm thu bản thi:** cài được trên Android và iPhone mục tiêu, đăng nhập và khôi phục phiên, tạo nhân vật đúng một lần, hoàn thành nhiệm vụ chỉ nhận thưởng một lần khi bấm nhanh hoặc mất mạng, nạp lại cùng bản lưu trên thiết bị thứ hai, hiển thị tiếng Việt đúng và dùng được trên màn hình nhỏ. Repo có tệp MIT, nhưng nếu phát hành bản riêng vẫn cần đối chiếu thể lệ cuộc thi và quyền sử dụng tên, logo, tài nguyên của ban tổ chức.

