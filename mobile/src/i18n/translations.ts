import type { AppLanguage } from '../types';

export const DEFAULT_LANGUAGE: AppLanguage = 'vi';

export interface LanguageOption {
  code: AppLanguage;
  flag: string;
  nativeName: string;
  viName: string;
  enName: string;
  isDefault?: boolean;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'vi', flag: '🇻🇳', nativeName: 'Tiếng Việt', viName: 'Tiếng Việt', enName: 'Vietnamese', isDefault: true },
  { code: 'en', flag: '🇬🇧', nativeName: 'English', viName: 'Tiếng Anh', enName: 'English' },
  { code: 'zh', flag: '🇨🇳', nativeName: '中文 (简体)', viName: 'Tiếng Trung', enName: 'Chinese' },
  { code: 'ja', flag: '🇯🇵', nativeName: '日本語', viName: 'Tiếng Nhật', enName: 'Japanese' },
  { code: 'ko', flag: '🇰🇷', nativeName: '한국어', viName: 'Tiếng Hàn', enName: 'Korean' },
  { code: 'fr', flag: '🇫🇷', nativeName: 'Français', viName: 'Tiếng Pháp', enName: 'French' },
  { code: 'de', flag: '🇩🇪', nativeName: 'Deutsch', viName: 'Tiếng Đức', enName: 'German' },
  { code: 'es', flag: '🇪🇸', nativeName: 'Español', viName: 'Tiếng Tây Ban Nha', enName: 'Spanish' },
  { code: 'pt', flag: '🇵🇹', nativeName: 'Português', viName: 'Tiếng Bồ Đào Nha', enName: 'Portuguese' },
  { code: 'ru', flag: '🇷🇺', nativeName: 'Русский', viName: 'Tiếng Nga', enName: 'Russian' },
  { code: 'th', flag: '🇹🇭', nativeName: 'ไทย', viName: 'Tiếng Thái', enName: 'Thai' },
  { code: 'id', flag: '🇮🇩', nativeName: 'Bahasa Indonesia', viName: 'Tiếng Indonesia', enName: 'Indonesian' },
  { code: 'hi', flag: '🇮🇳', nativeName: 'हिन्दी', viName: 'Tiếng Hindi', enName: 'Hindi' },
  { code: 'ar', flag: '🇸🇦', nativeName: 'العربية', viName: 'Tiếng Ả Rập', enName: 'Arabic' },
];

export interface TranslationStrings {
  tabs: {
    home: string;
    projects: string;
    contact: string;
    cart: string;
    profile: string;
    settings: string;
  };
  common: {
    settings: string;
    back: string;
    close: string;
    later: string;
    updateNow: string;
    updating: string;
    checkAgain: string;
    checking: string;
    saveOk: string;
    change: string;
    cancel: string;
    deleteBtn: string;
    defaultBadge: string;
    resetDefaultLang: string;
    searchLanguagePlaceholder: string;
    noLanguageFound: string;
  };
  home: {
    searchPlaceholder: string;
    topSelling: string;
    categories: string;
    allProducts: string;
    heroTag: string;
    heroTitle: string;
    consultBtn: string;
    projectsBtn: string;
    catAll: string;
    priceAll: string;
    priceUnder1m: string;
    price1to3m: string;
    priceOver3m: string;
    sortDefault: string;
    sortBest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    recentSearches: string;
    clearHistory: string;
    voucherWarehouse: string;
    saveCode: string;
    savedCode: string;
    soldPrefix: string;
  };
  profile: {
    title: string;
    guestTitle: string;
    settingsCardTitle: string;
    settingsCardSub: string;
    updateAvailableBadge: string;
  };
  cart: {
    headerTitle: string;
    emptyTitle: string;
    emptySub: string;
    shopBtn: string;
    shippingTitle: string;
    paymentMethod: string;
    codLabel: string;
    qrLabel: string;
    qrScanTitle: string;
    qrAmountLabel: string;
    qrMemoLabel: string;
    qrShareBtn: string;
    qrTapZoom: string;
    qrSuccessTitle: string;
    qrSuccessDesc: string;
    qrDoneBtn: string;
    subtotal: string;
    shippingFee: string;
    totalLabel: string;
    placeOrderBtn: string;
    processingBtn: string;
  };
  projects: {
    headerTitle: string;
    consultBtn: string;
    videoTitle: string;
    muteBtn: string;
    unmuteBtn: string;
  };
  contact: {
    headerTitle: string;
    storeInfoTitle: string;
    addressLabel: string;
    hotlineLabel: string;
    emailLabel: string;
    callNow: string;
    chatZalo: string;
    mapBtn: string;
    formTitle: string;
    nameLabel: string;
    phoneLabel: string;
    issueLabel: string;
    submitBtn: string;
  };
  notifications: {
    headerTitle: string;
    loginPrompt: string;
    loginNow: string;
    emptyTitle: string;
    promoSection: string;
    saleDayTitle: string;
    voucherAvailableTitle: string;
  };
  productDetail: {
    descTab: string;
    warrantyTab: string;
    reviewsTab: string;
    addCartBtn: string;
    buyNowBtn: string;
    outOfStock: string;
    relatedTitle: string;
    submitReviewBtn: string;
    sendingBtn: string;
  };
  auth: {
    loginTop: string;
    welcomeBack: string;
    loginSub: string;
    usernameLabel: string;
    passwordLabel: string;
    loginBtn: string;
    forgotPass: string;
    orGoogle: string;
    registerTop: string;
    registerBtn: string;
  };
  settings: {
    headerTitle: string;
    notifSectionTitle: string;
    notifOrders: string;
    notifOrdersSub: string;
    notifPromo: string;
    notifPromoSub: string;
    notifSupport: string;
    notifSupportSub: string;
    langSectionTitle: string;
    langPickerTitle: string;
    langSupportedCount: string;
    langSeeAll: string;
    langNote: string;
    privacySectionTitle: string;
    privacyHistory: string;
    privacyHistorySub: string;
    privacyCloudSync: string;
    privacyCloudSyncSub: string;
    clearCacheBtn: string;
    clearCacheDoneTitle: string;
    clearCacheDoneMsg: string;
    privacyPolicyBtn: string;
    privacyPolicyContent: string;
    deleteAccountBtn: string;
    deleteConfirmTitle: string;
    deleteConfirmMsg: string;
    deletedTitle: string;
    deletedMsg: string;
    supportSectionTitle: string;
    supportTicketBtn: string;
    supportZaloBtn: string;
    supportHotlineBtn: string;
    faqTitle: string;
    faqItems: Array<{ q: string; a: string }>;
    updateSectionTitle: string;
    currentVersionLabel: string;
    newUpdateFound: string;
    upToDate: string;
    updateBtn: string;
    checkUpdateBtn: string;
    newVersionInfoTitle: string;
    otaTypeLabel: string;
    apkTypeLabel: string;
    noNewUpdateSub: string;
    channelLabel: string;
    openSettingsPermission: string;
    downloadViaBrowser: string;
    apkAutoDownloadNote: string;
    downloadingApkProgress: string;
  };
}

type PartialTranslation = {
  tabs: TranslationStrings['tabs'];
  common: TranslationStrings['common'];
  home: Partial<TranslationStrings['home']> & Pick<TranslationStrings['home'], 'searchPlaceholder' | 'topSelling' | 'categories' | 'allProducts' | 'heroTag' | 'heroTitle' | 'consultBtn' | 'projectsBtn'>;
  profile: TranslationStrings['profile'];
  cart?: Partial<TranslationStrings['cart']>;
  projects?: Partial<TranslationStrings['projects']>;
  contact?: Partial<TranslationStrings['contact']>;
  notifications?: Partial<TranslationStrings['notifications']>;
  productDetail?: Partial<TranslationStrings['productDetail']>;
  auth?: Partial<TranslationStrings['auth']>;
  settings: Omit<TranslationStrings['settings'], 'apkAutoDownloadNote' | 'downloadingApkProgress'> &
    Partial<Pick<TranslationStrings['settings'], 'apkAutoDownloadNote' | 'downloadingApkProgress'>>;
};

const VI_FULL: TranslationStrings = {
  tabs: {
    home: 'Trang chủ',
    projects: 'Dự án',
    contact: 'Liên hệ',
    cart: 'Giỏ hàng',
    profile: 'Tài khoản',
    settings: 'Cài đặt',
  },
  common: {
    settings: 'Cài đặt',
    back: 'Quay lại',
    close: 'Đóng',
    later: 'Để sau',
    updateNow: 'Cập nhật ngay',
    updating: 'Đang cập nhật...',
    checkAgain: 'Kiểm tra lại',
    checking: 'Đang kiểm tra...',
    saveOk: 'Đã lưu cài đặt',
    change: 'Thay đổi',
    cancel: 'Hủy',
    deleteBtn: 'Xóa vĩnh viễn',
    defaultBadge: 'Mặc định',
    resetDefaultLang: 'Đặt lại mặc định (Tiếng Việt)',
    searchLanguagePlaceholder: 'Tìm ngôn ngữ (VD: Việt, English, 日本語...)',
    noLanguageFound: 'Không tìm thấy ngôn ngữ phù hợp.',
  },
  home: {
    searchPlaceholder: 'Tìm camera, wifi, đầu ghi...',
    topSelling: 'Top Bán Chạy',
    categories: 'Danh mục thiết bị',
    allProducts: 'Tất cả sản phẩm',
    heroTag: 'Công nghệ Camera AI 4.0 Tiên Tiến',
    heroTitle: 'Giải Pháp An Ninh Toàn Diện',
    consultBtn: 'Tư vấn miễn phí',
    projectsBtn: 'Xem dự án',
    catAll: 'Tất cả',
    priceAll: 'Tất cả giá',
    priceUnder1m: 'Dưới 1 triệu',
    price1to3m: '1 - 3 triệu',
    priceOver3m: 'Trên 3 triệu',
    sortDefault: 'Mặc định',
    sortBest: 'Bán chạy',
    sortPriceAsc: 'Giá tăng ↑',
    sortPriceDesc: 'Giá giảm ↓',
    recentSearches: 'Tìm gần đây',
    clearHistory: 'Xóa',
    voucherWarehouse: 'Kho Voucher Giảm Giá',
    saveCode: 'Lưu mã',
    savedCode: 'Đã lưu',
    soldPrefix: 'Đã bán',
  },
  profile: {
    title: 'Tài khoản',
    guestTitle: 'Chào mừng đến với CIOs Camera',
    settingsCardTitle: 'Cài đặt & Cập nhật',
    settingsCardSub: 'Thông báo, ngôn ngữ, riêng tư, hỗ trợ & phiên bản',
    updateAvailableBadge: 'Có bản mới',
  },
  cart: {
    headerTitle: 'Giỏ hàng',
    emptyTitle: 'Giỏ hàng đang trống',
    emptySub: 'Hãy chọn cho mình camera hoặc thiết bị an ninh phù hợp nhé.',
    shopBtn: 'Khám phá sản phẩm',
    shippingTitle: 'Thông tin nhận hàng',
    paymentMethod: 'Phương thức thanh toán',
    codLabel: 'Thanh toán khi nhận (COD)',
    qrLabel: 'Chuyển khoản QR',
    qrScanTitle: 'Quét mã VietQR / MoMo / Napas 247 để thanh toán',
    qrAmountLabel: 'Số tiền chuyển',
    qrMemoLabel: 'Nội dung CK',
    qrShareBtn: 'Chia sẻ thông tin CK',
    qrTapZoom: 'Chạm mã QR để phóng to',
    qrSuccessTitle: 'Đặt hàng thành công!',
    qrSuccessDesc: 'Vui lòng quét mã QR bên dưới để hoàn tất thanh toán chuyển khoản cho đơn hàng:',
    qrDoneBtn: 'Đã chuyển khoản • Xem đơn',
    subtotal: 'Tạm tính',
    shippingFee: 'Phí vận chuyển',
    totalLabel: 'Tổng thanh toán',
    placeOrderBtn: 'ĐẶT HÀNG NGAY',
    processingBtn: 'Đang xử lý...',
  },
  projects: {
    headerTitle: 'Dự án đã triển khai',
    consultBtn: 'Tư vấn',
    videoTitle: 'VIDEO GIỚI THIỆU CÔNG TY',
    muteBtn: 'Bật tiếng',
    unmuteBtn: 'Tắt tiếng',
  },
  contact: {
    headerTitle: 'Liên hệ & Hỗ trợ 24/7',
    storeInfoTitle: 'Thông tin cửa hàng CIOs Camera',
    addressLabel: 'Địa chỉ showroom',
    hotlineLabel: 'Hotline kỹ thuật & bảo hành',
    emailLabel: 'Email hỗ trợ',
    callNow: 'Gọi ngay',
    chatZalo: 'Chat Zalo',
    mapBtn: 'Bản đồ',
    formTitle: 'Gửi tin nhắn / Yêu cầu báo giá',
    nameLabel: 'Họ và tên *',
    phoneLabel: 'Số điện thoại *',
    issueLabel: 'Nội dung cần hỗ trợ *',
    submitBtn: 'GỬI YÊU CẦU NGAY',
  },
  notifications: {
    headerTitle: 'Thông báo của bạn',
    loginPrompt: 'Đăng nhập để xem thông báo',
    loginNow: 'Đăng nhập ngay',
    emptyTitle: 'Chưa có thông báo mới',
    promoSection: 'Ưu đãi & Ngày Vàng',
    saleDayTitle: 'Hôm nay là Ngày Vàng CIOs Camera!',
    voucherAvailableTitle: 'Mã giảm giá đang mở',
  },
  productDetail: {
    descTab: 'Mô tả',
    warrantyTab: 'Chính sách',
    reviewsTab: 'Đánh giá',
    addCartBtn: 'Thêm vào giỏ',
    buyNowBtn: 'Mua ngay',
    outOfStock: 'Hết hàng',
    relatedTitle: 'Sản phẩm liên quan',
    submitReviewBtn: 'Gửi đánh giá',
    sendingBtn: 'Đang gửi...',
  },
  auth: {
    loginTop: 'Đăng nhập',
    welcomeBack: 'CHÀO MỪNG TRỞ LẠI!',
    loginSub: 'Đăng nhập tài khoản CIOs Camera của bạn',
    usernameLabel: 'Tên đăng nhập hoặc Email',
    passwordLabel: 'Mật khẩu',
    loginBtn: 'ĐĂNG NHẬP',
    forgotPass: 'Quên mật khẩu?',
    orGoogle: 'Đăng nhập bằng Google',
    registerTop: 'Đăng ký',
    registerBtn: 'ĐĂNG KÝ NGAY',
  },
  settings: {
    headerTitle: 'Cài đặt ứng dụng',
    notifSectionTitle: 'Cài đặt thông báo',
    notifOrders: 'Thông báo đơn hàng',
    notifOrdersSub: 'Cập nhật khi đơn được duyệt hoặc đang giao',
    notifPromo: 'Khuyến mãi & Ngày Vàng',
    notifPromoSub: 'Nhận ưu đãi giảm giá và mã voucher mới',
    notifSupport: 'Phản hồi kỹ thuật viên',
    notifSupportSub: 'Báo ngay khi bộ phận hỗ trợ trả lời yêu cầu',
    langSectionTitle: 'Ngôn ngữ hiển thị',
    langPickerTitle: 'Chọn ngôn ngữ thế giới',
    langSupportedCount: '14 ngôn ngữ thế giới • Mặc định: Tiếng Việt',
    langSeeAll: 'Tất cả (14)',
    langNote: 'Hỗ trợ 14 ngôn ngữ phổ biến trên thế giới. Mặc định luôn là Tiếng Việt.',
    privacySectionTitle: 'Cài đặt riêng tư',
    privacyHistory: 'Lưu gợi ý & cache ngoại tuyến',
    privacyHistorySub: 'Giữ danh mục sản phẩm để mở app tức thì khi mất mạng',
    privacyCloudSync: 'Đồng bộ giỏ hàng & yêu thích lên Cloud',
    privacyCloudSyncSub: 'Tự đồng bộ tài khoản giữa Website và App Mobile',
    clearCacheBtn: 'Xóa bộ nhớ đệm (Cache ảnh & sản phẩm)',
    clearCacheDoneTitle: 'Đã dọn bộ nhớ đệm',
    clearCacheDoneMsg: 'Toàn bộ cache sản phẩm và hình ảnh tạm trên thiết bị đã được xóa sạch.',
    privacyPolicyBtn: 'Chính sách bảo mật & Quyền riêng tư',
    privacyPolicyContent:
      '1. Thu thập thông tin: CIOs Camera chỉ lưu trữ tên tài khoản, email, số điện thoại và địa chỉ giao hàng nhằm xử lý đơn hàng, bảo hành 24 tháng và hỗ trợ kỹ thuật.\n\n2. Bảo mật & Quyền riêng tư: Dữ liệu phiên đăng nhập được lưu trên thiết bị và đồng bộ qua kết nối HTTPS tới máy chủ CIOs Camera. Chúng tôi không bán hoặc chia sẻ thông tin cá nhân cho bên thứ ba.\n\n3. Quyền kiểm soát dữ liệu: Bạn có thể tắt đồng bộ Cloud, xóa bộ nhớ đệm trên thiết bị hoặc xóa vĩnh viễn tài khoản bất kỳ lúc nào ngay trong mục Cài đặt riêng tư này.',
    deleteAccountBtn: 'Xóa tài khoản vĩnh viễn',
    deleteConfirmTitle: 'Xác nhận xóa tài khoản?',
    deleteConfirmMsg:
      'Tài khoản của bạn sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể khôi phục. Bạn chắc chắn muốn tiếp tục?',
    deletedTitle: 'Đã xóa tài khoản',
    deletedMsg: 'Tài khoản đã được xóa khỏi hệ thống.',
    supportSectionTitle: 'Trung tâm hỗ trợ',
    supportTicketBtn: 'Gửi yêu cầu bảo hành / Tư vấn',
    supportZaloBtn: 'Chat Zalo kỹ thuật 24/7',
    supportHotlineBtn: 'Gọi Hotline miễn phí (0971.024.173)',
    faqTitle: 'Câu hỏi thường gặp (FAQ)',
    faqItems: [
      {
        q: 'Chính sách bảo hành sản phẩm CIOs Camera như thế nào?',
        a: 'Tất cả camera và thiết bị mạng chính hãng được bảo hành 24 tháng, hỗ trợ 1 đổi 1 trong 30 ngày đầu nếu có lỗi phần cứng từ nhà sản xuất.',
      },
      {
        q: 'Thời gian lắp đặt tận nơi tại TP.HCM mất bao lâu?',
        a: 'Đội ngũ kỹ thuật viên CIOs Camera có mặt khảo sát & thi công hỏa tốc trong vòng 2 giờ tại nội thành TP.HCM.',
      },
      {
        q: 'Dữ liệu giỏ hàng và đơn hàng trên App có giống Website không?',
        a: 'Có. Khi bật đồng bộ Cloud và đăng nhập cùng tài khoản, giỏ hàng, yêu thích, đơn hàng và lịch sử hỗ trợ tự động đồng bộ 2 chiều giữa Web và App.',
      },
    ],
    updateSectionTitle: 'Cập nhật ứng dụng',
    currentVersionLabel: 'Phiên bản hiện tại',
    newUpdateFound: 'Có bản mới',
    upToDate: 'Đã là bản mới nhất',
    updateBtn: 'Cập nhật',
    checkUpdateBtn: 'Kiểm tra',
    newVersionInfoTitle: 'Thông tin bản mới',
    otaTypeLabel: 'Cập nhật nhanh (OTA - áp dụng tức thì trong app)',
    apkTypeLabel: 'Bản cài đặt APK mới',
    noNewUpdateSub: 'Bạn đang chạy phiên bản ổn định mới nhất của CIOs Camera.',
    channelLabel: 'Kênh cập nhật',
    openSettingsPermission: 'Cấp quyền cài đặt',
    downloadViaBrowser: 'Tải qua trình duyệt',
    apkAutoDownloadNote: 'Ứng dụng sẽ tự tải file cài đặt và mở hộp thoại xác nhận cập nhật của Android.',
    downloadingApkProgress: 'Đang tải bản cập nhật...',
  },
};

const EN_BASE: TranslationStrings = {
  tabs: {
    home: 'Home',
    projects: 'Projects',
    contact: 'Contact',
    cart: 'Cart',
    profile: 'Account',
    settings: 'Settings',
  },
  common: {
    settings: 'Settings',
    back: 'Back',
    close: 'Close',
    later: 'Later',
    updateNow: 'Update Now',
    updating: 'Updating...',
    checkAgain: 'Check Again',
    checking: 'Checking...',
    saveOk: 'Preference saved',
    change: 'Change',
    cancel: 'Cancel',
    deleteBtn: 'Delete',
    defaultBadge: 'Default',
    resetDefaultLang: 'Reset to Default (Vietnamese)',
    searchLanguagePlaceholder: 'Search language (e.g. English, Việt, 日本語...)',
    noLanguageFound: 'No matching language found.',
  },
  home: {
    searchPlaceholder: 'Search cameras, Wi-Fi, recorders...',
    topSelling: 'Best Sellers',
    categories: 'Device Categories',
    allProducts: 'All Products',
    heroTag: 'Advanced AI 4.0 Camera Technology',
    heroTitle: 'Complete Security Solutions',
    consultBtn: 'Free Consultation',
    projectsBtn: 'View Projects',
    catAll: 'All',
    priceAll: 'All Prices',
    priceUnder1m: 'Under 1M',
    price1to3m: '1M - 3M',
    priceOver3m: 'Over 3M',
    sortDefault: 'Default',
    sortBest: 'Best Selling',
    sortPriceAsc: 'Price ↑',
    sortPriceDesc: 'Price ↓',
    recentSearches: 'Recent Searches',
    clearHistory: 'Clear',
    voucherWarehouse: 'Voucher Deals',
    saveCode: 'Save',
    savedCode: 'Saved',
    soldPrefix: 'Sold',
  },
  profile: {
    title: 'Account',
    guestTitle: 'Welcome to CIOs Camera',
    settingsCardTitle: 'Settings & Updates',
    settingsCardSub: 'Notifications, language, privacy, support & version',
    updateAvailableBadge: 'Update ready',
  },
  cart: {
    headerTitle: 'Cart',
    emptyTitle: 'Your cart is empty',
    emptySub: 'Pick cameras or networking devices that fit your setup.',
    shopBtn: 'Explore Products',
    shippingTitle: 'Shipping Details',
    paymentMethod: 'Payment Method',
    codLabel: 'Cash on Delivery (COD)',
    qrLabel: 'QR Bank Transfer',
    qrScanTitle: 'Scan VietQR / MoMo / Napas 247 to pay',
    qrAmountLabel: 'Amount',
    qrMemoLabel: 'Transfer Memo',
    qrShareBtn: 'Share Transfer Details',
    qrTapZoom: 'Tap QR code to zoom',
    qrSuccessTitle: 'Order Placed!',
    qrSuccessDesc: 'Please scan the QR code below to complete payment for your order:',
    qrDoneBtn: 'Transfer Done • View Orders',
    subtotal: 'Subtotal',
    shippingFee: 'Shipping Fee',
    totalLabel: 'Total Payment',
    placeOrderBtn: 'PLACE ORDER',
    processingBtn: 'Processing...',
  },
  projects: {
    headerTitle: 'Deployed Projects',
    consultBtn: 'Consult',
    videoTitle: 'COMPANY INTRO VIDEO',
    muteBtn: 'Unmute',
    unmuteBtn: 'Mute',
  },
  contact: {
    headerTitle: 'Contact & 24/7 Support',
    storeInfoTitle: 'CIOs Camera Showroom',
    addressLabel: 'Showroom Address',
    hotlineLabel: 'Tech & Warranty Hotline',
    emailLabel: 'Support Email',
    callNow: 'Call Now',
    chatZalo: 'Zalo Chat',
    mapBtn: 'Map',
    formTitle: 'Send Inquiry / Quote Request',
    nameLabel: 'Full Name *',
    phoneLabel: 'Phone Number *',
    issueLabel: 'Message / Support Need *',
    submitBtn: 'SEND REQUEST NOW',
  },
  notifications: {
    headerTitle: 'Notifications',
    loginPrompt: 'Sign in to view notifications',
    loginNow: 'Sign In Now',
    emptyTitle: 'No new notifications',
    promoSection: 'Promotions & Golden Days',
    saleDayTitle: 'Golden Day Sale is Active!',
    voucherAvailableTitle: 'Active Voucher Available',
  },
  productDetail: {
    descTab: 'Description',
    warrantyTab: 'Warranty',
    reviewsTab: 'Reviews',
    addCartBtn: 'Add to Cart',
    buyNowBtn: 'Buy Now',
    outOfStock: 'Out of Stock',
    relatedTitle: 'Related Products',
    submitReviewBtn: 'Submit Review',
    sendingBtn: 'Sending...',
  },
  auth: {
    loginTop: 'Sign In',
    welcomeBack: 'WELCOME BACK!',
    loginSub: 'Sign in to your CIOs Camera account',
    usernameLabel: 'Username or Email',
    passwordLabel: 'Password',
    loginBtn: 'SIGN IN',
    forgotPass: 'Forgot password?',
    orGoogle: 'Sign in with Google',
    registerTop: 'Sign Up',
    registerBtn: 'CREATE ACCOUNT',
  },
  settings: {
    headerTitle: 'App Settings',
    notifSectionTitle: 'Notification Preferences',
    notifOrders: 'Order Status Alerts',
    notifOrdersSub: 'Notify when orders are confirmed or shipped',
    notifPromo: 'Promotions & Golden Day Deals',
    notifPromoSub: 'Receive discount campaigns and voucher alerts',
    notifSupport: 'Technician Replies',
    notifSupportSub: 'Alert when support team replies to your ticket',
    langSectionTitle: 'Display Language',
    langPickerTitle: 'Choose World Language',
    langSupportedCount: '14 world languages • Default: Tiếng Việt',
    langSeeAll: 'All (14)',
    langNote: 'Supports 14 popular world languages. Default language is Tiếng Việt.',
    privacySectionTitle: 'Privacy Settings',
    privacyHistory: 'Local Offline Cache & History',
    privacyHistorySub: 'Store product catalog locally for instant offline browsing',
    privacyCloudSync: 'Sync Cart & Favorites to Cloud',
    privacyCloudSyncSub: 'Keep your cart and wishlist synced between Web and App',
    clearCacheBtn: 'Clear Device Cache (Images & Catalog)',
    clearCacheDoneTitle: 'Cache Cleared',
    clearCacheDoneMsg: 'Temporary product catalog and image caches have been removed.',
    privacyPolicyBtn: 'Privacy Policy & Data Protection',
    privacyPolicyContent:
      '1. Data Collection: CIOs Camera only stores your username, email, phone number, and shipping address for order fulfillment, 24-month warranty, and support.\n\n2. Security & Privacy: Session data is encrypted over HTTPS to CIOs Camera servers. We never sell or share personal details with third parties.\n\n3. Your Control: You may disable Cloud Sync, clear device cache, or permanently delete your account anytime in Privacy Settings.',
    deleteAccountBtn: 'Delete Account Permanently',
    deleteConfirmTitle: 'Delete Account?',
    deleteConfirmMsg:
      'Your account and saved preferences will be permanently deleted and cannot be recovered.',
    deletedTitle: 'Deleted',
    deletedMsg: 'Your account has been removed.',
    supportSectionTitle: 'Support Center',
    supportTicketBtn: 'Submit Warranty / Support Ticket',
    supportZaloBtn: '24/7 Technician Zalo Chat',
    supportHotlineBtn: 'Call Free Hotline (0971.024.173)',
    faqTitle: 'Frequently Asked Questions (FAQ)',
    faqItems: [
      {
        q: 'What is the warranty policy at CIOs Camera?',
        a: 'All genuine cameras and network devices include a 24-month warranty with 1-to-1 replacement within the first 30 days for manufacturing defects.',
      },
      {
        q: 'How fast is on-site installation in Ho Chi Minh City?',
        a: 'Our technicians arrive within 2 hours for express on-site survey and installation across Ho Chi Minh City.',
      },
      {
        q: 'Does the mobile app sync orders and cart with the website?',
        a: 'Yes. With Cloud Sync enabled on the same account, your cart, wishlist, orders, and support tickets sync automatically across Web and Mobile.',
      },
    ],
    updateSectionTitle: 'Software Updates',
    currentVersionLabel: 'Current Version',
    newUpdateFound: 'Update Available',
    upToDate: 'Up to Date',
    updateBtn: 'Update',
    checkUpdateBtn: 'Check',
    newVersionInfoTitle: 'New Version Details',
    otaTypeLabel: 'Instant OTA Update (applies directly inside app)',
    apkTypeLabel: 'New APK Package',
    noNewUpdateSub: 'You are running the latest stable build of CIOs Camera.',
    channelLabel: 'Channel',
    openSettingsPermission: 'Allow Install Permission',
    downloadViaBrowser: 'Download in Browser',
    apkAutoDownloadNote: 'The app downloads the APK inside the app and opens Android installer.',
    downloadingApkProgress: 'Downloading update...',
  },
};

function mergeTranslation(part: PartialTranslation): TranslationStrings {
  return {
    tabs: part.tabs,
    common: part.common,
    home: { ...EN_BASE.home, ...part.home },
    profile: part.profile,
    cart: { ...EN_BASE.cart, ...(part.cart || {}) },
    projects: { ...EN_BASE.projects, ...(part.projects || {}) },
    contact: { ...EN_BASE.contact, ...(part.contact || {}) },
    notifications: { ...EN_BASE.notifications, ...(part.notifications || {}) },
    productDetail: { ...EN_BASE.productDetail, ...(part.productDetail || {}) },
    auth: { ...EN_BASE.auth, ...(part.auth || {}) },
    settings: { ...EN_BASE.settings, ...part.settings },
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  vi: VI_FULL,
  en: EN_BASE,
  zh: mergeTranslation({
    tabs: { home: '首页', projects: '项目', contact: '联系', cart: '购物车', profile: '账户', settings: '设置' },
    common: {
      settings: '设置', back: '返回', close: '关闭', later: '稍后', updateNow: '立即更新', updating: '正在更新...',
      checkAgain: '重新检查', checking: '正在检查...', saveOk: '设置已保存', change: '更改', cancel: '取消',
      deleteBtn: '永久删除', defaultBadge: '默认', resetDefaultLang: '恢复默认语言 (Tiếng Việt)',
      searchLanguagePlaceholder: '搜索语言 (如 中文、English、Việt...)', noLanguageFound: '未找到匹配的语言。',
    },
    home: {
      searchPlaceholder: '搜索摄像头、Wi-Fi、录像机...', topSelling: '热销榜单', categories: '设备分类', allProducts: '全部产品',
      heroTag: '先进 AI 4.0 智能安防技术', heroTitle: '全方位安防解决方案', consultBtn: '免费咨询', projectsBtn: '查看项目',
      catAll: '全部', priceAll: '全部价格', sortDefault: '默认', sortBest: '热销', sortPriceAsc: '价格 ↑', sortPriceDesc: '价格 ↓',
      recentSearches: '最近搜索', clearHistory: '清除', voucherWarehouse: '优惠券中心', saveCode: '领取', savedCode: '已领', soldPrefix: '已售',
    },
    profile: {
      title: '账户', guestTitle: '欢迎来到 CIOs Camera', settingsCardTitle: '设置与更新',
      settingsCardSub: '通知、语言、隐私、支持与版本', updateAvailableBadge: '有新版本',
    },
    cart: {
      headerTitle: '购物车', emptyTitle: '购物车为空', shopBtn: '去逛逛', shippingTitle: '收货信息',
      paymentMethod: '支付方式', codLabel: '货到付款 (COD)', qrLabel: '银行二维码支付',
      qrScanTitle: '扫描 VietQR / MoMo 二维码完成付款', qrAmountLabel: '金额', qrMemoLabel: '转账备注',
      qrShareBtn: '分享转账信息', qrSuccessTitle: '下单成功！', placeOrderBtn: '立即下单',
    },
    projects: { headerTitle: '已实施项目', consultBtn: '咨询', videoTitle: '公司介绍视频', muteBtn: '开启声音', unmuteBtn: '静音' },
    contact: { headerTitle: '联系与 24/7 支持', callNow: '立即拨打', chatZalo: 'Zalo 客服', mapBtn: '地图', submitBtn: '立即提交' },
    notifications: { headerTitle: '我的通知', loginPrompt: '登录后查看通知', loginNow: '立即登录', emptyTitle: '暂无新通知', promoSection: '优惠活动' },
    productDetail: { descTab: '详情', warrantyTab: '质保政策', reviewsTab: '评价', addCartBtn: '加入购物车', buyNowBtn: '立即购买', outOfStock: '缺货' },
    auth: { loginTop: '登录', welcomeBack: '欢迎回来！', loginBtn: '登录', forgotPass: '忘记密码？', orGoogle: 'Google 登录', registerTop: '注册', registerBtn: '立即注册' },
    settings: {
      headerTitle: '应用设置', notifSectionTitle: '通知设置', notifOrders: '订单状态通知', notifOrdersSub: '订单审核或发货时及时通知',
      notifPromo: '促销与特惠日', notifPromoSub: '接收折扣活动与优惠券通知', notifSupport: '技术支持回复',
      notifSupportSub: '客服或工程师回复工单时提醒', langSectionTitle: '显示语言', langPickerTitle: '选择全球语言',
      langSupportedCount: '支持14种世界语言 • 默认：Tiếng Việt', langSeeAll: '全部 (14)',
      langNote: '支持14种全球常用语言，系统默认语言为越南语 (Tiếng Việt)。', privacySectionTitle: '隐私设置',
      privacyHistory: '离线目录缓存与记录', privacyHistorySub: '在本地保存商品目录，断网也能快速浏览',
      privacyCloudSync: '云端同步购物车与收藏', privacyCloudSyncSub: '在网页端与手机端之间自动同步数据',
      clearCacheBtn: '清理设备缓存 (图片与商品数据)', clearCacheDoneTitle: '缓存已清理',
      clearCacheDoneMsg: '设备上的临时图片与商品目录缓存已清除。', privacyPolicyBtn: '隐私政策与数据保护',
      privacyPolicyContent: '1. 信息收集：仅保存用户名、邮箱、电话和收货地址用于订单、24个月质保与支持。\n\n2. 数据安全：通过 HTTPS 加密传输，不向第三方出售个人信息。',
      deleteAccountBtn: '永久注销账户', deleteConfirmTitle: '确认注销账户？',
      deleteConfirmMsg: '您的账户与偏好设置将被永久删除且无法恢复。确定继续吗？', deletedTitle: '账户已删除',
      deletedMsg: '您的账户已从系统移除。', supportSectionTitle: '支持中心', supportTicketBtn: '提交保修 / 咨询工单',
      supportZaloBtn: '24/7 Zalo 技术客服', supportHotlineBtn: '拨打免费热线 (0971.024.173)', faqTitle: '常见问题 (FAQ)',
      faqItems: [
        { q: 'CIOs Camera 的保修政策是什么？', a: '所有正品设备享受24个月质保，前30天内硬件故障支持以换代修。' },
        { q: '胡志明市上门安装需要多久？', a: '技术团队2小时内快速上门勘测并完成安装。' },
        { q: '手机端与网页端数据同步吗？', a: '开启云同步并登录同一账号即可双向自动同步。' },
      ],
      updateSectionTitle: '软件更新', currentVersionLabel: '当前版本', newUpdateFound: '发现新版本', upToDate: '已是最新版本',
      updateBtn: '更新', checkUpdateBtn: '检查更新', newVersionInfoTitle: '新版本详情',
      otaTypeLabel: '快速热更新 (OTA)', apkTypeLabel: '新版 APK 安装包', noNewUpdateSub: '当前运行最新稳定版。',
      channelLabel: '更新通道', openSettingsPermission: '允许安装权限', downloadViaBrowser: '浏览器下载',
      downloadingApkProgress: '正在下载更新...',
    },
  }),
  ja: mergeTranslation({
    tabs: { home: 'ホーム', projects: '実績', contact: '連絡', cart: 'カート', profile: 'アカウント', settings: '設定' },
    common: {
      settings: '設定', back: '戻る', close: '閉じる', later: 'あとで', updateNow: '今すぐ更新', updating: '更新中...',
      checkAgain: '再確認', checking: '確認中...', saveOk: '設定を保存しました', change: '変更', cancel: 'キャンセル',
      deleteBtn: '完全に削除', defaultBadge: '標準', resetDefaultLang: '既定の言語に戻す (Tiếng Việt)',
      searchLanguagePlaceholder: '言語を検索 (例: 日本語, English, Việt...)', noLanguageFound: '該当する言語が見つかりません。',
    },
    home: {
      searchPlaceholder: 'カメラ、Wi-Fi、録画機を検索...', topSelling: '人気ランキング', categories: '機器カテゴリ', allProducts: 'すべての製品',
      heroTag: '先進のAI 4.0 防犯カメラ技術', heroTitle: '総合セキュリティソリューション', consultBtn: '無料相談', projectsBtn: '導入実績',
      catAll: 'すべて', priceAll: '全価格', sortDefault: '標準', sortBest: '人気順', sortPriceAsc: '価格 ↑', sortPriceDesc: '価格 ↓',
      recentSearches: '最近の検索', clearHistory: '削除', voucherWarehouse: 'クーポン', saveCode: '保存', savedCode: '保存済', soldPrefix: '販売数',
    },
    profile: {
      title: 'アカウント', guestTitle: 'CIOs Cameraへようこそ', settingsCardTitle: '設定とアップデート',
      settingsCardSub: '通知、言語、プライバシー、サポート、バージョン', updateAvailableBadge: '更新あり',
    },
    cart: {
      headerTitle: 'カート', emptyTitle: 'カートは空です', shopBtn: '製品を探す', shippingTitle: 'お届け先情報',
      paymentMethod: 'お支払い方法', codLabel: '代金引換 (COD)', qrLabel: '銀行QR決済',
      qrScanTitle: 'VietQR / MoMo のQRコードを読み取ってお支払い', qrAmountLabel: 'お支払い金額',
      qrSuccessTitle: 'ご注文が完了しました！', placeOrderBtn: '注文を確定する',
    },
    projects: { headerTitle: '導入実績', consultBtn: '相談する', videoTitle: '会社紹介動画', muteBtn: '音声ON', unmuteBtn: '消音' },
    contact: { headerTitle: 'お問い合わせ・24時間対応', callNow: '電話する', chatZalo: 'Zaloチャット', mapBtn: '地図', submitBtn: '送信する' },
    notifications: { headerTitle: 'お知らせ', loginPrompt: 'ログインしてお知らせを確認', loginNow: '今すぐログイン', emptyTitle: '新着のお知らせはありません' },
    productDetail: { descTab: '説明', warrantyTab: '保証', reviewsTab: 'レビュー', addCartBtn: 'カートに追加', buyNowBtn: '今すぐ購入', outOfStock: '在庫切れ' },
    auth: { loginTop: 'ログイン', welcomeBack: 'おかえりなさい！', loginBtn: 'ログイン', forgotPass: 'パスワードをお忘れですか？', orGoogle: 'Googleでログイン', registerTop: '新規登録', registerBtn: 'アカウント作成' },
    settings: {
      headerTitle: 'アプリ設定', notifSectionTitle: '通知設定', notifOrders: '注文ステータス通知', notifOrdersSub: '注文確定や発送時に通知します',
      notifPromo: 'セール・特典情報', notifPromoSub: '割引キャンペーンやクーポン情報をお届け', notifSupport: '技術サポートからの返信',
      notifSupportSub: '担当者の返信時にすぐ通知', langSectionTitle: '表示言語', langPickerTitle: '世界の言語を選択',
      langSupportedCount: '世界の14言語対応 • 既定: Tiếng Việt', langSeeAll: 'すべて (14)',
      langNote: '世界14言語に対応しています。初期設定はベトナム語 (Tiếng Việt) です。', privacySectionTitle: 'プライバシー設定',
      privacyHistory: 'オフライン用キャッシュ保存', privacyHistorySub: 'オフラインでもカタログを高速表示します',
      privacyCloudSync: 'カートとお気に入りをクラウド同期', privacyCloudSyncSub: 'Webとアプリ間で自動同期します',
      clearCacheBtn: 'キャッシュを削除', clearCacheDoneTitle: '削除完了', clearCacheDoneMsg: 'キャッシュを削除しました。',
      privacyPolicyBtn: 'プライバシーポリシー', privacyPolicyContent: 'CIOs Cameraは注文・24か月保証・技術サポートのみに最小限の情報を安全に利用します。',
      deleteAccountBtn: 'アカウントを完全に削除', deleteConfirmTitle: 'アカウントを削除しますか？',
      deleteConfirmMsg: 'アカウントは完全に削除され、復元できません。続行しますか？', deletedTitle: '削除完了', deletedMsg: '削除されました。',
      supportSectionTitle: 'サポートセンター', supportTicketBtn: '保証・お問い合わせ', supportZaloBtn: '24時間Zaloチャット',
      supportHotlineBtn: '無料ホットライン (0971.024.173)', faqTitle: 'よくある質問 (FAQ)',
      faqItems: [
        { q: '保証ポリシーは？', a: '全正規品24か月保証、初期不良30日交換対応。' },
        { q: 'ホーチミン市内の設置時間は？', a: '最短2時間以内に現地訪問・設置を行います。' },
      ],
      updateSectionTitle: 'アプリ更新', currentVersionLabel: '現在のバージョン', newUpdateFound: '新バージョンあり', upToDate: '最新です',
      updateBtn: '更新', checkUpdateBtn: '確認', newVersionInfoTitle: '新バージョン詳細', otaTypeLabel: '即時OTA更新',
      apkTypeLabel: '新しいAPKパッケージ', noNewUpdateSub: '最新安定版をご利用中です。', channelLabel: '更新チャンネル',
      openSettingsPermission: 'インストール権限を許可', downloadViaBrowser: 'ブラウザでダウンロード', downloadingApkProgress: '更新をダウンロード中...',
    },
  }),
  ko: mergeTranslation({
    tabs: { home: '홈', projects: '프로젝트', contact: '문의', cart: '장바구니', profile: '계정', settings: '설정' },
    common: {
      settings: '설정', back: '뒤로', close: '닫기', later: '나중에', updateNow: '지금 업데이트', updating: '업데이트 중...',
      checkAgain: '다시 확인', checking: '확인 중...', saveOk: '저장되었습니다', change: '변경', cancel: '취소',
      deleteBtn: '영구 삭제', defaultBadge: '기본값', resetDefaultLang: '기본 언어로 재설정 (Tiếng Việt)',
      searchLanguagePlaceholder: '언어 검색 (예: 한국어, English, Việt...)', noLanguageFound: '일치하는 언어를 찾을 수 없습니다.',
    },
    home: {
      searchPlaceholder: '카메라, 와이파이, 녹화기 검색...', topSelling: '인기 베스트셀러', categories: '장비 카테고리', allProducts: '전체 상품',
      heroTag: '첨단 AI 4.0 스마트 카메라 기술', heroTitle: '토탈 보안 솔루션', consultBtn: '무료 상담', projectsBtn: '시공 사례',
      catAll: '전체', priceAll: '전체 가격', sortDefault: '기본', sortBest: '인기순', sortPriceAsc: '가격 ↑', sortPriceDesc: '가격 ↓',
      recentSearches: '최근 검색어', clearHistory: '삭제', voucherWarehouse: '할인 쿠폰', saveCode: '저장', savedCode: '저장됨', soldPrefix: '판매',
    },
    profile: {
      title: '계정', guestTitle: 'CIOs Camera에 오신 것을 환영합니다', settingsCardTitle: '설정 및 업데이트',
      settingsCardSub: '알림, 언어, 개인정보, 고객지원 및 버전', updateAvailableBadge: '새 버전',
    },
    cart: {
      headerTitle: '장바구니', emptyTitle: '장바구니가 비어 있습니다', shopBtn: '상품 보기', shippingTitle: '배송 정보',
      paymentMethod: '결제 수단', codLabel: '착불 결제 (COD)', qrLabel: 'QR 계좌이체',
      qrScanTitle: 'VietQR / MoMo QR 코드를 스캔하여 결제하세요', qrSuccessTitle: '주문이 접수되었습니다!', placeOrderBtn: '주문하기',
    },
    projects: { headerTitle: '시공 프로젝트', consultBtn: '상담', videoTitle: '회사 소개 영상', muteBtn: '소리 켜기', unmuteBtn: '음소거' },
    contact: { headerTitle: '문의 및 24시간 지원', callNow: '전화하기', chatZalo: 'Zalo 채팅', mapBtn: '지도', submitBtn: '요청 보내기' },
    notifications: { headerTitle: '알림', loginPrompt: '알림을 보려면 로그인하세요', loginNow: '로그인', emptyTitle: '새 알림이 없습니다' },
    productDetail: { descTab: '설명', warrantyTab: '보증 정책', reviewsTab: '리뷰', addCartBtn: '장바구니 담기', buyNowBtn: '바로 구매', outOfStock: '품절' },
    auth: { loginTop: '로그인', welcomeBack: '다시 오신 것을 환영합니다!', loginBtn: '로그인', forgotPass: '비밀번호 찾기', orGoogle: 'Google 로그인', registerTop: '회원가입', registerBtn: '가입하기' },
    settings: {
      headerTitle: '앱 설정', notifSectionTitle: '알림 설정', notifOrders: '주문 상태 알림', notifOrdersSub: '주문 승인/배송 시 알림',
      notifPromo: '프로모션 및 골든데이', notifPromoSub: '할인 및 쿠폰 알림 받기', notifSupport: '기술 지원 답변',
      notifSupportSub: '답변 등록 시 즉시 알림', langSectionTitle: '표시 언어', langPickerTitle: '세계 언어 선택',
      langSupportedCount: '전 세계 14개 언어 지원 • 기본값: Tiếng Việt', langSeeAll: '전체 (14)',
      langNote: '14개 주요 언어를 지원합니다. 기본 언어는 베트남어 (Tiếng Việt)입니다.', privacySectionTitle: '개인정보 설정',
      privacyHistory: '오프라인 캐시 저장', privacyHistorySub: '오프라인에서도 빠르게 상품 보기', privacyCloudSync: '클라우드 동기화',
      privacyCloudSyncSub: '웹과 모바일 간 자동 동기화', clearCacheBtn: '캐시 삭제', clearCacheDoneTitle: '삭제 완료',
      clearCacheDoneMsg: '임시 캐시가 삭제되었습니다.', privacyPolicyBtn: '개인정보 처리방침',
      privacyPolicyContent: 'CIOs Camera는 주문 처리, 24개월 보증 및 기술 지원 목적 외에는 개인정보를 외부에 판매/공유하지 않습니다.',
      deleteAccountBtn: '계정 영구 삭제', deleteConfirmTitle: '계정을 삭제하시겠습니까?', deleteConfirmMsg: '복구할 수 없습니다.',
      deletedTitle: '삭제 완료', deletedMsg: '계정이 삭제되었습니다.', supportSectionTitle: '고객지원 센터',
      supportTicketBtn: '보증 / 상담 요청', supportZaloBtn: '24시간 Zalo 채팅', supportHotlineBtn: '무료 핫라인 (0971.024.173)',
      faqTitle: '자주 묻는 질문 (FAQ)',
      faqItems: [
        { q: '보증 기간은 어떻게 되나요?', a: '정품 24개월 보증 및 30일 이내 초기 불량 1:1 교환 지원.' },
        { q: '호치민시 설치 소요 시간은?', a: '2시간 이내 현장 방문 및 설치가 가능합니다.' },
      ],
      updateSectionTitle: '소프트웨어 업데이트', currentVersionLabel: '현재 버전', newUpdateFound: '새 업데이트 있음', upToDate: '최신 버전',
      updateBtn: '업데이트', checkUpdateBtn: '확인', newVersionInfoTitle: '새 버전 정보', otaTypeLabel: '빠른 OTA 업데이트',
      apkTypeLabel: '새 APK 패키지', noNewUpdateSub: '최신 안정 버전을 사용 중입니다.', channelLabel: '업데이트 채널',
      openSettingsPermission: '설치 권한 허용', downloadViaBrowser: '브라우저 다운로드', downloadingApkProgress: '업데이트 다운로드 중...',
    },
  }),
  fr: mergeTranslation({
    tabs: { home: 'Accueil', projects: 'Projets', contact: 'Contact', cart: 'Panier', profile: 'Compte', settings: 'Réglages' },
    common: {
      settings: 'Réglages', back: 'Retour', close: 'Fermer', later: 'Plus tard', updateNow: 'Mettre à jour', updating: 'Mise à jour...',
      checkAgain: 'Revérifier', checking: 'Vérification...', saveOk: 'Enregistré', change: 'Changer', cancel: 'Annuler',
      deleteBtn: 'Supprimer', defaultBadge: 'Par défaut', resetDefaultLang: 'Réinitialiser (Tiếng Việt)',
      searchLanguagePlaceholder: 'Rechercher une langue (Français, English...)', noLanguageFound: 'Aucune langue trouvée.',
    },
    home: {
      searchPlaceholder: 'Rechercher caméras, Wi-Fi...', topSelling: 'Meilleures ventes', categories: 'Catégories', allProducts: 'Tous les produits',
      heroTag: 'Technologie Caméra IA 4.0', heroTitle: 'Solutions de Sécurité Complètes', consultBtn: 'Conseil gratuit', projectsBtn: 'Voir projets',
      catAll: 'Tout', priceAll: 'Tous prix', sortDefault: 'Défaut', sortBest: 'Populaire', sortPriceAsc: 'Prix ↑', sortPriceDesc: 'Prix ↓',
      recentSearches: 'Recherches récentes', clearHistory: 'Effacer',
    },
    profile: { title: 'Compte', guestTitle: 'Bienvenue chez CIOs Camera', settingsCardTitle: 'Réglages & Mises à jour', settingsCardSub: 'Notifications, langue, confidentialité & version', updateAvailableBadge: 'Mise à jour' },
    settings: {
      headerTitle: "Réglages de l'app", notifSectionTitle: 'Notifications', notifOrders: 'Suivi commandes', notifOrdersSub: 'Alerte confirmation et livraison',
      notifPromo: 'Promotions', notifPromoSub: 'Réductions et codes promo', notifSupport: 'Réponses support', notifSupportSub: 'Notification réponse technicien',
      langSectionTitle: 'Langue affichée', langPickerTitle: 'Choisir une langue', langSupportedCount: '14 langues mondiales • Défaut : Tiếng Việt',
      langSeeAll: 'Toutes (14)', langNote: '14 langues mondiales disponibles. Langue par défaut : Tiếng Việt.',
      privacySectionTitle: 'Confidentialité', privacyHistory: 'Cache hors ligne', privacyHistorySub: 'Catalogue accessible sans réseau',
      privacyCloudSync: 'Synchronisation Cloud', privacyCloudSyncSub: 'Panier et favoris synchronisés Web/Mobile', clearCacheBtn: 'Vider le cache',
      clearCacheDoneTitle: 'Cache vidé', clearCacheDoneMsg: 'Cache temporaire supprimé.', privacyPolicyBtn: 'Confidentialité',
      privacyPolicyContent: 'CIOs Camera chiffre les sessions via HTTPS et utilise vos coordonnées uniquement pour vos commandes et garantie 24 mois.',
      deleteAccountBtn: 'Supprimer le compte', deleteConfirmTitle: 'Supprimer le compte ?', deleteConfirmMsg: 'Action irréversible.',
      deletedTitle: 'Supprimé', deletedMsg: 'Compte supprimé.', supportSectionTitle: "Centre d'aide", supportTicketBtn: 'Demande garantie / support',
      supportZaloBtn: 'Chat Zalo 24/7', supportHotlineBtn: 'Hotline (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'Quelle garantie ?', a: '24 mois garantie officielle et échange 30 jours.' }],
      updateSectionTitle: 'Mises à jour', currentVersionLabel: 'Version actuelle', newUpdateFound: 'Mise à jour', upToDate: 'À jour',
      updateBtn: 'Mettre à jour', checkUpdateBtn: 'Vérifier', newVersionInfoTitle: 'Détails', otaTypeLabel: 'Mise à jour OTA',
      apkTypeLabel: 'Package APK', noNewUpdateSub: 'Dernière version installée.', channelLabel: 'Canal',
      openSettingsPermission: 'Autoriser installation', downloadViaBrowser: 'Télécharger navigateur',
    },
  }),
  de: mergeTranslation({
    tabs: { home: 'Start', projects: 'Projekte', contact: 'Kontakt', cart: 'Warenkorb', profile: 'Konto', settings: 'Optionen' },
    common: {
      settings: 'Einstellungen', back: 'Zurück', close: 'Schließen', later: 'Später', updateNow: 'Aktualisieren', updating: 'Lädt...',
      checkAgain: 'Prüfen', checking: 'Prüft...', saveOk: 'Gespeichert', change: 'Ändern', cancel: 'Abbrechen',
      deleteBtn: 'Löschen', defaultBadge: 'Standard', resetDefaultLang: 'Standard (Tiếng Việt)',
      searchLanguagePlaceholder: 'Sprache suchen...', noLanguageFound: 'Keine Sprache gefunden.',
    },
    home: {
      searchPlaceholder: 'Kameras, WLAN suchen...', topSelling: 'Bestseller', categories: 'Kategorien', allProducts: 'Alle Produkte',
      heroTag: 'KI 4.0 Kameratechnik', heroTitle: 'Umfassende Sicherheitslösungen', consultBtn: 'Beratung', projectsBtn: 'Projekte',
      catAll: 'Alle', priceAll: 'Alle Preise', sortDefault: 'Standard', sortBest: 'Beliebt', sortPriceAsc: 'Preis ↑', sortPriceDesc: 'Preis ↓',
      recentSearches: 'Letzte Suchen', clearHistory: 'Löschen',
    },
    profile: { title: 'Konto', guestTitle: 'Willkommen bei CIOs Camera', settingsCardTitle: 'Einstellungen & Updates', settingsCardSub: 'Benachrichtigungen, Sprache, Datenschutz & Version', updateAvailableBadge: 'Update' },
    settings: {
      headerTitle: 'Einstellungen', notifSectionTitle: 'Benachrichtigungen', notifOrders: 'Bestellstatus', notifOrdersSub: 'Updates zu Bestellungen',
      notifPromo: 'Aktionen', notifPromoSub: 'Rabatte und Gutscheine', notifSupport: 'Techniker-Antworten', notifSupportSub: 'Antworten vom Support',
      langSectionTitle: 'Sprache', langPickerTitle: 'Weltsprache wählen', langSupportedCount: '14 Weltsprachen • Standard: Tiếng Việt',
      langSeeAll: 'Alle (14)', langNote: '14 Weltsprachen. Standardsprache: Tiếng Việt.', privacySectionTitle: 'Datenschutz',
      privacyHistory: 'Offline-Cache', privacyHistorySub: 'Katalog lokal speichern', privacyCloudSync: 'Cloud-Sync',
      privacyCloudSyncSub: 'Synchronisierung zwischen Web & App', clearCacheBtn: 'Cache leeren', clearCacheDoneTitle: 'Geleert',
      clearCacheDoneMsg: 'Temporärer Cache gelöscht.', privacyPolicyBtn: 'Datenschutz',
      privacyPolicyContent: 'CIOs Camera überträgt Daten per HTTPS verschlüsselt ausschließlich für Bestellungen und 24-Monats-Garantie.',
      deleteAccountBtn: 'Konto löschen', deleteConfirmTitle: 'Konto löschen?', deleteConfirmMsg: 'Dauerhaft löschen?',
      deletedTitle: 'Gelöscht', deletedMsg: 'Konto entfernt.', supportSectionTitle: 'Support', supportTicketBtn: 'Support anfragen',
      supportZaloBtn: 'Zalo Chat 24/7', supportHotlineBtn: 'Hotline (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'Garantie?', a: '24 Monate Herstellergarantie inklusive 30 Tage Austausch.' }],
      updateSectionTitle: 'Updates', currentVersionLabel: 'Version', newUpdateFound: 'Update verfügbar', upToDate: 'Aktuell',
      updateBtn: 'Updaten', checkUpdateBtn: 'Prüfen', newVersionInfoTitle: 'Update-Infos', otaTypeLabel: 'OTA-Update',
      apkTypeLabel: 'APK-Paket', noNewUpdateSub: 'Aktuellste stabile Version installiert.', channelLabel: 'Kanal',
      openSettingsPermission: 'Installation erlauben', downloadViaBrowser: 'Browser-Download',
    },
  }),
  es: mergeTranslation({
    tabs: { home: 'Inicio', projects: 'Proyectos', contact: 'Contacto', cart: 'Carrito', profile: 'Cuenta', settings: 'Ajustes' },
    common: {
      settings: 'Ajustes', back: 'Atrás', close: 'Cerrar', later: 'Luego', updateNow: 'Actualizar', updating: 'Actualizando...',
      checkAgain: 'Comprobar', checking: 'Comprobando...', saveOk: 'Guardado', change: 'Cambiar', cancel: 'Cancelar',
      deleteBtn: 'Eliminar', defaultBadge: 'Predeterminado', resetDefaultLang: 'Restablecer (Tiếng Việt)',
      searchLanguagePlaceholder: 'Buscar idioma...', noLanguageFound: 'Sin resultados.',
    },
    home: {
      searchPlaceholder: 'Buscar cámaras, Wi-Fi...', topSelling: 'Más vendidos', categories: 'Categorías', allProducts: 'Todos los productos',
      heroTag: 'Tecnología IA 4.0', heroTitle: 'Seguridad Integral', consultBtn: 'Asesoría gratis', projectsBtn: 'Ver proyectos',
      catAll: 'Todo', priceAll: 'Todos', sortDefault: 'Defecto', sortBest: 'Top ventas', sortPriceAsc: 'Precio ↑', sortPriceDesc: 'Precio ↓',
      recentSearches: 'Recientes', clearHistory: 'Limpiar',
    },
    profile: { title: 'Cuenta', guestTitle: 'Bienvenido a CIOs Camera', settingsCardTitle: 'Ajustes y Actualizaciones', settingsCardSub: 'Notificaciones, idioma, privacidad y versión', updateAvailableBadge: 'Nuevo' },
    settings: {
      headerTitle: 'Ajustes', notifSectionTitle: 'Notificaciones', notifOrders: 'Pedidos', notifOrdersSub: 'Estado de pedidos',
      notifPromo: 'Promociones', notifPromoSub: 'Ofertas y cupones', notifSupport: 'Soporte técnico', notifSupportSub: 'Respuestas de soporte',
      langSectionTitle: 'Idioma', langPickerTitle: 'Elegir idioma', langSupportedCount: '14 idiomas • Predeterminado: Tiếng Việt',
      langSeeAll: 'Todos (14)', langNote: '14 idiomas mundiales. Predeterminado: Tiếng Việt.', privacySectionTitle: 'Privacidad',
      privacyHistory: 'Caché sin conexión', privacyHistorySub: 'Navegación rápida sin red', privacyCloudSync: 'Sincronizar Nube',
      privacyCloudSyncSub: 'Sincronización Web y App', clearCacheBtn: 'Limpiar caché', clearCacheDoneTitle: 'Listo',
      clearCacheDoneMsg: 'Caché eliminada.', privacyPolicyBtn: 'Privacidad',
      privacyPolicyContent: 'CIOs Camera protege tus datos mediante HTTPS solo para pedidos, garantía de 24 meses y soporte.',
      deleteAccountBtn: 'Eliminar cuenta', deleteConfirmTitle: '¿Eliminar cuenta?', deleteConfirmMsg: 'Acción irreversible.',
      deletedTitle: 'Eliminada', deletedMsg: 'Cuenta eliminada.', supportSectionTitle: 'Soporte', supportTicketBtn: 'Enviar ticket',
      supportZaloBtn: 'Chat Zalo 24/7', supportHotlineBtn: 'Hotline (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: '¿Garantía?', a: '24 meses y cambio 1 a 1 durante 30 días.' }],
      updateSectionTitle: 'Actualizaciones', currentVersionLabel: 'Versión', newUpdateFound: 'Disponible', upToDate: 'Al día',
      updateBtn: 'Actualizar', checkUpdateBtn: 'Buscar', newVersionInfoTitle: 'Detalles', otaTypeLabel: 'Actualización OTA',
      apkTypeLabel: 'Paquete APK', noNewUpdateSub: 'Tienes la versión más reciente.', channelLabel: 'Canal',
      openSettingsPermission: 'Permitir instalación', downloadViaBrowser: 'Navegador',
    },
  }),
  pt: mergeTranslation({
    tabs: { home: 'Início', projects: 'Projetos', contact: 'Contato', cart: 'Carrinho', profile: 'Conta', settings: 'Ajustes' },
    common: {
      settings: 'Ajustes', back: 'Voltar', close: 'Fechar', later: 'Depois', updateNow: 'Atualizar', updating: 'Atualizando...',
      checkAgain: 'Verificar', checking: 'Verificando...', saveOk: 'Salvo', change: 'Alterar', cancel: 'Cancelar',
      deleteBtn: 'Excluir', defaultBadge: 'Padrão', resetDefaultLang: 'Restaurar padrão (Tiếng Việt)',
      searchLanguagePlaceholder: 'Buscar idioma...', noLanguageFound: 'Nenhum idioma encontrado.',
    },
    home: {
      searchPlaceholder: 'Buscar câmeras, Wi-Fi...', topSelling: 'Mais vendidos', categories: 'Categorias', allProducts: 'Todos os produtos',
      heroTag: 'Câmera IA 4.0', heroTitle: 'Segurança Completa', consultBtn: 'Consultoria', projectsBtn: 'Ver projetos',
      catAll: 'Tudo', priceAll: 'Todos', sortDefault: 'Padrão', sortBest: 'Mais vendidos', sortPriceAsc: 'Preço ↑', sortPriceDesc: 'Preço ↓',
      recentSearches: 'Recentes', clearHistory: 'Limpar',
    },
    profile: { title: 'Conta', guestTitle: 'Bem-vindo à CIOs Camera', settingsCardTitle: 'Ajustes e Atualizações', settingsCardSub: 'Notificações, idioma, privacidade e versão', updateAvailableBadge: 'Novo' },
    settings: {
      headerTitle: 'Ajustes', notifSectionTitle: 'Notificações', notifOrders: 'Pedidos', notifOrdersSub: 'Status de entrega',
      notifPromo: 'Promoções', notifPromoSub: 'Ofertas e cupons', notifSupport: 'Suporte técnico', notifSupportSub: 'Respostas de suporte',
      langSectionTitle: 'Idioma', langPickerTitle: 'Escolher idioma', langSupportedCount: '14 idiomas • Padrão: Tiếng Việt',
      langSeeAll: 'Todos (14)', langNote: '14 idiomas mundiais. Padrão: Tiếng Việt.', privacySectionTitle: 'Privacidade',
      privacyHistory: 'Cache offline', privacyHistorySub: 'Navegar sem internet', privacyCloudSync: 'Sincronizar Nuvem',
      privacyCloudSyncSub: 'Sincronizar Web e App', clearCacheBtn: 'Limpar cache', clearCacheDoneTitle: 'Limpo',
      clearCacheDoneMsg: 'Cache removido.', privacyPolicyBtn: 'Privacidade',
      privacyPolicyContent: 'CIOs Camera usa HTTPS para proteger seus dados apenas para pedidos e garantia de 24 meses.',
      deleteAccountBtn: 'Excluir conta', deleteConfirmTitle: 'Excluir conta?', deleteConfirmMsg: 'Ação permanente.',
      deletedTitle: 'Excluída', deletedMsg: 'Conta removida.', supportSectionTitle: 'Suporte', supportTicketBtn: 'Abrir chamado',
      supportZaloBtn: 'Chat Zalo 24/7', supportHotlineBtn: 'Hotline (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'Qual a garantia?', a: '24 meses com troca em 30 dias.' }],
      updateSectionTitle: 'Atualizações', currentVersionLabel: 'Versão', newUpdateFound: 'Disponível', upToDate: 'Atualizado',
      updateBtn: 'Atualizar', checkUpdateBtn: 'Verificar', newVersionInfoTitle: 'Detalhes', otaTypeLabel: 'Atualização OTA',
      apkTypeLabel: 'Pacote APK', noNewUpdateSub: 'Você usa a versão mais recente.', channelLabel: 'Canal',
      openSettingsPermission: 'Permitir instalação', downloadViaBrowser: 'Baixar navegador',
    },
  }),
  ru: mergeTranslation({
    tabs: { home: 'Главная', projects: 'Проекты', contact: 'Связь', cart: 'Корзина', profile: 'Профиль', settings: 'Опции' },
    common: {
      settings: 'Настройки', back: 'Назад', close: 'Закрыть', later: 'Позже', updateNow: 'Обновить', updating: 'Обновление...',
      checkAgain: 'Проверить', checking: 'Проверка...', saveOk: 'Сохранено', change: 'Изменить', cancel: 'Отмена',
      deleteBtn: 'Удалить', defaultBadge: 'По умолч.', resetDefaultLang: 'По умолчанию (Tiếng Việt)',
      searchLanguagePlaceholder: 'Поиск языка...', noLanguageFound: 'Ничего не найдено.',
    },
    home: {
      searchPlaceholder: 'Поиск камер, Wi-Fi...', topSelling: 'Хиты продаж', categories: 'Категории', allProducts: 'Все товары',
      heroTag: 'ИИ-камеры 4.0', heroTitle: 'Решения безопасности', consultBtn: 'Консультация', projectsBtn: 'Проекты',
      catAll: 'Все', priceAll: 'Любая цена', sortDefault: 'Обычно', sortBest: 'Популярные', sortPriceAsc: 'Цена ↑', sortPriceDesc: 'Цена ↓',
      recentSearches: 'Недавние', clearHistory: 'Очистить',
    },
    profile: { title: 'Профиль', guestTitle: 'Добро пожаловать в CIOs Camera', settingsCardTitle: 'Настройки и обновления', settingsCardSub: 'Уведомления, язык, приватность и версия', updateAvailableBadge: 'Обновление' },
    settings: {
      headerTitle: 'Настройки', notifSectionTitle: 'Уведомления', notifOrders: 'Статус заказов', notifOrdersSub: 'Оповещения о доставке',
      notifPromo: 'Акции и купоны', notifPromoSub: 'Новые скидки и предложения', notifSupport: 'Поддержка', notifSupportSub: 'Ответы специалистов',
      langSectionTitle: 'Язык', langPickerTitle: 'Выбор языка', langSupportedCount: '14 языков • По умолчанию: Tiếng Việt',
      langSeeAll: 'Все (14)', langNote: '14 языков мира. По умолчанию: Tiếng Việt.', privacySectionTitle: 'Приватность',
      privacyHistory: 'Офлайн-кэш', privacyHistorySub: 'Сохранение каталога', privacyCloudSync: 'Облачная синхронизация',
      privacyCloudSyncSub: 'Синхронизация с сайтом', clearCacheBtn: 'Очистить кэш', clearCacheDoneTitle: 'Очищено',
      clearCacheDoneMsg: 'Кэш удален.', privacyPolicyBtn: 'Конфиденциальность',
      privacyPolicyContent: 'CIOs Camera использует HTTPS для защиты ваших данных при оформлении заказов и 24-месячной гарантии.',
      deleteAccountBtn: 'Удалить аккаунт', deleteConfirmTitle: 'Удалить аккаунт?', deleteConfirmMsg: 'Необратимо.',
      deletedTitle: 'Удалено', deletedMsg: 'Аккаунт удален.', supportSectionTitle: 'Поддержка', supportTicketBtn: 'Отправить заявку',
      supportZaloBtn: 'Чат Zalo 24/7', supportHotlineBtn: 'Линия (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'Какая гарантия?', a: '24 месяца гарантии и замена в течение 30 дней.' }],
      updateSectionTitle: 'Обновления', currentVersionLabel: 'Версия', newUpdateFound: 'Новое обновление', upToDate: 'Актуально',
      updateBtn: 'Обновить', checkUpdateBtn: 'Проверить', newVersionInfoTitle: 'Подробности', otaTypeLabel: 'OTA-обновление',
      apkTypeLabel: 'APK-пакет', noNewUpdateSub: 'Установлена последняя версия.', channelLabel: 'Канал',
      openSettingsPermission: 'Разрешить установку', downloadViaBrowser: 'Браузер',
    },
  }),
  th: mergeTranslation({
    tabs: { home: 'หน้าแรก', projects: 'ผลงาน', contact: 'ติดต่อ', cart: 'ตะกร้า', profile: 'บัญชี', settings: 'ตั้งค่า' },
    common: {
      settings: 'ตั้งค่า', back: 'กลับ', close: 'ปิด', later: 'ภายหลัง', updateNow: 'อัปเดตทันที', updating: 'กำลังอัปเดต...',
      checkAgain: 'ตรวจสอบอีก', checking: 'กำลังตรวจ...', saveOk: 'บันทึกแล้ว', change: 'เปลี่ยน', cancel: 'ยกเลิก',
      deleteBtn: 'ลบถาวร', defaultBadge: 'ค่าเริ่มต้น', resetDefaultLang: 'กลับเป็นค่าเริ่มต้น (Tiếng Việt)',
      searchLanguagePlaceholder: 'ค้นหาภาษา...', noLanguageFound: 'ไม่พบภาษา',
    },
    home: {
      searchPlaceholder: 'ค้นหากล้อง, Wi-Fi...', topSelling: 'สินค้าขายดี', categories: 'หมวดหมู่', allProducts: 'สินค้าทั้งหมด',
      heroTag: 'กล้อง AI 4.0 ล้ำสมัย', heroTitle: 'โซลูชันความปลอดภัย', consultBtn: 'ปรึกษาฟรี', projectsBtn: 'ดูผลงาน',
      catAll: 'ทั้งหมด', priceAll: 'ทุกช่วงราคา', sortDefault: 'ค่าเริ่มต้น', sortBest: 'ขายดี', sortPriceAsc: 'ราคา ↑', sortPriceDesc: 'ราคา ↓',
      recentSearches: 'ค้นหาล่าสุด', clearHistory: 'ล้าง',
    },
    profile: { title: 'บัญชี', guestTitle: 'ยินดีต้อนรับสู่ CIOs Camera', settingsCardTitle: 'ตั้งค่าและอัปเดต', settingsCardSub: 'การแจ้งเตือน, ภาษา, ความเป็นส่วนตัว & เวอร์ชัน', updateAvailableBadge: 'มีอัปเดต' },
    settings: {
      headerTitle: 'ตั้งค่าแอป', notifSectionTitle: 'การแจ้งเตือน', notifOrders: 'สถานะคำสั่งซื้อ', notifOrdersSub: 'แจ้งเตือนเมื่อจัดส่ง',
      notifPromo: 'โปรโมชัน', notifPromoSub: 'ส่วนลดและคูปองใหม่', notifSupport: 'ตอบกลับช่าง', notifSupportSub: 'เมื่อซัพพอร์ตตอบกลับ',
      langSectionTitle: 'ภาษา', langPickerTitle: 'เลือกภาษา', langSupportedCount: '14 ภาษา • ค่าเริ่มต้น: Tiếng Việt',
      langSeeAll: 'ทั้งหมด (14)', langNote: 'รองรับ 14 ภาษา ค่าเริ่มต้นคือ Tiếng Việt', privacySectionTitle: 'ความเป็นส่วนตัว',
      privacyHistory: 'แคชออฟไลน์', privacyHistorySub: 'เก็บรายการไว้ดูแม้ไม่มีเน็ต', privacyCloudSync: 'ซิงค์คลาวด์',
      privacyCloudSyncSub: 'ซิงค์กับเว็บไซต์อัตโนมัติ', clearCacheBtn: 'ล้างแคช', clearCacheDoneTitle: 'เรียบร้อย',
      clearCacheDoneMsg: 'ลบแคชชั่วคราวแล้ว', privacyPolicyBtn: 'นโยบายความเป็นส่วนตัว',
      privacyPolicyContent: 'CIOs Camera ปกป้องข้อมูลผ่าน HTTPS เพื่อการจัดส่งและรับประกัน 24 เดือนเท่านั้น',
      deleteAccountBtn: 'ลบบัญชีถาวร', deleteConfirmTitle: 'ลบบัญชี?', deleteConfirmMsg: 'ไม่สามารถกู้คืนได้',
      deletedTitle: 'ลบแล้ว', deletedMsg: 'ลบบัญชีสำเร็จ', supportSectionTitle: 'ศูนย์ช่วยเหลือ', supportTicketBtn: 'แจ้งรับประกัน',
      supportZaloBtn: 'แชท Zalo 24/7', supportHotlineBtn: 'สายด่วน (0971.024.173)', faqTitle: 'คำถามที่พบบ่อย',
      faqItems: [{ q: 'รับประกันนานแค่ไหน?', a: 'รับประกัน 24 เดือน เปลี่ยนใหม่ภายใน 30 วัน' }],
      updateSectionTitle: 'อัปเดต', currentVersionLabel: 'เวอร์ชัน', newUpdateFound: 'มีเวอร์ชันใหม่', upToDate: 'ล่าสุดแล้ว',
      updateBtn: 'อัปเดต', checkUpdateBtn: 'ตรวจสอบ', newVersionInfoTitle: 'รายละเอียด', otaTypeLabel: 'อัปเดต OTA',
      apkTypeLabel: 'แพ็กเกจ APK', noNewUpdateSub: 'ใช้งานเวอร์ชันล่าสุดอยู่แล้ว', channelLabel: 'ช่องทาง',
      openSettingsPermission: 'อนุญาตติดตั้ง', downloadViaBrowser: 'เบราว์เซอร์',
    },
  }),
  id: mergeTranslation({
    tabs: { home: 'Beranda', projects: 'Proyek', contact: 'Kontak', cart: 'Troli', profile: 'Akun', settings: 'Setelan' },
    common: {
      settings: 'Setelan', back: 'Kembali', close: 'Tutup', later: 'Nanti', updateNow: 'Perbarui', updating: 'Memperbarui...',
      checkAgain: 'Periksa', checking: 'Memeriksa...', saveOk: 'Tersimpan', change: 'Ubah', cancel: 'Batal',
      deleteBtn: 'Hapus', defaultBadge: 'Bawaan', resetDefaultLang: 'Reset Bawaan (Tiếng Việt)',
      searchLanguagePlaceholder: 'Cari bahasa...', noLanguageFound: 'Tidak ditemukan.',
    },
    home: {
      searchPlaceholder: 'Cari kamera, Wi-Fi...', topSelling: 'Terlaris', categories: 'Kategori', allProducts: 'Semua Produk',
      heroTag: 'Kamera AI 4.0', heroTitle: 'Solusi Keamanan', consultBtn: 'Konsultasi', projectsBtn: 'Lihat Proyek',
      catAll: 'Semua', priceAll: 'Semua Harga', sortDefault: 'Bawaan', sortBest: 'Terlaris', sortPriceAsc: 'Harga ↑', sortPriceDesc: 'Harga ↓',
      recentSearches: 'Pencarian Terakhir', clearHistory: 'Hapus',
    },
    profile: { title: 'Akun', guestTitle: 'Selamat Datang di CIOs Camera', settingsCardTitle: 'Setelan & Pembaruan', settingsCardSub: 'Notifikasi, bahasa, privasi & versi', updateAvailableBadge: 'Baru' },
    settings: {
      headerTitle: 'Setelan Aplikasi', notifSectionTitle: 'Notifikasi', notifOrders: 'Status Pesanan', notifOrdersSub: 'Info pengiriman pesanan',
      notifPromo: 'Promo & Voucher', notifPromoSub: 'Diskon & kupon terbaru', notifSupport: 'Balasan Teknisi', notifSupportSub: 'Notifikasi tim dukungan',
      langSectionTitle: 'Bahasa', langPickerTitle: 'Pilih Bahasa', langSupportedCount: '14 bahasa • Bawaan: Tiếng Việt',
      langSeeAll: 'Semua (14)', langNote: '14 bahasa dunia. Bawaan: Tiếng Việt.', privacySectionTitle: 'Privasi',
      privacyHistory: 'Cache Offline', privacyHistorySub: 'Akses cepat tanpa internet', privacyCloudSync: 'Sinkron Cloud',
      privacyCloudSyncSub: 'Sinkron otomatis Web & App', clearCacheBtn: 'Hapus Cache', clearCacheDoneTitle: 'Selesai',
      clearCacheDoneMsg: 'Cache berhasil dihapus.', privacyPolicyBtn: 'Kebijakan Privasi',
      privacyPolicyContent: 'CIOs Camera mengenkripsi data dengan HTTPS hanya untuk pesanan dan garansi 24 bulan.',
      deleteAccountBtn: 'Hapus Akun', deleteConfirmTitle: 'Hapus Akun?', deleteConfirmMsg: 'Tidak dapat dipulihkan.',
      deletedTitle: 'Dihapus', deletedMsg: 'Akun dihapus.', supportSectionTitle: 'Bantuan', supportTicketBtn: 'Ajukan Garansi',
      supportZaloBtn: 'Chat Zalo 24/7', supportHotlineBtn: 'Hotline (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'Kebijakan garansi?', a: 'Garansi 24 bulan dan ganti baru 30 hari.' }],
      updateSectionTitle: 'Pembaruan', currentVersionLabel: 'Versi', newUpdateFound: 'Versi Baru', upToDate: 'Terbaru',
      updateBtn: 'Perbarui', checkUpdateBtn: 'Periksa', newVersionInfoTitle: 'Detail', otaTypeLabel: 'Pembaruan OTA',
      apkTypeLabel: 'Paket APK', noNewUpdateSub: 'Anda memakai versi terbaru.', channelLabel: 'Kanal',
      openSettingsPermission: 'Izinkan Instal', downloadViaBrowser: 'Browser',
    },
  }),
  hi: mergeTranslation({
    tabs: { home: 'होम', projects: 'प्रोजेक्ट', contact: 'संपर्क', cart: 'कार्ट', profile: 'खाता', settings: 'सेटिंग्स' },
    common: {
      settings: 'सेटिंग्स', back: 'वापस', close: 'बंद करें', later: 'बाद में', updateNow: 'अपडेट करें', updating: 'अपडेट हो रहा है...',
      checkAgain: 'जांचें', checking: 'जांच...', saveOk: 'सहेजा गया', change: 'बदलें', cancel: 'रद्द करें',
      deleteBtn: 'हटाएं', defaultBadge: 'डिफ़ॉल्ट', resetDefaultLang: 'डिफ़ॉल्ट (Tiếng Việt)',
      searchLanguagePlaceholder: 'भाषा खोजें...', noLanguageFound: 'कोई भाषा नहीं मिली।',
    },
    home: {
      searchPlaceholder: 'कैमरा, वाई-फाई खोजें...', topSelling: 'बेस्ट सेलर', categories: 'श्रेणियाँ', allProducts: 'सभी उत्पाद',
      heroTag: 'AI 4.0 कैमरा तकनीक', heroTitle: 'संपूर्ण सुरक्षा समाधान', consultBtn: 'मुफ़्त सलाह', projectsBtn: 'प्रोजेक्ट देखें',
      catAll: 'सभी', priceAll: 'सभी मूल्य', sortDefault: 'सामान्य', sortBest: 'लोकप्रिय', sortPriceAsc: 'मूल्य ↑', sortPriceDesc: 'मूल्य ↓',
      recentSearches: 'हाल की खोज', clearHistory: 'साफ़ करें',
    },
    profile: { title: 'खाता', guestTitle: 'CIOs Camera में स्वागत है', settingsCardTitle: 'सेटिंग्स और अपडेट', settingsCardSub: 'सूचनाएं, भाषा, गोपनीयता और संस्करण', updateAvailableBadge: 'नया' },
    settings: {
      headerTitle: 'ऐप सेटिंग्स', notifSectionTitle: 'सूचनाएं', notifOrders: 'ऑर्डर अलर्ट', notifOrdersSub: 'शिपिंग सूचना',
      notifPromo: 'ऑफ़र और कूपन', notifPromoSub: 'नई छूट प्राप्त करें', notifSupport: 'तकनीकी उत्तर', notifSupportSub: 'सहायता उत्तर सूचना',
      langSectionTitle: 'भाषा', langPickerTitle: 'भाषा चुनें', langSupportedCount: '14 भाषाएं • डिफ़ॉल्ट: Tiếng Việt',
      langSeeAll: 'सभी (14)', langNote: '14 विश्व भाषाएं। डिफ़ॉल्ट: Tiếng Việt.', privacySectionTitle: 'गोपनीयता',
      privacyHistory: 'ऑफ़लाइन कैश', privacyHistorySub: 'तेज़ ब्राउज़िंग के लिए सहेजें', privacyCloudSync: 'क्लाउड सिंक',
      privacyCloudSyncSub: 'वेब और ऐप सिंक', clearCacheBtn: 'कैश साफ़ करें', clearCacheDoneTitle: 'साफ़ हो गया',
      clearCacheDoneMsg: 'अस्थायी कैश हटाया गया।', privacyPolicyBtn: 'गोपनीयता नीति',
      privacyPolicyContent: 'CIOs Camera HTTPS से डेटा सुरक्षित रखता है और केवल ऑर्डर व 24 माह की वारंटी के लिए उपयोग करता है।',
      deleteAccountBtn: 'खाता हटाएं', deleteConfirmTitle: 'खाता हटाएं?', deleteConfirmMsg: 'पुनर्प्राप्त नहीं होगा।',
      deletedTitle: 'हटाया गया', deletedMsg: 'खाता हटा दिया गया।', supportSectionTitle: 'सहायता', supportTicketBtn: 'वारंटी अनुरोध',
      supportZaloBtn: 'Zalo चैट 24/7', supportHotlineBtn: 'हेल्पलाइन (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'वारंटी नीति?', a: '24 महीने की वारंटी और 30 दिन में 1-से-1 बदलाव।' }],
      updateSectionTitle: 'अपडेट', currentVersionLabel: 'संस्करण', newUpdateFound: 'नया अपडेट', upToDate: 'नवीनतम',
      updateBtn: 'अपडेट', checkUpdateBtn: 'जांचें', newVersionInfoTitle: 'विवरण', otaTypeLabel: 'OTA अपडेट',
      apkTypeLabel: 'APK पैकेज', noNewUpdateSub: 'आप नवीनतम संस्करण उपयोग कर रहे हैं।', channelLabel: 'चैनल',
      openSettingsPermission: 'अनुमति दें', downloadViaBrowser: 'ब्राउज़र',
    },
  }),
  ar: mergeTranslation({
    tabs: { home: 'الرئيسية', projects: 'المشاريع', contact: 'اتصل', cart: 'السلة', profile: 'الحساب', settings: 'الإعدادات' },
    common: {
      settings: 'الإعدادات', back: 'رجوع', close: 'إغلاق', later: 'لاحقاً', updateNow: 'تحديث', updating: 'جارٍ التحديث...',
      checkAgain: 'فحص', checking: 'يفحص...', saveOk: 'تم الحفظ', change: 'تغيير', cancel: 'إلغاء',
      deleteBtn: 'حذف', defaultBadge: 'افتراضي', resetDefaultLang: 'الافتراضي (Tiếng Việt)',
      searchLanguagePlaceholder: 'ابحث عن لغة...', noLanguageFound: 'لا توجد نتائج.',
    },
    home: {
      searchPlaceholder: 'ابحث عن كاميرات، واي فاي...', topSelling: 'الأكثر مبيعاً', categories: 'الفئات', allProducts: 'جميع المنتجات',
      heroTag: 'تقنية الذكاء الاصطناعي 4.0', heroTitle: 'حلول أمنية متكاملة', consultBtn: 'استشارة مجانية', projectsBtn: 'عرض المشاريع',
      catAll: 'الكل', priceAll: 'كل الأسعار', sortDefault: 'افتراضي', sortBest: 'الأكثر مبيعاً', sortPriceAsc: 'السعر ↑', sortPriceDesc: 'السعر ↓',
      recentSearches: 'عمليات البحث الأخيرة', clearHistory: 'مسح',
    },
    profile: { title: 'الحساب', guestTitle: 'مرحباً بك في CIOs Camera', settingsCardTitle: 'الإعدادات والتحديثات', settingsCardSub: 'الإشعارات، اللغة، الخصوصية والإصدار', updateAvailableBadge: 'تحديث' },
    settings: {
      headerTitle: 'إعدادات التطبيق', notifSectionTitle: 'الإشعارات', notifOrders: 'حالة الطلبات', notifOrdersSub: 'إشعار عند الشحن',
      notifPromo: 'العروض والخصومات', notifPromoSub: 'قسائم خصم جديدة', notifSupport: 'ردود الدعم', notifSupportSub: 'إشعار فوري بالرد',
      langSectionTitle: 'اللغة', langPickerTitle: 'اختر لغة', langSupportedCount: '14 لغة • الافتراضية: Tiếng Việt',
      langSeeAll: 'الكل (14)', langNote: 'يدعم 14 لغة عالمية. الافتراضية هي Tiếng Việt.', privacySectionTitle: 'الخصوصية',
      privacyHistory: 'التخزين المؤقت دون إنترنت', privacyHistorySub: 'تصفح سريع دون اتصال', privacyCloudSync: 'مزامنة سحابية',
      privacyCloudSyncSub: 'مزامنة تلقائية مع الموقع', clearCacheBtn: 'مسح التخزين المؤقت', clearCacheDoneTitle: 'تم المسح',
      clearCacheDoneMsg: 'تم حذف الملفات المؤقتة.', privacyPolicyBtn: 'سياسة الخصوصية',
      privacyPolicyContent: 'تستخدم CIOs Camera تشفير HTTPS لحماية بياناتك للطلبات وضمان 24 شهراً فقط.',
      deleteAccountBtn: 'حذف الحساب', deleteConfirmTitle: 'حذف الحساب؟', deleteConfirmMsg: 'إجراء نهائي.',
      deletedTitle: 'تم الحذف', deletedMsg: 'تمت إزالة الحساب.', supportSectionTitle: 'الدعم', supportTicketBtn: 'طلب ضمان',
      supportZaloBtn: 'دردشة Zalo 24/7', supportHotlineBtn: 'الخط الساخن (0971.024.173)', faqTitle: 'FAQ',
      faqItems: [{ q: 'ما هي سياسة الضمان؟', a: 'ضمان 24 شهراً واستبدال خلال 30 يوماً.' }],
      updateSectionTitle: 'التحديثات', currentVersionLabel: 'الإصدار', newUpdateFound: 'يتوفر تحديث', upToDate: 'محدّث',
      updateBtn: 'تحديث', checkUpdateBtn: 'فحص', newVersionInfoTitle: 'التفاصيل', otaTypeLabel: 'تحديث OTA',
      apkTypeLabel: 'حزمة APK', noNewUpdateSub: 'تستخدم أحدث إصدار مستقر.', channelLabel: 'القناة',
      openSettingsPermission: 'السماح بالتثبيت', downloadViaBrowser: 'المتصفح',
    },
  }),
};

export function isValidLanguage(code: unknown): code is AppLanguage {
  return typeof code === 'string' && Object.prototype.hasOwnProperty.call(TRANSLATIONS, code);
}

export function getLanguageOption(code: AppLanguage): LanguageOption {
  return LANGUAGE_OPTIONS.find((item) => item.code === code) || LANGUAGE_OPTIONS[0];
}

export function getLabels(lang: AppLanguage): TranslationStrings {
  return TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANGUAGE];
}
