import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  fetchGoogleSessionByToken,
  getGoogleAuthStartUrl,
  loginUser,
  resetUserPasswordWithChallenge,
  sendForgotOtp,
  verifyForgotOtp,
} from '../services/api';
import { useApp } from '../context/AppContext';
import { getLabels } from '../i18n/translations';
import type { RootStackParamList } from '../navigation/types';

WebBrowser.maybeCompleteAuthSession();

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { signIn, isOffline, prefs } = useApp();
  const t = getLabels(prefs.language).auth;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password 3-step Modal state
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [inputOtp, setInputOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const navigateAfterLogin = (role?: string) => {
    const r = String(role || '0').toLowerCase();
    if (r === '1' || r === 'admin') {
      navigation.replace('Admin');
    } else {
      navigation.goBack();
    }
  };

  const handleLogin = async () => {
    setError('');
    if (isOffline) {
      setError('Thiết bị đang ngoại tuyến. Vui lòng bật mạng để đăng nhập.');
      return;
    }
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
      return;
    }

    setLoading(true);
    try {
      const user = await loginUser(username, password);
      await signIn(user);
      Alert.alert('Đăng nhập thành công', `Chào mừng ${user.username} trở lại!`);
      navigateAfterLogin(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    if (isOffline) {
      setError('Thiết bị đang ngoại tuyến. Vui lòng bật mạng để đăng nhập Google.');
      return;
    }

    // Embedded VS Code preview iframes block popups and Google denies iframe embedding (X-Frame-Options).
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const isEmbedded = window.self !== window.top;
      if (isEmbedded) {
        setError(
          'Khung xem thử trong VS Code chặn cửa sổ Google. Bạn hãy đăng nhập bằng Tài khoản/Mật khẩu bên trên, hoặc mở http://localhost:8081 trên Chrome / MEmu Play để dùng nút Google.'
        );
        return;
      }
      setGoogleLoading(true);
      window.location.assign(getGoogleAuthStartUrl(window.location.origin));
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectUrl = Linking.createURL('auth');
      const authUrl = getGoogleAuthStartUrl(redirectUrl);
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl, {
        toolbarColor: '#ffffff',
        controlsColor: '#0284c7',
        showTitle: false,
        enableDefaultShareMenuItem: false,
        dismissButtonStyle: 'close',
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
        preferEphemeralSession: false,
      });
      if (result.type === 'success' && result.url) {
        const parsed = Linking.parse(result.url);
        const token = typeof parsed.queryParams?.token === 'string' ? parsed.queryParams.token : '';
        const errCode =
          typeof parsed.queryParams?.google_error === 'string' ? parsed.queryParams.google_error : '';
        if (errCode) {
          setError(
            errCode === 'cancelled'
              ? 'Bạn đã hủy đăng nhập bằng Google.'
              : 'Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.'
          );
          return;
        }
        if (!token) {
          setError('Không nhận được phiên đăng nhập Google.');
          return;
        }
        const user = await fetchGoogleSessionByToken(token);
        await signIn(user);
        Alert.alert('Đăng nhập thành công', `Chào mừng ${user.username}!`);
        navigateAfterLogin(user.role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const closeForgot = () => {
    setShowForgot(false);
    setForgotStep(1);
    setForgotEmail('');
    setChallengeToken('');
    setInputOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setForgotError('');
  };

  const handleSendOtp = async () => {
    setForgotError('');
    if (!forgotEmail.trim()) {
      setForgotError('Vui lòng nhập email đã đăng ký.');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await sendForgotOtp(forgotEmail);
      setChallengeToken(res.challengeToken);
      setForgotStep(2);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Không thể gửi mã OTP.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setForgotError('');
    if (!inputOtp.trim()) {
      setForgotError('Vui lòng nhập mã OTP.');
      return;
    }
    setForgotLoading(true);
    try {
      await verifyForgotOtp(forgotEmail, inputOtp, challengeToken);
      setForgotStep(3);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Mã OTP không chính xác!');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPass = async () => {
    setForgotError('');
    if (newPassword.length < 6) {
      setForgotError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setForgotLoading(true);
    try {
      await resetUserPasswordWithChallenge(forgotEmail, inputOtp, challengeToken, newPassword);
      Alert.alert('Thành công', 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.');
      closeForgot();
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Không thể lưu mật khẩu mới.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#0c4a6e" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{t.loginTop}</Text>
        <View style={{ width: 34 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.card}>
            <View style={[styles.logoCircle, { backgroundColor: 'transparent', overflow: 'hidden' }]}>
              <Image
                source={require('../../assets/logo-cios.png')}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
              />
            </View>
            <Text style={styles.title}>{t.welcomeBack}</Text>
            <Text style={styles.sub}>{t.loginSub}</Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t.usernameLabel}</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder="Nhập tên đăng nhập..."
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />

            <Text style={styles.label}>{t.passwordLabel}</Text>
            <View style={styles.passWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Nhập mật khẩu..."
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showPass}
                style={styles.passInput}
              />
              <TouchableOpacity onPress={() => setShowPass((v) => !v)} style={styles.eyeBtn}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading || googleLoading}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitText}>{t.loginBtn}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>HOẶC</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              onPress={handleGoogleLogin}
              disabled={loading || googleLoading}
              style={styles.googleBtn}
            >
              {googleLoading ? (
                <ActivityIndicator color="#0284c7" />
              ) : (
                <>
                  <Ionicons name="logo-google" size={18} color="#ea4335" />
                  <Text style={styles.googleText}>{t.orGoogle}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setShowForgot(true)} style={styles.forgotLink}>
              <Text style={styles.forgotLinkText}>{t.forgotPass}</Text>
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Chưa có tài khoản? </Text>
              <TouchableOpacity onPress={() => navigation.replace('Register')}>
                <Text style={styles.linkText}>Đăng ký ngay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Quên Mật Khẩu 3 Bước OTP */}
      <Modal visible={showForgot} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>KHÔI PHỤC MẬT KHẨU</Text>
              <TouchableOpacity onPress={closeForgot}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {forgotError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{forgotError}</Text>
              </View>
            ) : null}

            {forgotStep === 1 && (
              <>
                <Text style={styles.modalDesc}>
                  Nhập Email đã đăng ký tài khoản để nhận mã xác nhận OTP 6 số.
                </Text>
                <TextInput
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  placeholder="email@gmail.com"
                  placeholderTextColor="#94a3b8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
                <TouchableOpacity onPress={handleSendOtp} disabled={forgotLoading} style={styles.submitBtn}>
                  <Text style={styles.submitText}>
                    {forgotLoading ? 'ĐANG GỬI MÃ...' : 'GỬI MÃ XÁC NHẬN'}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {forgotStep === 2 && (
              <>
                <Text style={styles.modalDesc}>
                  Mã xác nhận đã gửi tới {forgotEmail}. Kiểm tra hộp thư đến hoặc thư rác.
                </Text>
                <TextInput
                  value={inputOtp}
                  onChangeText={setInputOtp}
                  placeholder="Nhập 6 số OTP"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, { textAlign: 'center', fontSize: 18, fontWeight: '800', letterSpacing: 4 }]}
                />
                <TouchableOpacity onPress={handleVerifyOtp} style={styles.submitBtn}>
                  <Text style={styles.submitText}>XÁC NHẬN MÃ OTP</Text>
                </TouchableOpacity>
              </>
            )}

            {forgotStep === 3 && (
              <>
                <Text style={styles.label}>Mật khẩu mới *</Text>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Tối thiểu 6 ký tự"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  style={styles.input}
                />
                <Text style={styles.label}>Xác nhận mật khẩu mới *</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Nhập lại mật khẩu"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  style={styles.input}
                />
                <TouchableOpacity
                  onPress={handleResetPass}
                  disabled={forgotLoading}
                  style={[styles.submitBtn, { backgroundColor: '#10b981' }]}
                >
                  <Text style={styles.submitText}>{forgotLoading ? 'ĐANG LƯU...' : 'ĐỔI MẬT KHẨU'}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: '#bae6fd',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 20, fontWeight: '900', color: '#0c4a6e', textAlign: 'center' },
  sub: { fontSize: 13, color: '#0369a1', textAlign: 'center', marginTop: 4, marginBottom: 18, fontWeight: '600' },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecdd3',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: { color: '#ef4444', fontSize: 13, textAlign: 'center', fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', color: '#0c4a6e', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    marginBottom: 14,
  },
  passWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    marginBottom: 18,
  },
  passInput: { flex: 1, paddingHorizontal: 13, paddingVertical: 11, fontSize: 15, color: '#0f172a' },
  eyeBtn: { paddingHorizontal: 12 },
  submitBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#cbd5e1' },
  dividerText: { fontSize: 11.5, fontWeight: '700', color: '#64748b' },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 12,
  },
  googleText: { color: '#1e293b', fontWeight: '700', fontSize: 14.5 },
  forgotLink: { alignItems: 'center', marginTop: 16 },
  forgotLinkText: { color: '#0284c7', fontSize: 13.5, fontWeight: '700' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 14 },
  footerText: { color: '#64748b', fontSize: 13.5 },
  linkText: { color: '#0284c7', fontWeight: '800', fontSize: 13.5 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 74, 110, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 20,
    gap: 8,
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  modalTitle: { fontSize: 16, fontWeight: '900', color: '#0c4a6e' },
  modalDesc: { fontSize: 13.5, color: '#475569', lineHeight: 20, marginBottom: 8 },
});
