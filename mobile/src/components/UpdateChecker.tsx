import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  applyOtaUpdate,
  checkAllUpdates,
  downloadAndInstallApk,
  getInstalledAppVersion,
  openUnknownAppInstallSettings,
  type AppVersionInfo,
  type AvailableUpdate,
} from '../services/updateService';

interface UpdateContextValue {
  appVersion: string;
  checking: boolean;
  checkForUpdatesNow: () => Promise<void>;
}

const UpdateContext = createContext<UpdateContextValue>({
  appVersion: '1.0.2',
  checking: false,
  checkForUpdatesNow: async () => {},
});

export function useAppUpdate() {
  return useContext(UpdateContext);
}

type PromptState =
  | { kind: 'ota' }
  | { kind: 'apk'; info: AppVersionInfo }
  | null;

export function UpdateProvider({ children }: { children: React.ReactNode }) {
  const appVersion = getInstalledAppVersion();
  const [checking, setChecking] = useState(false);
  const [prompt, setPrompt] = useState<PromptState>(null);
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [installError, setInstallError] = useState<string | null>(null);
  const dismissedThisSession = useRef(false);

  const openPromptFromResult = useCallback((result: AvailableUpdate) => {
    if (result.kind === 'apk') {
      setInstallError(null);
      setProgress(0);
      setPrompt({ kind: 'apk', info: result.info });
      return true;
    }
    if (result.kind === 'ota') {
      setInstallError(null);
      setProgress(0);
      setPrompt({ kind: 'ota' });
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (dismissedThisSession.current || Platform.OS === 'web') return;
      const result = await checkAllUpdates();
      openPromptFromResult(result);
    }, 2200);
    return () => clearTimeout(timer);
  }, [openPromptFromResult]);

  const checkForUpdatesNow = useCallback(async () => {
    if (checking || updating) return;
    setChecking(true);
    try {
      const result = await checkAllUpdates();
      if (result.kind !== 'none') {
        openPromptFromResult(result);
        return;
      }

      if (result.reason === 'expo-go' || result.reason === 'dev') {
        Alert.alert(
          'Đang chạy chế độ thử nghiệm',
          `Phiên bản hiện tại: v${appVersion}.\nTính năng tự kiểm tra cập nhật OTA/APK hoạt động trên bản APK cài đặt chính thức.`
        );
      } else if (result.reason === 'web') {
        Alert.alert('Phiên bản Web', 'Trình duyệt web luôn tự tải giao diện mới nhất khi làm mới trang.');
      } else if (result.reason === 'error') {
        Alert.alert('Không thể kiểm tra', 'Vui lòng kiểm tra kết nối mạng và thử lại.');
      } else {
        Alert.alert('Đã là bản mới nhất', `Bạn đang dùng CIOs Camera v${appVersion}.`);
      }
    } finally {
      setChecking(false);
    }
  }, [appVersion, checking, openPromptFromResult, updating]);

  const handleDismiss = () => {
    if (updating) return;
    dismissedThisSession.current = true;
    setPrompt(null);
    setInstallError(null);
    setProgress(0);
  };

  const handleStartUpdate = async () => {
    if (!prompt || updating) return;
    setUpdating(true);
    setInstallError(null);
    setProgress(0);

    try {
      if (prompt.kind === 'ota') {
        await applyOtaUpdate();
        return;
      }
      await downloadAndInstallApk(prompt.info.apkUrl, (pct) => setProgress(pct));
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể tự cài đặt bản cập nhật. Bạn có thể cấp quyền cài ứng dụng hoặc tải qua trình duyệt.';
      setInstallError(message);
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenSettings = async () => {
    try {
      await openUnknownAppInstallSettings();
    } catch {
      Alert.alert(
        'Hướng dẫn cấp quyền',
        'Vào Cài đặt điện thoại → Ứng dụng → CIOs Camera → Cài đặt ứng dụng không xác định → Cho phép.'
      );
    }
  };

  const handleOpenBrowser = async () => {
    if (prompt?.kind !== 'apk') return;
    try {
      await Linking.openURL(prompt.info.apkUrl);
    } catch {
      Alert.alert('Lỗi', 'Không mở được trình duyệt tải xuống.');
    }
  };

  return (
    <UpdateContext.Provider value={{ appVersion, checking, checkForUpdatesNow }}>
      {children}

      <Modal visible={Boolean(prompt)} transparent animationType="fade" onRequestClose={handleDismiss}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons
                name={prompt?.kind === 'ota' ? 'flash' : 'cloud-download'}
                size={28}
                color="#0284c7"
              />
            </View>

            <Text style={styles.title}>
              {prompt?.kind === 'apk'
                ? `Có phiên bản mới (v${prompt.info.latestVersion})`
                : 'Đã có bản cập nhật mới'}
            </Text>

            <Text style={styles.desc}>
              {prompt?.kind === 'apk'
                ? prompt.info.releaseNotes
                : 'Bản nâng cấp mới đã sẵn sàng. Nhấn Cập nhật ngay để áp dụng tức thì mà không cần cài lại app.'}
            </Text>

            {prompt?.kind === 'apk' && (
              <Text style={styles.note}>
                Ứng dụng sẽ tự tải file cài đặt (~
                {prompt.info.apkSize
                  ? `${(prompt.info.apkSize / (1024 * 1024)).toFixed(1)} MB`
                  : 'APK'}
                ) ngay bên trong app và mở hộp thoại xác nhận cập nhật của Android.
              </Text>
            )}

            {updating && (
              <View style={styles.progressWrap}>
                {prompt?.kind === 'apk' ? (
                  <>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${progress}%` }]} />
                    </View>
                    <Text style={styles.progressText}>Đang tải bản cập nhật... {progress}%</Text>
                  </>
                ) : (
                  <View style={styles.otaLoadingRow}>
                    <ActivityIndicator size="small" color="#0284c7" />
                    <Text style={styles.progressText}>Đang tải và khởi động lại app...</Text>
                  </View>
                )}
              </View>
            )}

            {installError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{installError}</Text>
                {prompt?.kind === 'apk' && (
                  <View style={styles.fallbackRow}>
                    <TouchableOpacity onPress={handleOpenSettings} style={styles.fallbackBtn}>
                      <Text style={styles.fallbackBtnText}>Cấp quyền cài đặt</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleOpenBrowser} style={styles.fallbackBtnOutline}>
                      <Text style={styles.fallbackBtnOutlineText}>Tải qua trình duyệt</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            <View style={styles.btnRow}>
              <TouchableOpacity
                onPress={handleDismiss}
                disabled={updating}
                style={[styles.laterBtn, updating && styles.btnDisabled]}
              >
                <Text style={styles.laterText}>Để sau</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleStartUpdate}
                disabled={updating}
                style={[styles.updateBtn, updating && styles.btnDisabled]}
              >
                <Ionicons name="refresh" size={16} color="#ffffff" />
                <Text style={styles.updateText}>
                  {updating ? 'Đang cập nhật...' : 'Cập nhật ngay'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </UpdateContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0c4a6e',
    textAlign: 'center',
  },
  desc: {
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 20,
    textAlign: 'center',
  },
  note: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 17,
    textAlign: 'center',
  },
  progressWrap: {
    width: '100%',
    gap: 6,
    marginTop: 4,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0284c7',
    borderRadius: 999,
  },
  otaLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  progressText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0369a1',
    textAlign: 'center',
  },
  errorBox: {
    width: '100%',
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#b91c1c',
    lineHeight: 17,
    textAlign: 'center',
  },
  fallbackRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  fallbackBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  fallbackBtnText: { color: '#ffffff', fontSize: 11.5, fontWeight: '700' },
  fallbackBtnOutline: {
    borderWidth: 1,
    borderColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  fallbackBtnOutlineText: { color: '#0284c7', fontSize: 11.5, fontWeight: '700' },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  laterBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterText: { color: '#475569', fontWeight: '700', fontSize: 14 },
  updateBtn: {
    flex: 1.4,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  btnDisabled: { opacity: 0.6 },
});
