import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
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
import { useApp } from '../context/AppContext';
import { submitSupportTicket } from '../services/api';
import OfflineNotice from '../components/OfflineNotice';
import { getLabels } from '../i18n/translations';

export default function ContactScreen() {
  const { user, isOffline, prefs } = useApp();
  const t = getLabels(prefs.language).contact;
  const [name, setName] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [issue, setIssue] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.username || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const handleSubmit = async () => {
    if (isOffline) {
      Alert.alert('Đang ngoại tuyến', 'Vui lòng kết nối mạng để gửi yêu cầu hỗ trợ.');
      return;
    }
    if (!name.trim() || !phone.trim() || !issue.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ Họ tên, Số điện thoại và Nội dung cần hỗ trợ.');
      return;
    }
    setSending(true);
    try {
      await submitSupportTicket({
        customer: name.trim(),
        phone: phone.trim(),
        issue: issue.trim(),
      });
      setIssue('');
      Alert.alert('Gửi thành công', 'Quản trị viên sẽ phản hồi cho bạn trong thời gian sớm nhất!');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.headerTitle}</Text>
      </View>

      <OfflineNotice />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content}>
          {/* Store Info Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t.storeInfoTitle}</Text>

            <View style={styles.infoRow}>
              <View style={styles.iconWrap}>
                <Ionicons name="location" size={20} color="#0284c7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{t.addressLabel}</Text>
                <Text style={styles.infoVal}>
                  12 Trịnh Đình Thảo, P. Hòa Thạnh, Q. Tân Phú, TP. Hồ Chí Minh
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconWrap}>
                <Ionicons name="call" size={20} color="#0284c7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{t.hotlineLabel}</Text>
                <Text style={styles.hotline}>0971.024.173</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconWrap}>
                <Ionicons name="mail" size={20} color="#0284c7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{t.emailLabel}</Text>
                <Text style={styles.infoVal}>hotro@cios-camera.vn</Text>
              </View>
            </View>

            <View style={styles.quickActions}>
              <TouchableOpacity
                onPress={() => Linking.openURL('tel:0971024173')}
                style={[styles.quickBtn, { backgroundColor: '#10b981' }]}
              >
                <Ionicons name="call-outline" size={16} color="#ffffff" />
                <Text style={styles.quickBtnText}>{t.callNow}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => Linking.openURL('https://zalo.me/0971024173')}
                style={[styles.quickBtn, { backgroundColor: '#0284c7' }]}
              >
                <Ionicons name="chatbubbles-outline" size={16} color="#ffffff" />
                <Text style={styles.quickBtnText}>{t.chatZalo}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  Linking.openURL(
                    'https://maps.google.com/?q=12+Trinh+Dinh+Thao+Tan+Phu+Ho+Chi+Minh'
                  )
                }
                style={[styles.quickBtn, { backgroundColor: '#0c4a6e' }]}
              >
                <Ionicons name="map-outline" size={16} color="#ffffff" />
                <Text style={styles.quickBtnText}>{t.mapBtn}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Support Form Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t.formTitle}</Text>

            <Text style={styles.label}>{t.nameLabel}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nhập tên của bạn"
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />

            <Text style={styles.label}>{t.phoneLabel}</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Số điện thoại liên hệ"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              style={styles.input}
            />

            <Text style={styles.label}>{t.issueLabel}</Text>
            <TextInput
              value={issue}
              onChangeText={setIssue}
              placeholder="Mô tả nhu cầu lắp đặt camera, bảo hành hoặc tư vấn thiết bị..."
              placeholderTextColor="#94a3b8"
              multiline
              style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
            />

            <TouchableOpacity onPress={handleSubmit} disabled={sending} style={styles.submitBtn}>
              {sending ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="paper-plane" size={16} color="#ffffff" />
                  <Text style={styles.submitText}>{t.submitBtn}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0c4a6e' },
  content: { padding: 14, gap: 14, paddingBottom: 28 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  infoRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  infoVal: { fontSize: 13.5, color: '#475569', lineHeight: 19, marginTop: 2 },
  hotline: { fontSize: 17, fontWeight: '900', color: '#0284c7', marginTop: 2 },
  quickActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
  },
  quickBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12.5 },
  label: { fontSize: 13, fontWeight: '700', color: '#0c4a6e' },
  input: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
  submitText: { color: '#ffffff', fontWeight: '800', fontSize: 14.5 },
});
