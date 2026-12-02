import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { registerUser } from '../services/api';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const { isOffline } = useApp();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (isOffline) {
      Alert.alert('Đang ngoại tuyến', 'Vui lòng kết nối mạng để đăng ký tài khoản.');
      return;
    }
    if (!fullName.trim() || !username.trim() || !phone.trim() || !email.trim() || !password) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ tất cả các trường.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Mật khẩu yếu', 'Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Không khớp', 'Mật khẩu nhập lại không khớp.');
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        full_name: fullName,
        username,
        phone,
        email,
        password,
      });
      Alert.alert('Đăng ký thành công', 'Bạn có thể đăng nhập bằng tài khoản vừa tạo.', [
        { text: 'Đăng nhập ngay', onPress: () => navigation.replace('Login') },
      ]);
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#0c4a6e" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Tạo tài khoản mới</Text>
        <View style={{ width: 34 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.card}>
            <Text style={styles.title}>THÀNH VIÊN CIOS CAMERA</Text>
            <Text style={styles.sub}>Đăng ký để mua sắm & theo dõi đơn hàng dễ dàng</Text>

            <Text style={styles.label}>Họ và tên</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nhập họ và tên..."
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />

            <Text style={styles.label}>Tên đăng nhập</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder="VD: user123"
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />

            <Text style={styles.label}>Số điện thoại</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="09xxxx..."
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              style={styles.input}
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="email@gmail.com"
              placeholderTextColor="#94a3b8"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            <Text style={styles.label}>Mật khẩu</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Tối thiểu 6 ký tự..."
              placeholderTextColor="#94a3b8"
              secureTextEntry
              style={styles.input}
            />

            <Text style={styles.label}>Nhập lại mật khẩu</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Nhập lại mật khẩu..."
              placeholderTextColor="#94a3b8"
              secureTextEntry
              style={styles.input}
            />

            <TouchableOpacity onPress={handleRegister} disabled={loading} style={styles.submitBtn}>
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitText}>ĐĂNG KÝ NGAY</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Đã có tài khoản? </Text>
              <TouchableOpacity onPress={() => navigation.replace('Login')}>
                <Text style={styles.linkText}>Đăng nhập ngay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContent: { padding: 18, paddingBottom: 30 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  title: { fontSize: 19, fontWeight: '900', color: '#0c4a6e', textAlign: 'center' },
  sub: { fontSize: 13, color: '#0369a1', textAlign: 'center', marginTop: 4, marginBottom: 18, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', color: '#0c4a6e', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    marginBottom: 14,
  },
  submitBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  footerText: { color: '#64748b', fontSize: 13.5 },
  linkText: { color: '#0284c7', fontWeight: '800', fontSize: 13.5 },
});
