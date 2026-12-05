import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { useAppUpdate } from '../components/UpdateChecker';
import { deleteUserById } from '../services/api';
import { getLabels } from '../i18n/translations';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const FAQ_ITEMS_VI = [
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
];

const FAQ_ITEMS_EN = [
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
];

function SettingSwitchRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  return (
    <View style={styles.rowItem}>
      <View style={styles.rowIconWrap}>
        <Ionicons name={icon} size={18} color="#0284c7" />
      </View>
      <View style={styles.rowTextWrap}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSub}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#cbd5e1', true: '#7dd3fc' }}
        thumbColor={value ? '#0284c7' : '#f8fafc'}
      />
    </View>
  );
}

function SettingActionRow({
  icon,
  iconColor = '#0284c7',
  title,
  subtitle,
  onPress,
  danger = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.rowItem}>
      <View style={[styles.rowIconWrap, danger && styles.rowIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? '#dc2626' : iconColor} />
      </View>
      <View style={styles.rowTextWrap}>
        <Text style={[styles.rowTitle, danger && { color: '#dc2626' }]}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const isTabScreen = route.name === 'SettingsTab';
  const { user, prefs, updatePrefs, clearDeviceCache, signOut } = useApp();
  const {
    appVersion,
    otaChannel,
    currentUpdateId,
    availableUpdate,
    checking,
    updating,
    progress,
    installError,
    checkForUpdatesNow,
    startAvailableUpdate,
    openInstallSettings,
  } = useAppUpdate();

  const labels = getLabels(prefs.language);
  const t = labels.settings;
  const faqItems = prefs.language === 'en' ? FAQ_ITEMS_EN : FAQ_ITEMS_VI;
  const canGoBack = navigation.canGoBack();

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    checkForUpdatesNow(true);
    // Check silently whenever opening Settings screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClearCache = async () => {
    await clearDeviceCache();
    Alert.alert(t.clearCacheDoneTitle, t.clearCacheDoneMsg);
  };

  const handleDeleteAccount = () => {
    const userId = String(user?._id || user?.id || '');
    if (!userId) return;
    Alert.alert(
      prefs.language === 'en' ? 'Delete Account?' : 'Xác nhận xóa tài khoản?',
      prefs.language === 'en'
        ? 'Your account and saved preferences will be permanently deleted and cannot be recovered.'
        : 'Tài khoản của bạn sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể khôi phục. Bạn chắc chắn muốn tiếp tục?',
      [
        { text: prefs.language === 'en' ? 'Cancel' : 'Hủy', style: 'cancel' },
        {
          text: prefs.language === 'en' ? 'Delete' : 'Xóa vĩnh viễn',
          style: 'destructive',
          onPress: async () => {
            setDeletingAccount(true);
            try {
              await deleteUserById(userId);
              await signOut();
              Alert.alert(
                prefs.language === 'en' ? 'Deleted' : 'Đã xóa tài khoản',
                prefs.language === 'en'
                  ? 'Your account has been removed.'
                  : 'Tài khoản đã được xóa khỏi hệ thống.'
              );
              if (!isTabScreen && navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('MainTabs', { screen: 'HomeTab' });
              }
            } catch (err) {
              Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể xóa tài khoản.');
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        {!isTabScreen && canGoBack ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#0c4a6e" />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerBrandIcon}>
            <Ionicons name="settings" size={18} color="#0284c7" />
          </View>
        )}
        <Text style={[styles.headerTitle, (isTabScreen || !canGoBack) && styles.headerTitleTab]}>
          {t.headerTitle}
        </Text>
        {!isTabScreen && canGoBack ? (
          <View style={{ width: 34 }} />
        ) : (
          <View style={styles.headerVersionPill}>
            <Text style={styles.headerVersionText}>v{appVersion}</Text>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 1. CÀI ĐẶT THÔNG BÁO */}
        <Text style={styles.sectionHeading}>{t.notifSectionTitle}</Text>
        <View style={styles.card}>
          <SettingSwitchRow
            icon="cube-outline"
            title={t.notifOrders}
            subtitle={t.notifOrdersSub}
            value={prefs.notifyOrders}
            onValueChange={(val) => updatePrefs({ notifyOrders: val })}
          />
          <View style={styles.divider} />
          <SettingSwitchRow
            icon="pricetag-outline"
            title={t.notifPromo}
            subtitle={t.notifPromoSub}
            value={prefs.notifyPromotions}
            onValueChange={(val) => updatePrefs({ notifyPromotions: val })}
          />
          <View style={styles.divider} />
          <SettingSwitchRow
            icon="chatbubbles-outline"
            title={t.notifSupport}
            subtitle={t.notifSupportSub}
            value={prefs.notifySupportReplies}
            onValueChange={(val) => updatePrefs({ notifySupportReplies: val })}
          />
        </View>

        {/* 2. NGÔN NGỮ */}
        <Text style={styles.sectionHeading}>{t.langSectionTitle}</Text>
        <View style={styles.card}>
          <View style={styles.langRow}>
            <TouchableOpacity
              onPress={() => updatePrefs({ language: 'vi' })}
              style={[styles.langBtn, prefs.language === 'vi' && styles.langBtnActive]}
            >
              <Text style={[styles.langBtnText, prefs.language === 'vi' && styles.langBtnTextActive]}>
                🇻🇳 {t.langVi}
              </Text>
              {prefs.language === 'vi' && <Ionicons name="checkmark-circle" size={16} color="#ffffff" />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => updatePrefs({ language: 'en' })}
              style={[styles.langBtn, prefs.language === 'en' && styles.langBtnActive]}
            >
              <Text style={[styles.langBtnText, prefs.language === 'en' && styles.langBtnTextActive]}>
                🇬🇧 {t.langEn}
              </Text>
              {prefs.language === 'en' && <Ionicons name="checkmark-circle" size={16} color="#ffffff" />}
            </TouchableOpacity>
          </View>
          <Text style={styles.langHint}>{t.langNote}</Text>
        </View>

        {/* 3. CÀI ĐẶT RIÊNG TƯ */}
        <Text style={styles.sectionHeading}>{t.privacySectionTitle}</Text>
        <View style={styles.card}>
          <SettingSwitchRow
            icon="hardware-chip-outline"
            title={t.privacyHistory}
            subtitle={t.privacyHistorySub}
            value={prefs.saveSearchHistory}
            onValueChange={(val) => updatePrefs({ saveSearchHistory: val })}
          />
          <View style={styles.divider} />
          <SettingSwitchRow
            icon="cloud-done-outline"
            title={t.privacyCloudSync}
            subtitle={t.privacyCloudSyncSub}
            value={prefs.syncCloudData}
            onValueChange={(val) => updatePrefs({ syncCloudData: val })}
          />
          <View style={styles.divider} />
          <SettingActionRow
            icon="trash-outline"
            title={t.clearCacheBtn}
            onPress={handleClearCache}
          />
          <View style={styles.divider} />
          <SettingActionRow
            icon="shield-checkmark-outline"
            title={t.privacyPolicyBtn}
            onPress={() => setShowPrivacyModal(true)}
          />
          {user && (
            <>
              <View style={styles.divider} />
              <SettingActionRow
                icon="person-remove-outline"
                title={deletingAccount ? labels.common.updating : t.deleteAccountBtn}
                onPress={handleDeleteAccount}
                danger
              />
            </>
          )}
        </View>

        {/* 4. TRUNG TÂM HỖ TRỢ */}
        <Text style={styles.sectionHeading}>{t.supportSectionTitle}</Text>
        <View style={styles.card}>
          <SettingActionRow
            icon="headset-outline"
            title={t.supportTicketBtn}
            onPress={() => navigation.navigate('MainTabs', { screen: 'ContactTab' })}
          />
          <View style={styles.divider} />
          <SettingActionRow
            icon="chatbubble-ellipses-outline"
            title={t.supportZaloBtn}
            onPress={() => Linking.openURL('https://zalo.me/0971024173')}
          />
          <View style={styles.divider} />
          <SettingActionRow
            icon="call-outline"
            iconColor="#059669"
            title={t.supportHotlineBtn}
            onPress={() => Linking.openURL('tel:0971024173')}
          />
          <View style={styles.divider} />
          <Text style={styles.faqHeading}>{t.faqTitle}</Text>
          {faqItems.map((item, idx) => {
            const expanded = openFaqIdx === idx;
            return (
              <TouchableOpacity
                key={idx}
                onPress={() => setOpenFaqIdx(expanded ? null : idx)}
                style={styles.faqItem}
                activeOpacity={0.8}
              >
                <View style={styles.faqHeaderRow}>
                  <Text style={styles.faqQ}>{item.q}</Text>
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#0369a1"
                  />
                </View>
                {expanded && <Text style={styles.faqA}>{item.a}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 5. PHẦN CẬP NHẬT ỨNG DỤNG */}
        <Text style={styles.sectionHeading}>{t.updateSectionTitle}</Text>
        <View style={[styles.card, availableUpdate && styles.cardHighlight]}>
          <View style={styles.updateTopRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.versionBadgeRow}>
                <Text style={styles.versionBig}>
                  {t.currentVersionLabel}: v{appVersion}
                </Text>
                <View style={[styles.statusPill, availableUpdate ? styles.statusNew : styles.statusOk]}>
                  <Text
                    style={[
                      styles.statusPillText,
                      availableUpdate ? styles.statusNewText : styles.statusOkText,
                    ]}
                  >
                    {availableUpdate ? t.newUpdateFound : t.upToDate}
                  </Text>
                </View>
              </View>
              <Text style={styles.versionMeta}>
                {t.channelLabel}: {otaChannel}
                {currentUpdateId ? ` • OTA: ${currentUpdateId.slice(0, 8)}` : ''}
              </Text>
            </View>

            {/* Nút Cập nhật kế bên số version khi có bản mới, hoặc nút Kiểm tra khi chưa có */}
            {availableUpdate ? (
              <TouchableOpacity
                onPress={startAvailableUpdate}
                disabled={updating}
                style={[styles.inlineUpdateBtn, updating && { opacity: 0.65 }]}
              >
                {updating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Ionicons name="cloud-download" size={16} color="#ffffff" />
                )}
                <Text style={styles.inlineUpdateText}>
                  {updating ? `${progress > 0 ? `${progress}%` : '...'}` : t.updateBtn}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => checkForUpdatesNow(false)}
                disabled={checking}
                style={styles.inlineCheckBtn}
              >
                {checking ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <Ionicons name="refresh" size={15} color="#0284c7" />
                )}
                <Text style={styles.inlineCheckText}>
                  {checking ? labels.common.checking : t.checkUpdateBtn}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Khung hiển thị Thông tin bản mới nếu phát hiện có bản cập nhật */}
          {availableUpdate ? (
            <View style={styles.newInfoBox}>
              <View style={styles.newInfoHead}>
                <Ionicons
                  name={availableUpdate.kind === 'ota' ? 'flash' : 'sparkles'}
                  size={16}
                  color="#0284c7"
                />
                <Text style={styles.newInfoTitle}>
                  {t.newVersionInfoTitle}:{' '}
                  {availableUpdate.kind === 'apk'
                    ? `v${availableUpdate.info.latestVersion}`
                    : 'OTA Update'}
                </Text>
              </View>

              <Text style={styles.newInfoType}>
                {availableUpdate.kind === 'apk'
                  ? `${t.apkTypeLabel}${
                      availableUpdate.info.apkSize
                        ? ` • ${(availableUpdate.info.apkSize / (1024 * 1024)).toFixed(1)} MB`
                        : ''
                    }`
                  : t.otaTypeLabel}
              </Text>

              <Text style={styles.newInfoDesc}>
                {availableUpdate.kind === 'apk'
                  ? availableUpdate.info.releaseNotes
                  : availableUpdate.otaInfo.message ||
                    'Bản cập nhật giao diện và tính năng mới đã sẵn sàng để áp dụng ngay trong ứng dụng.'}
              </Text>

              {updating && availableUpdate.kind === 'apk' && (
                <View style={styles.progressBox}>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${progress}%` }]} />
                  </View>
                  <Text style={styles.progressLabel}>Đang tải file APK... {progress}%</Text>
                </View>
              )}

              {installError && (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{installError}</Text>
                  {availableUpdate.kind === 'apk' && (
                    <View style={styles.errActions}>
                      <TouchableOpacity onPress={openInstallSettings} style={styles.errPrimaryBtn}>
                        <Text style={styles.errPrimaryText}>{t.openSettingsPermission}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(availableUpdate.info.apkUrl)}
                        style={styles.errOutlineBtn}
                      >
                        <Text style={styles.errOutlineText}>{t.downloadViaBrowser}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.upToDateBox}>
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
              <Text style={styles.upToDateSub}>{t.noNewUpdateSub}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Chính sách bảo mật */}
      <Modal
        visible={showPrivacyModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPrivacyModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.privacyPolicyBtn}</Text>
              <TouchableOpacity onPress={() => setShowPrivacyModal(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              <Text style={styles.policyText}>
                1. Thu thập thông tin: CIOs Camera chỉ lưu trữ tên tài khoản, email, số điện thoại và địa chỉ giao hàng nhằm xử lý đơn hàng, bảo hành 24 tháng và hỗ trợ kỹ thuật.{'\n\n'}
                2. Bảo mật & Quyền riêng tư: Dữ liệu phiên đăng nhập được lưu trên thiết bị và đồng bộ qua kết nối HTTPS tới máy chủ CIOs Camera. Chúng tôi không bán hoặc chia sẻ thông tin cá nhân cho bên thứ ba.{'\n\n'}
                3. Quyền kiểm soát dữ liệu: Bạn có thể tắt đồng bộ Cloud, xóa bộ nhớ đệm trên thiết bị hoặc xóa vĩnh viễn tài khoản bất kỳ lúc nào ngay trong mục Cài đặt riêng tư này.
              </Text>
            </ScrollView>
            <TouchableOpacity onPress={() => setShowPrivacyModal(false)} style={styles.modalCloseBtn}>
              <Text style={styles.modalCloseText}>{labels.common.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f9ff',
  },
  headerBrandIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e0f2fe',
  },
  headerTitle: { fontSize: 17.5, fontWeight: '800', color: '#0c4a6e' },
  headerTitleTab: { flex: 1, marginLeft: 10 },
  headerVersionPill: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  headerVersionText: { fontSize: 12, fontWeight: '800', color: '#0369a1' },
  scrollContent: { padding: 14, paddingBottom: 32, gap: 10 },
  sectionHeading: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0369a1',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 6,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  cardHighlight: {
    borderColor: '#0284c7',
    borderWidth: 1.5,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  rowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: {
    backgroundColor: '#fee2e2',
  },
  rowTextWrap: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  rowSub: { fontSize: 12, color: '#64748b', marginTop: 2, lineHeight: 17 },
  divider: { height: 1, backgroundColor: '#e2e8f0' },
  langRow: { flexDirection: 'row', gap: 10, paddingVertical: 8 },
  langBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  langBtnActive: {
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
  },
  langBtnText: { fontSize: 13.5, fontWeight: '700', color: '#334155' },
  langBtnTextActive: { color: '#ffffff' },
  langHint: { fontSize: 12, color: '#64748b', paddingBottom: 6 },
  faqHeading: { fontSize: 13, fontWeight: '800', color: '#0c4a6e', marginTop: 10, marginBottom: 4 },
  faqItem: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 10,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  faqHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  faqQ: { flex: 1, fontSize: 13, fontWeight: '700', color: '#0f172a' },
  faqA: { fontSize: 12.5, color: '#475569', marginTop: 6, lineHeight: 18 },
  updateTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
  },
  versionBadgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  versionBig: { fontSize: 14.5, fontWeight: '800', color: '#0c4a6e' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  statusNew: { backgroundColor: '#fef2f2' },
  statusOk: { backgroundColor: '#dcfce7' },
  statusPillText: { fontSize: 11, fontWeight: '800' },
  statusNewText: { color: '#dc2626' },
  statusOkText: { color: '#15803d' },
  versionMeta: { fontSize: 11.5, color: '#64748b' },
  inlineUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  inlineUpdateText: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
  inlineCheckBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  inlineCheckText: { color: '#0284c7', fontWeight: '800', fontSize: 12.5 },
  newInfoBox: {
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    marginBottom: 6,
    gap: 6,
  },
  newInfoHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  newInfoTitle: { fontSize: 13.5, fontWeight: '800', color: '#0c4a6e' },
  newInfoType: { fontSize: 11.5, fontWeight: '700', color: '#0369a1' },
  newInfoDesc: { fontSize: 12.5, color: '#334155', lineHeight: 18 },
  progressBox: { gap: 5, marginTop: 4 },
  progressTrack: {
    height: 7,
    backgroundColor: '#cbd5e1',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#0284c7', borderRadius: 999 },
  progressLabel: { fontSize: 12, fontWeight: '700', color: '#0284c7' },
  errBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: '#fecaca',
    gap: 6,
    marginTop: 4,
  },
  errText: { fontSize: 12, color: '#b91c1c', lineHeight: 17 },
  errActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  errPrimaryBtn: { backgroundColor: '#0284c7', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  errPrimaryText: { color: '#ffffff', fontSize: 11.5, fontWeight: '700' },
  errOutlineBtn: {
    borderWidth: 1,
    borderColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  errOutlineText: { color: '#0284c7', fontSize: 11.5, fontWeight: '700' },
  upToDateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 8,
  },
  upToDateSub: { flex: 1, fontSize: 12, color: '#475569' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  policyText: { fontSize: 13.5, color: '#334155', lineHeight: 21 },
  modalCloseBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  modalCloseText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
});
