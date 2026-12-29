/**
 * Texts of the app's start screen: where a family tree lives, "My family trees", the
 * comparison of the two ways and the promise about data. Spread into `messages`.
 */
export const appMessages = {
  vi: {
    myTreesTitle: 'Gia phả của tôi',
    myTreesHint:
      'Mỗi gia phả là một bộ dữ liệu riêng. Hãy mở gia phả bạn muốn xem hoặc sửa.',
    treesLoadFailed:
      'Không đọc được danh sách gia phả trên máy này. Vui lòng thử lại.',
    treeUntitled: 'Gia phả chưa đặt tên',
    treeOnDevice: 'Trên máy này',
    treesKeptIn:
      'Gia phả trên máy này nằm trong thư mục {folder}. Gỡ app thì thư mục này vẫn còn.',
    treeCurrent: 'Đang dùng',
    treeOpen: 'Mở',
    treeOpenNamed: 'Mở {name}',
    treeRemoveNamed: 'Xoá {name}',
    treesAddHeading: 'Thêm gia phả',
    startTitle: 'Gia phả của bạn sẽ nằm ở đâu?',
    startText:
      'Có hai cách dùng {siteName}. Hãy chọn cách hợp với gia đình bạn; sau này bạn vẫn thêm được gia phả khác.',
    sourceLocalTitle: 'Gia phả trên máy này',
    sourceLocalText:
      'Thành viên, ảnh và mọi dữ liệu nằm trong một thư mục trên máy của bạn. Không cần tài khoản, không cần Internet, và chỉ người dùng máy này xem được.',
    treeNameLabel: 'Tên gia phả',
    treeNamePlaceholder: 'Ví dụ: Gia phả họ Nguyễn',
    treeCreate: 'Tạo gia phả',
    treeCreateFailed: 'Không tạo được gia phả. Vui lòng thử lại.',
    sourceCloudTitle: 'Kết nối gia phả của dòng họ',
    sourceCloudText:
      'Dùng chung gia phả mà dòng họ đã cài trên máy chủ riêng (bản web): bạn đăng nhập bằng tài khoản của mình, cả họ cùng xem và cùng cập nhật một gia phả.',
    comingSoon: 'Sắp ra mắt',
    sourceNoSync:
      'Hai cách này không đồng bộ với nhau: gia phả trên máy và gia phả của dòng họ là hai bộ dữ liệu riêng. Muốn chuyển dữ liệu từ bên này sang bên kia, hãy sao lưu ở một bên rồi phục hồi ở bên còn lại.',
    compareTitle: 'So sánh hai cách',
    compareTopic: 'Điểm khác nhau',
    compareLocal: 'Trên máy này',
    compareCloud: 'Kết nối dòng họ',
    compareWhere: 'Dữ liệu nằm ở đâu',
    compareWhereLocal: 'Trong một thư mục trên máy của bạn',
    compareWhereCloud: 'Trên máy chủ do chính dòng họ cài đặt và quản lý',
    compareWho: 'Ai xem và sửa được',
    compareWhoLocal: 'Người dùng máy này',
    compareWhoCloud:
      'Cả dòng họ, mỗi người một tài khoản với quyền xem hoặc sửa',
    compareAccount: 'Tài khoản',
    compareAccountLocal: 'Không cần',
    compareAccountCloud:
      'Email và mật khẩu, do quản trị viên của dòng họ duyệt',
    compareInternet: 'Internet',
    compareInternetLocal: 'Không cần',
    compareInternetCloud: 'Cần có',
    compareSetup: 'Bắt đầu',
    compareSetupLocal: 'Đặt tên gia phả là dùng được ngay',
    compareSetupCloud: 'Dòng họ cần một người cài bản web trước',
    compareBackup: 'Sao lưu',
    compareBackupLocal:
      'Bạn tự sao lưu ra file; app nhắc khi đã lâu chưa sao lưu',
    compareBackupCloud:
      'Người quản trị máy chủ của dòng họ lo; quản trị viên vẫn tải được bản sao lưu',
    promiseTitle: 'Dữ liệu là của bạn',
    promiseNoSending:
      'App không gửi dữ liệu gia phả đi đâu cả. Gia phả trên máy này chỉ nằm trên máy này.',
    promiseNoTracking:
      'Không quảng cáo, không theo dõi, không thu thập thống kê về cách bạn dùng app.',
    promiseNetwork:
      'App chỉ kết nối tới nguồn dữ liệu bạn đã chọn (máy chủ của dòng họ, nếu bạn kết nối) và tới GitHub để kiểm tra bản mới.',
    promiseExport:
      'Lúc nào bạn cũng lấy được toàn bộ dữ liệu ra: bản sao lưu đầy đủ kèm ảnh, GEDCOM hoặc CSV.',
    promiseLink: 'Đọc cam kết về quyền riêng tư',
    aboutLocalData:
      'Gia phả tạo trên máy này (thành viên, ảnh và mọi dữ liệu khác) nằm trong một thư mục trên chính máy của bạn. Tác giả dự án không nhận và không xem được dữ liệu đó.',
    twoWaysTitle: 'Hai cách dùng: app và web',
    // Where the app runs today: the one place to change when the phone app ships.
    appDevices: 'Windows và Mac, bản cho điện thoại sắp ra mắt',
    twoWaysText:
      'Bản web là gia phả dùng chung của cả dòng họ: dữ liệu nằm trên máy chủ do dòng họ tự cài đặt, mỗi người một tài khoản. App (cho {devices}) giữ gia phả ngay trên máy của bạn, không cần tài khoản hay Internet.',
    compareApp: 'App: gia phả trên máy của bạn',
    compareWeb: 'Web: gia phả của dòng họ',
    appGetTitle: 'Tải app',
    appFromMicrosoftStore: 'Tải từ Microsoft Store',
    appFromGithub: 'Tải từ GitHub',
    useAppTitle: 'Dùng app',
    useAppDescriptionShort: 'Tải app và xem địa chỉ gia phả này',
    useAppText:
      'Ngoài bản web này còn có app cho {devices}. App giữ được một gia phả riêng ngay trên máy của bạn, và kết nối được tới gia phả này của dòng họ: bạn đăng nhập bằng chính tài khoản đang dùng ở đây.',
    appAddressTitle: 'Địa chỉ gia phả của dòng họ',
    appAddressText:
      'Khi kết nối tới gia phả của dòng họ, app hỏi địa chỉ này: gõ hoặc dán địa chỉ (app trên điện thoại sẽ quét được mã). Mã chỉ chứa địa chỉ trang web, không chứa tài khoản hay mật khẩu; ai kết nối cũng phải đăng nhập bằng tài khoản của mình.',
    appAddressQrAlt: 'Mã QR chứa địa chỉ {address}',
    treeRemoveTitle: 'Xoá "{name}"?',
    treeRemoveText:
      'Mọi thành viên, ảnh và dữ liệu khác của gia phả này sẽ bị xoá khỏi máy và không lấy lại được. Hãy lưu một bản sao lưu trước khi xoá.',
    treeRemoveBackup: 'Lưu bản sao lưu',
    treeRemoveBackupSaved:
      'Đã lưu bản sao lưu. Hãy giữ file này ở nơi an toàn.',
    treeRemoveBackupMissing:
      'Đã lưu bản sao lưu, nhưng thiếu {count} ảnh không đọc được.',
    treeRemoveBackupFailed:
      'Không tạo được bản sao lưu của gia phả này. Nếu vẫn xoá, dữ liệu sẽ mất hẳn.',
    treeRemoveConfirm: 'Xoá gia phả',
    treeRemoveFailed: 'Không xoá được gia phả. Vui lòng thử lại.',
    updateTitle: 'Đã có phiên bản {version}',
    updateText:
      'App sẽ tải bản mới rồi tự mở lại. Dữ liệu của bạn vẫn giữ nguyên; hãy lưu những gì bạn đang nhập dở trước khi cập nhật.',
    updateChanges: 'Xem có gì mới',
    updateLater: 'Để sau',
    updateInstall: 'Cập nhật và mở lại',
    updateInstalling: 'Đang tải bản mới...',
    updateFailed:
      'Không cập nhật được. Vui lòng kiểm tra kết nối Internet rồi thử lại, hoặc tải bộ cài mới từ trang phát hành.'
  },
  en: {
    myTreesTitle: 'My family trees',
    myTreesHint:
      'Each family tree is a set of data of its own. Open the one you want to read or edit.',
    treesLoadFailed:
      'Could not read the family trees on this device. Please try again.',
    treeUntitled: 'Untitled family tree',
    treeOnDevice: 'On this device',
    treesKeptIn:
      'The family trees on this device are in the folder {folder}. Uninstalling the app leaves them there.',
    treeCurrent: 'In use',
    treeOpen: 'Open',
    treeOpenNamed: 'Open {name}',
    treeRemoveNamed: 'Delete {name}',
    treesAddHeading: 'Add a family tree',
    startTitle: 'Where will your family tree live?',
    startText:
      'There are two ways to use {siteName}. Choose the one that suits your family; you can add another family tree later.',
    sourceLocalTitle: 'A family tree on this device',
    sourceLocalText:
      'Members, photos and everything else stay in a folder on your own device. No account, no Internet, and only people using this device can see it.',
    treeNameLabel: 'Name of the family tree',
    treeNamePlaceholder: 'For example: The Nguyễn family',
    treeCreate: 'Create family tree',
    treeCreateFailed: 'Could not create the family tree. Please try again.',
    sourceCloudTitle: "Connect to my family's tree",
    sourceCloudText:
      'Share the tree your family set up on its own server (the web version): you sign in with your account, and the whole family reads and updates the same tree.',
    comingSoon: 'Coming soon',
    sourceNoSync:
      "The two ways do not sync with each other: a tree on this device and your family's shared tree are separate sets of data. To move data from one to the other, back up on one side and restore on the other.",
    compareTitle: 'The two ways compared',
    compareTopic: 'What differs',
    compareLocal: 'On this device',
    compareCloud: "Connected to my family's tree",
    compareWhere: 'Where the data is',
    compareWhereLocal: 'In a folder on your own device',
    compareWhereCloud: 'On a server your family set up and runs itself',
    compareWho: 'Who can read and edit',
    compareWhoLocal: 'Whoever uses this device',
    compareWhoCloud:
      'The whole family, each person with an account that may read or edit',
    compareAccount: 'Account',
    compareAccountLocal: 'None',
    compareAccountCloud:
      "Email and password, approved by your family's administrator",
    compareInternet: 'Internet',
    compareInternetLocal: 'Not needed',
    compareInternetCloud: 'Needed',
    compareSetup: 'Getting started',
    compareSetupLocal: 'Name the tree and start right away',
    compareSetupCloud: 'Someone in the family sets up the web version first',
    compareBackup: 'Backups',
    compareBackupLocal:
      'You save backups to a file; the app reminds you when it has been a while',
    compareBackupCloud:
      "Whoever runs the family's server takes care of them; administrators can still download a backup",
    promiseTitle: 'Your data is yours',
    promiseNoSending:
      'The app sends your family data nowhere. A tree on this device stays on this device.',
    promiseNoTracking:
      'No ads, no tracking, no statistics about how you use the app.',
    promiseNetwork:
      "The app only contacts the data source you chose (your family's server, if you connect to one) and GitHub, to check for a new version.",
    promiseExport:
      'You can take all your data out at any time: a full backup with photos, GEDCOM or CSV.',
    promiseLink: 'Read the privacy promise',
    aboutLocalData:
      'A family tree created on this device (members, photos and everything else) lives in a folder on your own device. The author of the project never receives it and cannot read it.',
    twoWaysTitle: 'Two ways to use it: the app and the web',
    appDevices: 'Windows and Mac, with phones to come',
    twoWaysText:
      "The web version is a family's shared tree: the data is on a server the family set up itself, and each person has an account. The app (for {devices}) keeps a family tree on your own device, with no account and no Internet.",
    compareApp: 'App: a tree on your device',
    compareWeb: "Web: your family's shared tree",
    appGetTitle: 'Get the app',
    appFromMicrosoftStore: 'Get it from Microsoft Store',
    appFromGithub: 'Download from GitHub',
    useAppTitle: 'Use the app',
    useAppDescriptionShort: "Get the app and see this tree's address",
    useAppText:
      'Besides this website there is an app for {devices}. It can keep a family tree of your own on your device, and it can connect to this shared family tree: you sign in with the account you use here.',
    appAddressTitle: "This family tree's address",
    appAddressText:
      "When it connects to your family's tree, the app asks for this address: type or paste it (the mobile app will scan the code). The code holds the website's address only, never an account or a password; everyone who connects still signs in with their own account.",
    appAddressQrAlt: 'QR code holding the address {address}',
    treeRemoveTitle: 'Delete "{name}"?',
    treeRemoveText:
      'Every member, photo and all other data of this family tree will be deleted from this device and cannot be brought back. Save a backup before you delete it.',
    treeRemoveBackup: 'Save a backup',
    treeRemoveBackupSaved: 'Backup saved. Keep the file somewhere safe.',
    treeRemoveBackupMissing:
      'Backup saved, but {count} photos could not be read and are missing from it.',
    treeRemoveBackupFailed:
      'Could not make a backup of this family tree. If you delete it anyway, its data is gone for good.',
    treeRemoveConfirm: 'Delete family tree',
    treeRemoveFailed: 'Could not delete the family tree. Please try again.',
    updateTitle: 'Version {version} is available',
    updateText:
      'The app will download the new version and open again. Your data stays as it is; save anything you are typing before you update.',
    updateChanges: "See what's new",
    updateLater: 'Later',
    updateInstall: 'Update and reopen',
    updateInstalling: 'Downloading the new version...',
    updateFailed:
      'The update did not work. Check your Internet connection and try again, or download the new installer from the release page.'
  }
}
