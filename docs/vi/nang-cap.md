# Nâng cấp

[Tiếng Việt](nang-cap.md) | [English](../en/upgrade.md) · [← README](../../README.md)

## Nâng cấp hệ thống trong Dashboard

Admin có thể mở mục **Nâng cấp hệ thống** trong menu quản trị để kiểm tra version source code trên GitHub và version database, sau đó chạy các migration còn thiếu. Nếu source code hiện tại cũ hơn version mới nhất trên GitHub, hệ thống sẽ yêu cầu cập nhật source code trước khi cho phép chạy migration. Tính năng migration trực tiếp chỉ hoạt động khi đã cấu hình `SUPABASE_DB_URL` ở server. Nếu chưa cấu hình, trang `/dashboard/upgrade` vẫn cho phép copy SQL bundle tại `/setup` để chạy thủ công.

**Phục hồi dữ liệu cần migration `20261026000000_add_restore_backup.sql`.** Từ bản này, chức năng phục hồi (Dashboard → Dữ liệu) chạy trong một transaction của database qua hàm `restore_backup`: nếu có lỗi giữa chừng, dữ liệu hiện tại được giữ nguyên. Bản tự host đã cài từ trước cần chạy migration này (bấm chạy migration ở `/dashboard/upgrade`, hoặc chạy file trong `docs/migrations/` bằng Supabase SQL Editor). Khi chưa chạy, phục hồi vẫn hoạt động theo cách cũ (xoá rồi chèn từng phần, không có transaction) và hiển thị nhắc nâng cấp database. File phục hồi tối đa 25 MB; trên Vercel, request gửi lên server bị giới hạn khoảng 4,5 MB, nên gia phả rất lớn (vài nghìn thành viên trở lên) nên phục hồi trên bản self-host.

**Cập nhật thế hệ cần migration `20261026120000_add_update_generations.sql`.** Nút "Áp dụng" ở trang Phả hệ và tuỳ chọn cập nhật thế hệ con cháu khi sửa thành viên lưu tất cả thành viên bằng một lần gọi hàm `update_generations` của database, trong một transaction: một dòng lỗi (thành viên vừa bị xoá, không có quyền sửa) thì không dòng nào bị đổi và ứng dụng báo lỗi. Hàm chạy với quyền của người gọi (SECURITY INVOKER) nên RLS của bảng `persons` vẫn áp dụng. Khi chưa chạy migration, ứng dụng cập nhật từng người như trước và nhắc nâng cấp database.

**Gộp hồ sơ trùng cần migration `20261027120000_add_merge_persons.sql`.** Công cụ "Người có thể trùng" (Dashboard → Sao lưu & phục hồi) có nút gộp hai hồ sơ thành một qua hàm `merge_persons` của database, trong một transaction: quan hệ của hồ sơ bị gộp được chuyển sang hồ sơ giữ (quan hệ trùng và quan hệ giữa hai hồ sơ bị bỏ), chi tiết riêng tư điền vào trường trống của hồ sơ giữ, các trường trống (ngày sinh/mất, đời, thứ tự con, ảnh đại diện) lấy giá trị của hồ sơ bị gộp, tên khác được nhớ lại và ghi chú được nối thêm, rồi hồ sơ bị gộp bị xoá. Ứng dụng bắt buộc xem trước nội dung sẽ chuyển, khuyến nghị tải bản sao lưu trước và phải gõ đúng tên hồ sơ bị xoá mới cho chạy. Nếu sau khi gộp hồ sơ giữ sẽ có hơn 2 cha mẹ ruột, 2 cha mẹ ruột cùng giới, hoặc một hồ sơ là tổ tiên của hồ sơ kia (cây thành vòng lặp), phần xem trước hiện cảnh báo và phải tick "Tôi hiểu" mới gõ tên xác nhận được. Gộp không thể hoàn tác; một lỗi giữa chừng thì không gì bị đổi. Chỉ admin dùng được. Khi chưa chạy migration, nút gộp nhắc nâng cấp database.

**Sự kiện lặp hằng năm cần migration `20261027180000_custom_events_recurrence.sql`.** Migration thêm cột `recurrence` vào bảng `custom_events` (`none` = một lần, `yearly_solar` = hằng năm theo ngày/tháng dương lịch, `yearly_lunar` = hằng năm theo ngày/tháng âm lịch của ngày diễn ra, giữ tháng nhuận như ngày giỗ) với mặc định `none`: sự kiện cũ giữ nguyên, không mất dữ liệu, và cập nhật hàm `restore_backup` để phục hồi giữ kiểu lặp. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy migration, sự kiện một lần vẫn thêm/sửa bình thường; chọn kiểu lặp hằng năm sẽ báo lỗi database cho tới khi nâng cấp.

**Thêm file vào cây hiện tại cần migration `20261030180000_add_append_import.sql`.** Migration chỉ thêm hàm `append_import` (chỉ chèn, không xoá/sửa dòng nào), không đổi bảng. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, chế độ "Thêm vào cây hiện tại" báo cần nâng cấp và không thêm gì; phục hồi (thay toàn bộ cây) vẫn như cũ.

**Nơi an táng cần migration `20261028120000_add_burial_place.sql`.** Migration thêm cột `burial_place` (văn bản, có thể để trống) vào bảng `persons` để ghi nơi an táng của thành viên. Cột công khai như ngày mất: mọi thành viên đã được duyệt đều xem được, quyền (RLS) không đổi. Migration cũng cập nhật hàm `restore_backup` (phục hồi giữ nơi an táng; bản sao lưu cũ không có trường này thì để trống) và `merge_persons` (gộp hồ sơ điền nơi an táng còn trống của hồ sơ giữ từ hồ sơ bị gộp). Sao lưu JSON (định dạng v5) và CSV có thêm cột `burial_place`. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy migration, ứng dụng vẫn hoạt động như cũ, chỉ chưa lưu được nơi an táng.

**Khoá tài khoản thu hồi liên kết duyệt cần migration `20261031120000_revoke_approval_link_on_lock.sql`.** Migration chỉ định nghĩa lại hàm khoá/mở khoá tài khoản (`set_user_active_status`): khi khoá, yêu cầu duyệt chưa dùng của tài khoản đó được đánh dấu đã dùng. Không đổi bảng, không xoá dữ liệu; sao lưu/phục hồi không đổi. Trang **Nâng cấp hệ thống** tự liệt kê migration này.

**Tài khoản bị khoá không xin duyệt lại và duyệt an toàn khi đang khoá cần migration `20261031180000_lock_blocks_approval.sql`.** Migration thêm cột `locked_at` (có thể trống) vào bảng `profiles`: được ghi khi admin khoá tài khoản, xoá khi mở khoá. Tài khoản đang khoá có liên kết duyệt đã dùng hoặc đã thu hồi được điền sẵn; tài khoản chưa kích hoạt khác vẫn là "chờ duyệt". Migration cũng định nghĩa lại `set_user_active_status` (ghi/xoá `locked_at`) và thêm hàm `approve_user_request` (chỉ server gọi được bằng service role) để duyệt trong một giao dịch. Không xoá dữ liệu; sao lưu/phục hồi không đổi. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Tài khoản bị khoá trước migration này mà không có liên kết duyệt đã dùng hoặc đã thu hồi (ví dụ khoá trước migration `20261031120000`) vẫn được coi là chờ duyệt: khoá lại một lần ở **Quản lý người dùng** để ngừng email.

**Gắn thẻ thành viên trên ảnh cần migration `20261112120000_add_gallery_item_persons.sql`.** Migration thêm bảng `gallery_item_persons` (ảnh – thành viên, xoá ảnh hay xoá người thì thẻ tự xoá; quyền xem như `gallery_items`, chỉ admin/biên tập viên ghi) và cập nhật hàm `restore_backup` và `merge_persons`. Chỉ thêm, chạy lại nhiều lần không lỗi, không xoá dữ liệu. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, thư viện hoạt động như cũ, chỉ chưa gắn thẻ được.

**Trang Nhà thờ họ và dâng hương trực tuyến cần migration `20261224120000_add_ancestral_halls.sql`.** Migration thêm ba bảng (`ancestral_halls`, `hall_incense_offerings`, `hall_incense_prayers`) và cột `gallery_items.hall_id`. Chỉ thêm, chạy lại nhiều lần không lỗi, không xoá dữ liệu. Khi chưa chạy, ứng dụng hoạt động như cũ; trang Nhà thờ họ báo cần nâng cấp.

**Hai quy tắc được kiểm ngay trong database nhờ migration `20261224180000_enforce_rules_in_database.sql`.** Migration thêm hai trigger: lần dâng hương bị từ chối khi nhà thờ đã tắt dâng hương hoặc khi hương của chính người đó ở nhà thờ ấy còn cháy (một giờ), và giờ thắp luôn là giờ của database; thành viên còn quan hệ thì không xoá được (trước đây chỉ ứng dụng kiểm). Phục hồi sao lưu và gộp hồ sơ không bị ảnh hưởng. Migration cũng thêm hàm `schema_version()` trả về tên migration mới nhất của database, cho tài khoản đã đăng nhập. Chỉ thêm, chạy lại nhiều lần không lỗi, không đổi bảng, không xoá dữ liệu. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, ứng dụng hoạt động như cũ.

**Gộp hồ sơ giữ đúng trang nhà thờ nhờ migration `20261227120000_merge_persons_keeps_hall_links.sql`.** Migration thay hàm `merge_persons`: nhà thờ đang ghi hồ sơ bị gộp là trưởng họ, người trông nom hay vị được thờ sẽ ghi hồ sơ giữ, mỗi vị một lần. Migration cũng cập nhật `schema_version()`. Không đổi bảng, không đổi dữ liệu, chạy lại nhiều lần không lỗi. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, gộp hồ sơ hoạt động như cũ và nhà thờ có thể còn tên của hồ sơ đã gộp nhưng mất liên kết.

**Sổ công đức cần migration `20261227180000_add_hall_merit_book.sql`.** Migration thêm hai cột vào `ancestral_halls` (`merit_enabled`, `merit_account`) và hai bảng: `hall_merit_entries` (sổ mà mọi thành viên đã duyệt đọc được, quản trị viên ghi) và `hall_merit_private` (tên người đóng góp ẩn danh; chỉ quản trị viên đọc). Migration thay hàm `merge_persons` để khoản công đức của hồ sơ bị gộp chuyển sang hồ sơ giữ, và cập nhật `schema_version()`. Chỉ thêm, chạy lại nhiều lần không lỗi, không xoá dữ liệu. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, trang nhà thờ hoạt động như cũ: sổ công đức trống, chưa ghi được khoản nào và nhà thờ được lưu không kèm tài khoản.

**App kết nối được với trang web của dòng họ sau khi chạy migration `20261228160000_schema_version_for_the_app.sql`.** Migration không đổi bảng nào: nó cập nhật `schema_version()` và cho phép đọc hàm này trước khi đăng nhập (hàm chỉ trả về tên migration mới nhất), để app biết trang web đã đủ mới chưa. Chạy lại nhiều lần không lỗi, không xoá dữ liệu. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, trang web vẫn hoạt động như cũ; app từ chối kết nối và nhắc nâng cấp.

**Chỉ quản trị viên tạo được tài khoản bằng tên đăng nhập sau khi chạy migration `20261229180000_username_accounts_by_administrators.sql`.** Migration thêm một quy tắc trên bảng tài khoản: đăng ký mới hoặc đổi địa chỉ thành dạng `@username.invalid` bị từ chối, trừ khi quản trị viên tạo ở trang Người dùng. Nó cũng cập nhật `schema_version()`. Không đổi bảng hay dữ liệu nào; các tài khoản đang có, kể cả tài khoản bằng tên đăng nhập, đăng nhập như cũ; sao lưu và khôi phục không đổi. Chạy lại nhiều lần không lỗi. Trang **Nâng cấp hệ thống** tự liệt kê migration này.

**Giới thiệu dòng họ và cách gọi riêng cần migration `20261223120000_add_family_settings.sql`.** Migration thêm bảng `family_settings` (một dòng: lời giới thiệu và bảng cách gọi; thành viên đã duyệt xem được, chỉ admin sửa). Chỉ thêm, chạy lại nhiều lần không lỗi, không xoá dữ liệu. Trang **Nâng cấp hệ thống** tự liệt kê migration này. Khi chưa chạy, ứng dụng hoạt động như cũ, chỉ chưa viết được lời giới thiệu và chưa đổi được cách gọi.

## Hướng dẫn cập nhật source code

Khi trang `/dashboard/upgrade` thông báo source code đang cũ, hãy cập nhật **toàn bộ source code** lên version mới nhất. Không chỉ sửa số `version` trong `package.json` để bỏ qua cảnh báo, vì migration có thể yêu cầu các thay đổi tương ứng trong code.

**Nếu deploy trên Vercel** (làm hết trên trang web, không cần gõ lệnh):

Trước tiên, tải một bản sao lưu ở **Sao lưu & phục hồi**. Các bước dưới đây chỉ đổi source code, không đụng tới dữ liệu hay biến môi trường. Đừng xoá project trong Vercel hoặc Supabase.

Mở repository của bạn trên GitHub (Vercel → project → **Settings → Git** cho biết tên). Nếu dưới tên repository có dòng "forked from homielab/giapha-os", bạn đã có fork: chỉ cần làm phần **Mỗi lần có bản mới**. Nếu không, đó là bản sao riêng do nút Deploy tạo ra, không tự lấy được bản mới: làm phần **Lần đầu** một lần.

Lần đầu, chuyển Vercel sang một fork:

1. Đăng nhập GitHub, mở [trang tạo fork](https://github.com/homielab/giapha-os/fork), đặt **Repository name** khác tên repository đang có, ví dụ `giapha-os-moi`, rồi bấm **Create fork**. Fork là công khai nhưng chỉ chứa source code, không có dữ liệu gia phả.
2. Trong Vercel, mở project → **Settings → Git**, bấm **Disconnect**, chọn **GitHub** rồi **Connect** fork vừa tạo. Không thấy fork trong danh sách thì cấp quyền cho Vercel đọc repository đó trên GitHub.
3. Mở **Deployments**, bấm **Create Deployment**, nhập `main` rồi xác nhận. Chờ tới khi trạng thái là **Ready**.
4. Mở lại `/dashboard/upgrade`, bấm **Kiểm tra lại**. Khi version hiện tại không thấp hơn version trên GitHub, bấm **Áp dụng thay đổi** nếu còn migration đang chờ.

Mỗi lần có bản mới:

1. Mở fork trên GitHub, bấm **Sync fork → Update branch**. Vercel tự deploy bản mới.
2. Khi Vercel báo **Ready**, làm lại bước 4 ở trên.

Danh sách migration có thể gồm cả `schema.sql` và các file cũ nếu trước đây bạn cài database bằng cách dán SQL. Chạy lại chúng không làm mất dữ liệu.

Nếu bạn đã tự sửa source code, fork mới không có các thay đổi đó: hãy chép chúng sang fork trước khi chuyển.

**Nếu chạy local hoặc self-host:**

```bash
git fetch origin
git pull --ff-only origin main
bun install
bun run build
```

Sau đó khởi động lại ứng dụng bằng lệnh đang dùng, ví dụ `bun run start`. Khi source code đã cập nhật, admin có thể quay lại `/dashboard/upgrade` để chạy migration database. Nên sao lưu database trước khi nâng cấp; nếu chưa cấu hình `SUPABASE_DB_URL`, dùng SQL bundle tại `/setup` theo hướng dẫn ở trên.
