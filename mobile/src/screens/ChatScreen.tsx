import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ChatMessage, ChatProductCard, Product } from '../types';
import {
  fetchCustomerChat,
  formatCurrency,
  getOrCreateMobileChatKey,
  getProductImage,
  resolveImageUrl,
  sendCustomerChatMessage,
  switchChatMode,
} from '../services/api';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

const QUICK_PROMPTS = [
  'Camera Wifi dưới 1 triệu',
  'Camera ngoài trời bán chạy',
  'Phí ship & bảo hành 24T',
  'Gặp người bán tư vấn',
];

export default function ChatScreen({ navigation, route }: Props) {
  const { user, isOffline } = useApp();
  const initialProduct = route.params?.initialProduct;

  const [sessionKey, setSessionKey] = useState('');
  const [mode, setMode] = useState<'ai' | 'human'>('ai');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [inputText, setInputText] = useState('');
  const [showProductBanner, setShowProductBanner] = useState(Boolean(initialProduct));
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    let active = true;
    getOrCreateMobileChatKey(user?._id || user?.id).then((key) => {
      if (active) setSessionKey(key);
    });
    return () => {
      active = false;
    };
  }, [user?._id, user?.id]);

  const loadHistory = useCallback(
    async (silent = false) => {
      if (!sessionKey) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetchCustomerChat(sessionKey, true);
        setMode(res.conversation.mode || 'ai');
        setMessages(res.messages);
      } catch {
        // silent poll failure
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [sessionKey]
  );

  useEffect(() => {
    if (sessionKey) {
      loadHistory(false);
    }
  }, [sessionKey, loadHistory]);

  useEffect(() => {
    if (!sessionKey) return;
    const ms = mode === 'human' ? 3500 : 12000;
    const timer = setInterval(() => {
      loadHistory(true);
    }, ms);
    return () => clearInterval(timer);
  }, [sessionKey, mode, loadHistory]);

  useEffect(() => {
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
    return () => clearTimeout(t);
  }, [messages, sending]);

  const handleSend = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending || !sessionKey) return;
    if (isOffline) {
      Alert.alert('Ngoại tuyến', 'Vui lòng kết nối mạng để gửi tin nhắn.');
      return;
    }

    setInputText('');
    const optimistic: ChatMessage = {
      _id: `tmp-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);

    try {
      const res = await sendCustomerChatMessage({
        sessionKey,
        text: trimmed,
        customerName: user?.username || 'Khách Mobile',
        customerPhone: user?.phone || '',
        customerEmail: user?.email || '',
      });
      setMode(res.conversation.mode || mode);
      setMessages(res.messages);
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Không thể gửi tin nhắn.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleMode = async () => {
    if (switching || !sessionKey) return;
    if (isOffline) {
      Alert.alert('Ngoại tuyến', 'Cần có mạng để chuyển chế độ chat.');
      return;
    }
    const nextMode = mode === 'ai' ? 'human' : 'ai';
    setSwitching(true);
    try {
      const res = await switchChatMode({
        sessionKey,
        mode: nextMode,
        customerName: user?.username || 'Khách Mobile',
        customerPhone: user?.phone || '',
      });
      setMode(res.conversation.mode || nextMode);
      setMessages(res.messages);
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể đổi chế độ chat.');
    } finally {
      setSwitching(false);
    }
  };

  const handleOpenProductCard = (card: ChatProductCard) => {
    const prod: Product = {
      _id: card.id,
      id: card.id,
      name: card.name,
      price: card.price,
      old_price: card.old_price,
      image: card.image,
      sold: card.sold,
      quantity: card.quantity,
    };
    navigation.navigate('ProductDetail', { product: prod });
  };

  const formatTime = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Shopee / TikTok Blue Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </TouchableOpacity>

        <View style={styles.headerAvatar}>
          <Ionicons name={mode === 'ai' ? 'sparkles' : 'storefront'} size={18} color="#ffffff" />
          <View style={styles.onlineDot} />
        </View>

        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={styles.headerTitle}>CIOs Camera</Text>
            <View style={styles.mallPill}>
              <Text style={styles.mallPillText}>MALL</Text>
            </View>
          </View>
          <Text style={styles.headerSub} numberOfLines={1}>
            {mode === 'ai' ? 'Trợ lý AI trả lời tức thì 24/7' : 'Đang chat với Người bán CIOs'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleToggleMode}
          disabled={switching}
          style={[styles.modeBtn, mode === 'human' && styles.modeBtnHuman]}
        >
          <Ionicons
            name={mode === 'ai' ? 'headset-outline' : 'sparkles-outline'}
            size={13}
            color={mode === 'human' ? '#0c4a6e' : '#ffffff'}
          />
          <Text style={[styles.modeBtnText, mode === 'human' && styles.modeBtnTextHuman]}>
            {mode === 'ai' ? 'Chat với Shop' : 'Bật AI'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Mode status banner */}
      <View style={[styles.modeBar, mode === 'human' ? styles.modeBarHuman : styles.modeBarAi]}>
        <Ionicons
          name={mode === 'ai' ? 'hardware-chip-outline' : 'person-circle-outline'}
          size={14}
          color={mode === 'human' ? '#92400e' : '#0369a1'}
        />
        <Text style={[styles.modeBarText, mode === 'human' && { color: '#92400e' }]}>
          {mode === 'ai'
            ? 'AI tư vấn sản phẩm, giá, tồn kho & ship • Bấm "Chat với Shop" khi cần người thật'
            : 'Bạn đang chat trực tiếp với Người bán CIOs • Tin nhắn tự cập nhật'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Optional pinned product inquiry card */}
        {showProductBanner && initialProduct && (
          <View style={styles.pinnedProd}>
            <Image
              source={{ uri: getProductImage(initialProduct) }}
              style={styles.pinnedImg}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.pinnedLabel}>Đang hỏi về sản phẩm này:</Text>
              <Text style={styles.pinnedName} numberOfLines={1}>
                {initialProduct.name}
              </Text>
              <Text style={styles.pinnedPrice}>{formatCurrency(initialProduct.price)}</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setShowProductBanner(false);
                handleSend(`Tư vấn giúp mình sản phẩm "${initialProduct.name}" giá ${formatCurrency(initialProduct.price)}`);
              }}
              style={styles.pinnedSendBtn}
            >
              <Text style={styles.pinnedSendText}>Gửi hỏi</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && messages.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#0284c7" />
            <Text style={styles.loadingText}>Đang kết nối khung chat...</Text>
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
          >
            {messages.length === 0 && (
              <View style={styles.welcomeCard}>
                <View style={[styles.welcomeIcon, { backgroundColor: 'transparent', overflow: 'hidden' }]}>
                  <Image
                    source={require('../../assets/logo-cios.png')}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                  />
                </View>
                <Text style={styles.welcomeTitle}>Xin chào! Mình là Trợ lý AI CIOs Camera</Text>
                <Text style={styles.welcomeSub}>
                  Hỏi mình về camera Wifi/IP, đầu ghi, giá bán, bảo hành 24 tháng hoặc bấm{' '}
                  <Text style={{ fontWeight: '800', color: '#0c4a6e' }}>Gặp Shop</Text> để trò chuyện
                  trực tiếp với người bán!
                </Text>
              </View>
            )}

            {messages.map((msg, idx) => {
              const key = msg._id || `cm-${idx}`;
              if (msg.sender === 'system') {
                return (
                  <View key={key} style={styles.systemWrap}>
                    <Text style={styles.systemPill}>{msg.text}</Text>
                  </View>
                );
              }
              const isUser = msg.sender === 'user';
              return (
                <View key={key} style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowBot]}>
                  {!isUser && (
                    <View
                      style={[
                        styles.miniAvatar,
                        { backgroundColor: msg.sender === 'admin' ? '#0c4a6e' : '#0284c7' },
                      ]}
                    >
                      <Ionicons
                        name={msg.sender === 'admin' ? 'storefront' : 'sparkles'}
                        size={13}
                        color="#ffffff"
                      />
                    </View>
                  )}

                  <View style={styles.bubbleCol}>
                    {!isUser && (
                      <Text
                        style={[
                          styles.senderTag,
                          { color: msg.sender === 'admin' ? '#0c4a6e' : '#0284c7' },
                        ]}
                      >
                        {msg.sender === 'admin' ? 'Shop CIOs • Mall' : 'Trợ lý AI CIOs'}
                      </Text>
                    )}

                    <View
                      style={[
                        styles.bubble,
                        isUser
                          ? styles.bubbleUser
                          : msg.sender === 'admin'
                            ? styles.bubbleAdmin
                            : styles.bubbleAi,
                      ]}
                    >
                      <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>
                        {msg.text}
                      </Text>
                      {msg.createdAt && (
                        <Text style={[styles.timeText, isUser && styles.timeTextUser]}>
                          {formatTime(msg.createdAt)}
                        </Text>
                      )}
                    </View>

                    {Array.isArray(msg.products) && msg.products.length > 0 && (
                      <View style={styles.prodList}>
                        {msg.products.map((prod) => (
                          <TouchableOpacity
                            key={`${key}-${prod.id}`}
                            onPress={() => handleOpenProductCard(prod)}
                            activeOpacity={0.86}
                            style={styles.prodCard}
                          >
                            <Image
                              source={{ uri: resolveImageUrl(prod.image) }}
                              style={styles.prodImg}
                              contentFit="contain"
                              cachePolicy="memory-disk"
                            />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.prodName} numberOfLines={2}>
                                {prod.name}
                              </Text>
                              <View style={styles.prodMeta}>
                                <Text style={styles.prodPrice}>{formatCurrency(prod.price)}</Text>
                                <Text style={styles.prodCta}>Xem ngay →</Text>
                              </View>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              );
            })}

            {sending && (
              <View style={[styles.msgRow, styles.msgRowBot]}>
                <View style={[styles.miniAvatar, { backgroundColor: '#0284c7' }]}>
                  <Ionicons name="sparkles" size={13} color="#ffffff" />
                </View>
                <View style={[styles.bubble, styles.bubbleAi, styles.typingBubble]}>
                  <ActivityIndicator size="small" color="#0284c7" />
                  <Text style={styles.typingText}>
                    {mode === 'ai' ? 'Trợ lý AI đang trả lời...' : 'Đang gửi tới Shop...'}
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        )}

        {/* Quick prompt chips */}
        <View style={styles.chipsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {QUICK_PROMPTS.map((q) => (
              <TouchableOpacity
                key={q}
                disabled={sending}
                onPress={() => handleSend(q)}
                style={styles.chip}
              >
                <Text style={styles.chipText}>{q}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Bottom Composer */}
        <View style={styles.composer}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder={
              mode === 'ai'
                ? 'Hỏi AI về camera, giá, phí ship...'
                : 'Nhắn trực tiếp cho Người bán CIOs...'
            }
            placeholderTextColor="#94a3b8"
            style={styles.input}
            returnKeyType="send"
            onSubmitEditing={() => handleSend(inputText)}
          />
          <TouchableOpacity
            onPress={() => handleSend(inputText)}
            disabled={sending || !inputText.trim()}
            style={[styles.sendBtn, (!inputText.trim() || sending) && styles.sendBtnDisabled]}
          >
            <Ionicons name="send" size={17} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0c4a6e' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backBtn: { padding: 4 },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  onlineDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ade80',
    borderWidth: 2,
    borderColor: '#0c4a6e',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerTitle: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
  mallPill: {
    backgroundColor: '#38bdf8',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  mallPillText: { color: '#0c4a6e', fontSize: 9, fontWeight: '900' },
  headerSub: { color: '#bae6fd', fontSize: 11, fontWeight: '600', marginTop: 1 },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  modeBtnHuman: { backgroundColor: '#ffffff', borderColor: '#ffffff' },
  modeBtnText: { color: '#ffffff', fontSize: 11.5, fontWeight: '800' },
  modeBtnTextHuman: { color: '#0c4a6e' },
  modeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  modeBarAi: { backgroundColor: '#e0f2fe' },
  modeBarHuman: { backgroundColor: '#fef3c7' },
  modeBarText: { flex: 1, fontSize: 11, fontWeight: '700', color: '#0369a1' },
  body: { flex: 1, backgroundColor: '#f0f9ff' },
  pinnedProd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    margin: 10,
    marginBottom: 0,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  pinnedImg: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#f8fafc' },
  pinnedLabel: { fontSize: 10, color: '#64748b', fontWeight: '700' },
  pinnedName: { fontSize: 12.5, fontWeight: '800', color: '#0c4a6e' },
  pinnedPrice: { fontSize: 12.5, fontWeight: '900', color: '#e11d48' },
  pinnedSendBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pinnedSendText: { color: '#ffffff', fontSize: 11.5, fontWeight: '800' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  loadingText: { color: '#64748b', fontSize: 13.5, fontWeight: '600' },
  messagesContent: { padding: 12, gap: 10, paddingBottom: 18 },
  welcomeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  welcomeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  welcomeTitle: { fontSize: 14.5, fontWeight: '900', color: '#0c4a6e', textAlign: 'center' },
  welcomeSub: { fontSize: 12.5, lineHeight: 18, color: '#475569', textAlign: 'center' },
  systemWrap: { alignItems: 'center', marginVertical: 2 },
  systemPill: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    textAlign: 'center',
    overflow: 'hidden',
  },
  msgRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowBot: { justifyContent: 'flex-start' },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleCol: { maxWidth: '82%', gap: 5 },
  senderTag: { fontSize: 10.5, fontWeight: '800', marginLeft: 2 },
  bubble: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleUser: {
    backgroundColor: '#0284c7',
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderBottomLeftRadius: 4,
  },
  bubbleAdmin: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderLeftWidth: 3,
    borderLeftColor: '#0c4a6e',
    borderBottomLeftRadius: 4,
  },
  bubbleText: { fontSize: 13.5, lineHeight: 19.5, color: '#0f172a' },
  bubbleTextUser: { color: '#ffffff' },
  timeText: { fontSize: 10, color: '#94a3b8', textAlign: 'right', marginTop: 4 },
  timeTextUser: { color: '#e0f2fe' },
  prodList: { gap: 6 },
  prodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 12,
    padding: 8,
  },
  prodImg: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#f8fafc' },
  prodName: { fontSize: 12, fontWeight: '700', color: '#0c4a6e' },
  prodMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  prodPrice: { fontSize: 12.5, fontWeight: '900', color: '#e11d48' },
  prodCta: { fontSize: 11, fontWeight: '800', color: '#0284c7' },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { fontSize: 12.5, color: '#64748b', fontWeight: '600' },
  chipsBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e0f2fe',
    paddingVertical: 8,
  },
  chipsRow: { paddingHorizontal: 10, gap: 7 },
  chip: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipText: { fontSize: 11.5, fontWeight: '700', color: '#0369a1' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#bae6fd',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13.5,
    color: '#0f172a',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#94a3b8' },
});
