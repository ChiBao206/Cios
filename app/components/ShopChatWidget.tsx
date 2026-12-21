'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { withAuthHeaders } from '../lib/clientAuth';

interface ChatProductCard {
  id: string;
  name: string;
  price: number;
  old_price?: number;
  image?: string;
  sold?: number;
  quantity?: number;
}

interface ChatMessageItem {
  _id?: string;
  sender: 'user' | 'ai' | 'admin' | 'system';
  senderName?: string;
  text: string;
  products?: ChatProductCard[];
  createdAt?: string;
}

interface ChatConversationInfo {
  _id?: string;
  sessionKey?: string;
  mode?: 'ai' | 'human';
  unreadUser?: number;
}

const GUEST_KEY_STORAGE = 'cios_chat_guest_key';

const QUICK_PROMPTS = [
  'Camera Wifi dưới 1 triệu',
  'Camera ngoài trời bán chạy',
  'Phí ship & bảo hành 24T',
  'Gặp người bán tư vấn',
];

function getOrCreateGuestKey(): string {
  if (typeof window === 'undefined') return 'guest:ssr';
  try {
    const existing = window.localStorage.getItem(GUEST_KEY_STORAGE);
    if (existing) return existing;
    const next = `guest:${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem(GUEST_KEY_STORAGE, next);
    return next;
  } catch {
    return `guest:${Date.now().toString(36)}`;
  }
}

function readCurrentWebUser(): { id?: string; username?: string; phone?: string; email?: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('currentUser');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { _id?: string; id?: string; username?: string; phone?: string; email?: string };
    return {
      id: parsed._id || parsed.id,
      username: parsed.username,
      phone: parsed.phone,
      email: parsed.email,
    };
  } catch {
    return null;
  }
}

export default function ShopChatWidget() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'ai' | 'human'>('ai');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [sessionKey, setSessionKey] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const u = readCurrentWebUser();
    setSessionKey(u?.id ? `user:${u.id}` : getOrCreateGuestKey());
  }, []);

  useEffect(() => {
    const handleOpenChat = () => setOpen(true);
    window.addEventListener('cios-open-chat', handleOpenChat);
    return () => window.removeEventListener('cios-open-chat', handleOpenChat);
  }, []);

  const fetchChat = useCallback(
    async (markRead: boolean) => {
      if (!sessionKey) return;
      try {
        const res = await fetch(
          `/api/chat?sessionKey=${encodeURIComponent(sessionKey)}&markRead=${markRead ? '1' : '0'}`,
          withAuthHeaders({ cache: 'no-store' })
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          conversation?: ChatConversationInfo;
          messages?: ChatMessageItem[];
        };
        if (data.conversation?.mode) {
          setMode(data.conversation.mode);
        }
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
        setUnreadCount(markRead ? 0 : Number(data.conversation?.unreadUser || 0));
      } catch {
        // silent background poll failure
      }
    },
    [sessionKey]
  );

  useEffect(() => {
    if (!sessionKey) return;
    fetchChat(open);
  }, [sessionKey, open, fetchChat]);

  useEffect(() => {
    if (!sessionKey) return;
    const intervalMs = open ? (mode === 'human' ? 3000 : 12000) : 15000;
    const timer = window.setInterval(() => {
      fetchChat(open);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [sessionKey, open, mode, fetchChat]);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending || !sessionKey) return;

    setErrorText('');
    setInputText('');
    const optimisticUser: ChatMessageItem = {
      _id: `tmp-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const u = readCurrentWebUser();
      const res = await fetch(
        '/api/chat',
        withAuthHeaders({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send',
            sessionKey,
            text: trimmed,
            customerName: u?.username || 'Khách Web',
            customerPhone: u?.phone || '',
            customerEmail: u?.email || '',
          }),
        })
      );
      const data = (await res.json().catch(() => ({}))) as {
        conversation?: ChatConversationInfo;
        messages?: ChatMessageItem[];
        message?: string;
      };
      if (!res.ok) {
        setErrorText(data.message || 'Không thể gửi tin nhắn lúc này.');
        return;
      }
      if (data.conversation?.mode) setMode(data.conversation.mode);
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch {
      setErrorText('Mất kết nối mạng. Vui lòng thử lại sau.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleMode = async () => {
    if (switchingMode || !sessionKey) return;
    const nextMode = mode === 'ai' ? 'human' : 'ai';
    setSwitchingMode(true);
    setErrorText('');
    try {
      const u = readCurrentWebUser();
      const res = await fetch(
        '/api/chat',
        withAuthHeaders({
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionKey,
            mode: nextMode,
            customerName: u?.username || 'Khách Web',
            customerPhone: u?.phone || '',
          }),
        })
      );
      if (res.ok) {
        const data = (await res.json()) as {
          conversation?: ChatConversationInfo;
          messages?: ChatMessageItem[];
        };
        if (data.conversation?.mode) setMode(data.conversation.mode);
        if (Array.isArray(data.messages)) setMessages(data.messages);
      }
    } catch {
      setErrorText('Không thể đổi chế độ chat lúc này.');
    } finally {
      setSwitchingMode(false);
    }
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
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="float-pill chat-ai"
        aria-label="Mở Chatbox AI và Chat với Người bán"
        title="Trợ lý AI & Chat với Người bán CIOs Camera"
      >
        <span className="chat-ai-dot" aria-hidden="true" />
        <i className="fas fa-robot"></i>
        <span>Chat AI / Shop</span>
        {unreadCount > 0 && (
          <span className="chat-ai-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="cios-chat-backdrop"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              className="cios-chat-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Hộp thoại Chat CIOs Camera"
              onClick={(e) => e.stopPropagation()}
            >
          {/* Header */}
          <div className="cios-chat-header">
            <div className="cios-chat-header-left">
              <div className="cios-chat-avatar">
                <i className={mode === 'ai' ? 'fas fa-robot' : 'fas fa-store'}></i>
                <span className="cios-chat-online-dot" />
              </div>
              <div>
                <div className="cios-chat-title-row">
                  <strong>CIOs Camera</strong>
                  <span className="cios-chat-mall-tag">MALL</span>
                </div>
                <div className="cios-chat-sub">
                  {mode === 'ai'
                    ? 'Trợ lý AI trả lời tức thì 24/7'
                    : 'Đang kết nối Người bán CIOs'}
                </div>
              </div>
            </div>

            <div className="cios-chat-header-actions">
              <button
                type="button"
                disabled={switchingMode}
                onClick={handleToggleMode}
                className={`cios-chat-mode-btn ${mode === 'human' ? 'is-human' : ''}`}
                title={mode === 'ai' ? 'Chuyển sang chat với Người bán thật' : 'Bật lại Trợ lý AI tự động'}
              >
                <i className={mode === 'ai' ? 'fas fa-headset' : 'fas fa-robot'}></i>
                <span>{mode === 'ai' ? 'Chat với Shop' : 'Bật AI'}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cios-chat-close-btn"
                aria-label="Đóng khung chat"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>

          {/* Mode banner */}
          <div className={`cios-chat-mode-bar ${mode === 'human' ? 'human' : 'ai'}`}>
            {mode === 'ai' ? (
              <>
                <i className="fas fa-sparkles"></i>
                <span>AI tư vấn sản phẩm, giá, tồn kho & phí ship • Bấm &quot;Chat với Shop&quot; nếu cần người bán</span>
              </>
            ) : (
              <>
                <i className="fas fa-user-tie"></i>
                <span>Chế độ Chat trực tiếp với Người bán • Tin nhắn tự động cập nhật</span>
              </>
            )}
          </div>

          {/* Message Feed */}
          <div className="cios-chat-body">
            {messages.length === 0 && (
              <div className="cios-chat-welcome">
                  <div className="cios-chat-welcome-icon" style={{ background: 'transparent', padding: 0, overflow: 'hidden' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/logo-cios.png"
                      alt="CIOs Camera"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                    />
                  </div>
                <h4>Xin chào! Mình là Trợ lý AI CIOs Camera</h4>
                <p>
                  Hỏi mình về camera Wifi/IP, đầu ghi, giá bán, bảo hành 24 tháng hoặc bấm{' '}
                  <strong>Chat với Shop</strong> để chat trực tiếp với người bán nhé!
                </p>
              </div>
            )}

            {messages.map((msg, idx) => {
              const key = msg._id || `m-${idx}`;
              if (msg.sender === 'system') {
                return (
                  <div key={key} className="cios-chat-system">
                    <span>{msg.text}</span>
                  </div>
                );
              }
              const isUser = msg.sender === 'user';
              return (
                <div key={key} className={`cios-chat-row ${isUser ? 'user' : 'bot'}`}>
                  {!isUser && (
                    <div className={`cios-chat-mini-avatar ${msg.sender}`}>
                      <i className={msg.sender === 'admin' ? 'fas fa-store' : 'fas fa-robot'}></i>
                    </div>
                  )}
                  <div className="cios-chat-bubble-wrap">
                    {!isUser && (
                      <div className="cios-chat-sender-label">
                        {msg.sender === 'admin' ? (
                          <span className="tag-shop">🏪 Shop CIOs • Mall</span>
                        ) : (
                          <span className="tag-ai">✨ Trợ lý AI CIOs</span>
                        )}
                      </div>
                    )}
                    <div className={`cios-chat-bubble ${msg.sender}`}>
                      <div style={{ whiteSpace: 'pre-line' }}>{msg.text}</div>
                      {msg.createdAt && (
                        <div className="cios-chat-time">{formatTime(msg.createdAt)}</div>
                      )}
                    </div>

                    {Array.isArray(msg.products) && msg.products.length > 0 && (
                      <div className="cios-chat-products">
                        {msg.products.map((prod) => (
                          <Link
                            key={`${key}-${prod.id}`}
                            href={`/product/${prod.id}`}
                            className="cios-chat-prod-card"
                            onClick={() => setOpen(false)}
                          >
                            <img
                              src={prod.image || '/icons/icon-192x192.png'}
                              alt={prod.name}
                              className="cios-chat-prod-img"
                            />
                            <div className="cios-chat-prod-info">
                              <div className="cios-chat-prod-name">{prod.name}</div>
                              <div className="cios-chat-prod-meta">
                                <span className="cios-chat-prod-price">
                                  {Number(prod.price || 0).toLocaleString('vi-VN')} đ
                                </span>
                                <span className="cios-chat-prod-cta">Xem ngay →</span>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="cios-chat-row bot">
                <div className="cios-chat-mini-avatar ai">
                  <i className="fas fa-robot"></i>
                </div>
                <div className="cios-chat-bubble ai cios-chat-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {errorText && <div className="cios-chat-error">{errorText}</div>}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick prompt chips */}
          <div className="cios-chat-chips">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="cios-chat-chip"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input composer */}
          <form
            className="cios-chat-footer"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputText);
            }}
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                mode === 'ai'
                  ? 'Hỏi AI về camera, giá, phí ship...'
                  : 'Nhắn trực tiếp cho Người bán CIOs...'
              }
              disabled={sending}
              className="cios-chat-input"
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              className="cios-chat-send-btn"
              aria-label="Gửi tin nhắn"
            >
              <i className="fas fa-paper-plane"></i>
            </button>
          </form>
        </div>
          </>,
          document.body
        )}
    </>
  );
}
