# Quyền riêng tư / Privacy

[Tiếng Việt](#tiếng-việt) · [English](#english)

## Tiếng Việt

Gia Phả OS là mã nguồn mở. Tác giả không vận hành máy chủ nào nhận dữ liệu của bạn, và không thu thập hay lưu trữ bất kỳ dữ liệu cá nhân nào.

### App trên máy tính (Windows, Mac)

- **Dữ liệu gia phả không được gửi đi đâu cả.** Mỗi gia phả tạo trên máy (thành viên, quan hệ, ảnh, ghi chú, sổ công đức và mọi dữ liệu khác) nằm trong một thư mục trên chính máy của bạn. Không cần tài khoản, không cần Internet.
- **Không quảng cáo, không theo dõi, không thống kê.** App không có analytics, telemetry hay báo cáo lỗi tự động.
- **App chỉ kết nối tới hai nơi:**
  - nguồn dữ liệu bạn đã chọn: với gia phả trên máy thì không có kết nối nào; khi bạn kết nối tới gia phả của dòng họ, app chỉ trao đổi với máy chủ mà dòng họ bạn tự cài đặt, và chỉ giữ trên máy địa chỉ trang web cùng phiên đăng nhập, không bao giờ giữ mật khẩu;
  - GitHub, để kiểm tra có bản mới của app hay không. Lần kiểm tra này không gửi kèm dữ liệu gia phả nào.
- **Liên kết ra ngoài** (ví dụ trang dự án) mở trong trình duyệt của máy, không mở trong app.
- **Bạn lấy được toàn bộ dữ liệu ra bất cứ lúc nào:** bản sao lưu đầy đủ kèm ảnh (Zip), JSON, GEDCOM hoặc CSV. File được lưu vào nơi bạn chọn.
- **Xoá là xoá hẳn:** khi bạn xoá một gia phả trên máy, thư mục của nó bị xoá khỏi máy. App hỏi lại và mời bạn lưu một bản sao lưu trước.
- **Gỡ app tải từ Microsoft Store không xoá gia phả.** Bản này giữ gia phả trong thư mục `GiaPhaOS` nằm trong thư mục người dùng của bạn (`C:\Users\<tên bạn>\GiaPhaOS`), và thư mục đó vẫn còn sau khi gỡ app. Muốn xoá hết, hãy xoá từng gia phả trong app trước khi gỡ, hoặc tự xoá thư mục đó.
- **Hai cách dùng không đồng bộ với nhau.** Gia phả trên máy và gia phả của dòng họ là hai bộ dữ liệu riêng; app không tự chép dữ liệu từ bên này sang bên kia.

### Bản web tự cài đặt

- Toàn bộ dữ liệu nằm trong tài khoản Supabase và máy chủ của chính người cài đặt. Tác giả dự án không có quyền truy cập.
- Mã nguồn không có analytics, tracking hay telemetry.
- Người quản trị bản cài đặt đó chịu trách nhiệm về dữ liệu của dòng họ mình: ai được duyệt, ai xem được gì, sao lưu ở đâu.

### Trang demo

Trang demo `giapha-os.homielab.com` dùng dữ liệu mẫu hư cấu. Đừng nhập thông tin cá nhân thật vào đó.

### Liên hệ

Câu hỏi về quyền riêng tư: mở một issue tại <https://github.com/homielab/giapha-os/issues>. Lỗi bảo mật: báo riêng theo [SECURITY.md](SECURITY.md).

## English

Gia Phả OS is open source. The author runs no server that receives your data, and does not collect or store any personal data.

### The desktop app (Windows, Mac)

- **Your family data is sent nowhere.** Every family tree created on the device (members, relationships, photos, notes, the merit book and everything else) lives in a folder on your own computer. No account and no Internet are needed.
- **No ads, no tracking, no statistics.** The app has no analytics, no telemetry and no automatic crash reports.
- **The app contacts only two places:**
  - the data source you chose: a tree on this device makes no connection at all; when you connect to your family's tree, the app talks only to the server your own family set up, and keeps only the site's address and your sign-in session on this device, never your password;
  - GitHub, to check whether a new version of the app exists. That check carries no family data.
- **Links to websites** (the project page, for example) open in your system's browser, not inside the app.
- **You can take all your data out at any time:** a full backup with photos (Zip), JSON, GEDCOM or CSV. The file is saved where you choose.
- **Deleting really deletes:** when you delete a tree on this device, its folder is removed from the computer. The app asks first and offers to save a backup.
- **Uninstalling the app from the Microsoft Store does not delete your family trees.** That version keeps them in the folder `GiaPhaOS` in your user folder (`C:\Users\<your name>\GiaPhaOS`), and the folder stays after the app is uninstalled. To remove everything, delete each family tree in the app before uninstalling, or delete that folder yourself.
- **The two ways do not sync with each other.** A tree on this device and your family's tree are two separate sets of data; the app never copies data from one to the other by itself.

### The self-hosted web version

- All data lives in the Supabase account and server of whoever installed it. The project's author has no access.
- The source code includes no analytics, tracking or telemetry.
- The administrator of that installation is responsible for their family's data: who is approved, who sees what, where backups are kept.

### The demo site

The demo at `giapha-os.homielab.com` uses fictional sample data. Do not enter real personal information there.

### Contact

Privacy questions: open an issue at <https://github.com/homielab/giapha-os/issues>. Security problems: report them privately as described in [SECURITY.md](SECURITY.md).
