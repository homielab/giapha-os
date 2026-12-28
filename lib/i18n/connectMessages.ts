/**
 * Texts of the app connecting to a family's own site: the address, what the site says
 * about itself, the refusals and forgetting a site. Spread into `messages`.
 */
export const connectMessages = {
  vi: {
    connectTitle: 'Kết nối gia phả của dòng họ',
    connectAddressLabel: 'Địa chỉ trang gia phả của dòng họ',
    connectAddressHint:
      'Gõ hoặc dán địa chỉ trang web gia phả của dòng họ. Trên trang web đó, mục "Dùng app" hiện địa chỉ này kèm mã QR.',
    connectAddressPlaceholder: 'giapha.example.com',
    connectContinue: 'Tiếp tục',
    connectChecking: 'Đang hỏi trang gia phả...',
    connectAddressInvalid:
      'Địa chỉ chưa đúng. Hãy nhập địa chỉ trang web gia phả của dòng họ, ví dụ https://giapha.example.com. App chỉ kết nối qua https.',
    connectUnreachable:
      'Không kết nối được tới địa chỉ này. Hãy kiểm tra lại địa chỉ và kết nối Internet rồi thử lại.',
    connectNotASite:
      'Địa chỉ này không phải trang gia phả mà app kết nối được, hoặc trang đang dùng phiên bản quá cũ. Hãy kiểm tra lại địa chỉ, hoặc nhờ quản trị viên của dòng họ nâng cấp trang.',
    connectTooOld:
      'Trang gia phả này đang dùng phiên bản cũ hơn mức app cần nên app chưa kết nối được. Hãy nhờ quản trị viên của dòng họ nâng cấp trang (mục "Nâng cấp hệ thống" trên trang web), rồi thử lại.',
    connectNewer:
      'Trang gia phả này mới hơn phiên bản app bạn đang dùng. Hãy cập nhật app để mọi tính năng hoạt động đúng.',
    connectSiteLabel: 'Trang gia phả',
    connectDataLabel: 'Tài khoản và dữ liệu nằm tại',
    connectCheckHint:
      'Hãy kiểm tra đây đúng là tên và địa chỉ của dòng họ bạn trước khi nhập mật khẩu. App chỉ gửi mật khẩu tới máy chủ nêu trên và không lưu lại.',
    connectChangeAddress: 'Đổi địa chỉ',
    connectLoginDescription:
      'Đăng nhập bằng tài khoản bạn dùng trên trang gia phả của dòng họ.',
    connectSignUpDescription:
      'Tạo tài khoản thành viên mới. Quản trị viên của dòng họ sẽ duyệt tài khoản.',
    sourceConnect: 'Kết nối',
    treeOnFamilySite: 'Trên máy chủ của dòng họ',
    sourceForgetNamed: 'Ngắt kết nối {name}',
    sourceForgetTitle: 'Ngắt kết nối "{name}"?',
    sourceForgetText:
      'App sẽ đăng xuất và quên địa chỉ này trên máy. Dữ liệu trên máy chủ của dòng họ không bị ảnh hưởng, và bạn có thể kết nối lại bất cứ lúc nào.',
    sourceForgetConfirm: 'Ngắt kết nối',
    sourceForgetFailed: 'Không ngắt kết nối được. Vui lòng thử lại.'
  },
  en: {
    connectTitle: "Connect to my family's tree",
    connectAddressLabel: "Address of your family's tree",
    connectAddressHint:
      'Type or paste the address of your family\'s website. On that website, "Use the app" shows this address with a QR code.',
    connectAddressPlaceholder: 'familytree.example.com',
    connectContinue: 'Continue',
    connectChecking: 'Asking the family site...',
    connectAddressInvalid:
      "That is not a usable address. Enter the address of your family's website, for example https://familytree.example.com. The app connects over https only.",
    connectUnreachable:
      'Could not reach this address. Check the address and your Internet connection, then try again.',
    connectNotASite:
      "This address is not a family tree the app can connect to, or the site runs a version that is too old. Check the address, or ask your family's administrator to upgrade the site.",
    connectTooOld:
      'This family site runs an older version than the app needs, so the app cannot connect to it yet. Ask your family\'s administrator to upgrade the site ("System upgrade" on the website), then try again.',
    connectNewer:
      'This family site is newer than the app you are using. Update the app so every feature works as it should.',
    connectSiteLabel: 'Family site',
    connectDataLabel: 'Accounts and data are kept at',
    connectCheckHint:
      "Check that this is your family's name and address before you type your password. The app sends the password to the server named above only, and does not keep it.",
    connectChangeAddress: 'Change the address',
    connectLoginDescription:
      "Sign in with the account you use on your family's website.",
    connectSignUpDescription:
      "Create a new member account. Your family's administrator will approve it.",
    sourceConnect: 'Connect',
    treeOnFamilySite: "On your family's server",
    sourceForgetNamed: 'Disconnect {name}',
    sourceForgetTitle: 'Disconnect "{name}"?',
    sourceForgetText:
      "The app signs out and forgets this address on this device. The data on your family's server is not touched, and you can connect again at any time.",
    sourceForgetConfirm: 'Disconnect',
    sourceForgetFailed: 'Could not disconnect. Please try again.'
  }
}
