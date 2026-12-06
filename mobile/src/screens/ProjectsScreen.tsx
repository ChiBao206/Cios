import React, { memo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ProjectItem } from '../types';
import {
  API_BASE_URL,
  fetchProjects,
  readCatalogCacheSnapshot,
  resolveImageUrl,
  submitSupportTicket,
} from '../services/api';
import { useApp } from '../context/AppContext';
import OfflineNotice from '../components/OfflineNotice';
import { getLabels } from '../i18n/translations';

const INTRO_VIDEO_URL = `${API_BASE_URL}/uploads/video-cong-ty.mp4`;

const CompanyIntroVideo = memo(function CompanyIntroVideo({
  isOffline,
  titleText,
  muteText,
  unmuteText,
}: {
  isOffline: boolean;
  titleText: string;
  muteText: string;
  unmuteText: string;
}) {
  const isFocused = useIsFocused();
  const [muted, setMuted] = useState(true);

  const player = useVideoPlayer(INTRO_VIDEO_URL, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  useEffect(() => {
    if (!isFocused || isOffline) {
      player.pause();
    } else {
      player.play();
    }
  }, [isFocused, isOffline, player]);

  const toggleMute = () => {
    const next = !muted;
    player.muted = next;
    setMuted(next);
  };

  return (
    <View style={styles.videoCard}>
      <View style={styles.videoHeadRow}>
        <View style={styles.videoTitleWrap}>
          <Ionicons name="play-circle" size={20} color="#0284c7" />
          <Text style={styles.videoTitle}>{titleText}</Text>
        </View>
        {!isOffline && (
          <TouchableOpacity onPress={toggleMute} style={styles.muteBtn}>
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={15} color="#0369a1" />
            <Text style={styles.muteBtnText}>{muted ? muteText : unmuteText}</Text>
          </TouchableOpacity>
        )}
      </View>

      {isOffline ? (
        <View style={styles.videoOfflineBox}>
          <Ionicons name="cloud-offline-outline" size={28} color="#64748b" />
          <Text style={styles.videoOfflineText}>
            Vui lòng bật kết nối mạng để xem video giới thiệu công ty.
          </Text>
        </View>
      ) : (
        <View style={styles.videoBox}>
          <VideoView
            player={player}
            style={styles.videoPlayer}
            contentFit="contain"
            nativeControls
            playsInline
            fullscreenOptions={{ enable: true }}
          />
        </View>
      )}
    </View>
  );
});

export default function ProjectsScreen() {
  const { user, isOffline, prefs } = useApp();
  const labels = getLabels(prefs.language);
  const t = labels.projects;
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [customerName, setCustomerName] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [issue, setIssue] = useState('');
  const [sending, setSending] = useState(false);

  const loadProjects = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else {
      const snap = await readCatalogCacheSnapshot();
      if (snap.projects.length > 0) {
        setProjects(snap.projects);
        setLoading(false);
      } else {
        setLoading(true);
      }
    }
    try {
      const res = await fetchProjects();
      setProjects(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleSendSupport = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để gửi yêu cầu tư vấn.');
      return;
    }
    if (!customerName.trim() || !phone.trim() || !issue.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ Tên, Số điện thoại và Nội dung cần tư vấn.');
      return;
    }
    setSending(true);
    try {
      await submitSupportTicket({
        customer: customerName.trim(),
        phone: phone.trim(),
        issue: issue.trim(),
      });
      setShowContact(false);
      setIssue('');
      Alert.alert('Đã gửi yêu cầu', 'Kỹ thuật viên CIOs Camera sẽ liên hệ với bạn trong thời gian sớm nhất.');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Gửi yêu cầu thất bại.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.headerTitle}</Text>
        <TouchableOpacity onPress={() => setShowContact(true)} style={styles.contactBtn}>
          <Ionicons name="headset-outline" size={16} color="#ffffff" />
          <Text style={styles.contactBtnText}>{t.consultBtn}</Text>
        </TouchableOpacity>
      </View>

      <OfflineNotice />

      {loading && projects.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#0284c7" />
        </View>
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(item, idx) => item._id || `${item.title}-${idx}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <CompanyIntroVideo
              isOffline={isOffline}
              titleText={t.videoTitle}
              muteText={t.muteBtn}
              unmuteText={t.unmuteBtn}
            />
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadProjects(true)} colors={['#0284c7']} />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.desc}>{item.description}</Text>

              {Array.isArray(item.images) && item.images.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imgRow}>
                  {item.images.map((img, i) => (
                    <Image
                      key={`${img}-${i}`}
                      source={{ uri: resolveImageUrl(img) }}
                      style={styles.projImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ))}
                </ScrollView>
              )}

              {Array.isArray(item.details) &&
                item.details.map((line, i) => (
                  <View key={i} style={styles.detailRow}>
                    <Ionicons name="checkmark-circle" size={16} color="#059669" />
                    <Text style={styles.detailText}>{line}</Text>
                  </View>
                ))}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text style={{ color: '#64748b' }}>Chưa có dữ liệu dự án.</Text>
            </View>
          }
        />
      )}

      <Modal visible={showContact} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Gửi yêu cầu khảo sát / tư vấn</Text>
              <TouchableOpacity onPress={() => setShowContact(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <TextInput
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Họ và tên"
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Số điện thoại liên hệ"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TextInput
              value={issue}
              onChangeText={setIssue}
              placeholder="Nhu cầu lắp đặt camera / hệ thống mạng..."
              placeholderTextColor="#94a3b8"
              multiline
              style={[styles.input, { minHeight: 84, textAlignVertical: 'top' }]}
            />
            <TouchableOpacity onPress={handleSendSupport} disabled={sending} style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>{sending ? 'Đang gửi...' : 'Gửi yêu cầu'}</Text>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0c4a6e' },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  contactBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12.5 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  listContent: { padding: 14, gap: 14 },
  videoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  videoHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  videoTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  videoTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0c4a6e',
  },
  muteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  muteBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0369a1',
  },
  videoBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  videoOfflineBox: {
    height: 150,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  videoOfflineText: {
    fontSize: 12.5,
    color: '#64748b',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  title: { fontSize: 16.5, fontWeight: '800', color: '#0c4a6e' },
  desc: { fontSize: 13.5, color: '#475569', lineHeight: 20 },
  imgRow: { gap: 10, paddingVertical: 4 },
  projImg: { width: 190, height: 125, borderRadius: 12, backgroundColor: '#e2e8f0' },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  detailText: { flex: 1, fontSize: 13, color: '#334155', lineHeight: 19 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  input: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  submitBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14.5 },
});
