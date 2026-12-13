'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { withAuthHeaders } from '../lib/clientAuth';

interface ChatProductCard {
  id: string;
  name: string;
  price: number;
  image?: string;
}

interface AdminChatMessage {
  _id?: string;
  sender: 'user' | 'ai' | 'admin' | 'system';
  senderName?: string;
  text: string;
  products?: ChatProductCard[];
  createdAt?: string;
}

export interface AdminChatConversation {
  _id: string;
  sessionKey: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  mode: 'ai' | 'human';
  lastMessage?: string;
  lastSender?: string;
  unreadAdmin?: number;
  lastMessageAt?: string;
}

interface AdminChatInboxProps {
  onUnreadChange?: (count: number) => void;
}

export default function AdminChatInbox({ onUnreadChange }: AdminChatInboxProps) {
  const [conversations, setConversations] = useState<AdminChatConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeConv, setActiveConv] = useState<AdminChatConversation | null>(null);
  const [messages, setMessages] = useState<AdminChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);

  const fetchList = useCallback(async () => {
    try {
      const res = await fetch('/api/chat?scope=admin', withAuthHeaders({ cache: 'no-store' }));
      if (!res.ok) return;
      const data = (await res.json()) as {
        conversations?: AdminChatConversation[];
        totalUnread?: number;
      };
      const list = Array.isArray(data.conversations) ? data.conversations : [];
      setConversations(list);
      onUnreadChange?.(Number(data.totalUnread || 0));
    } finally {
      setLoadingList(false);
    }
  }, [onUnreadChange]);

  const fetchDetail = useCallback(async (convId: string) => {
    try {
      const res = await fetch(
        `/api/chat?scope=admin&conversationId=${encodeURIComponent(convId)}`,
        withAuthHeaders({ cache: 'no-store' })
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        conversation?: AdminChatConversation;
        messages?: AdminChatMessage[];
      };
      if (data.conversation) setActiveConv(data.conversation);
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch {
      // ignore transient poll error
    }
  }, []);

  useEffect(() => {
    fetchList();
    const timer = window.setInterval(() => {
      fetchList();
      if (selectedId) fetchDetail(selectedId);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [fetchList, fetchDetail, selectedId]);

  useEffect(() => {
    if (selectedId) {
      fetchDetail(selectedId).then(() => fetchList());
    }
  }, [selectedId, fetchDetail, fetchList]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(
        '/api/chat',
        withAuthHeaders({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'admin_reply',
            conversationId: selectedId,
            text: replyText.trim(),
          }),
        })
      );
      if (res.ok) {
        const data = (await res.json()) as {
          conversation?: AdminChatConversation;
          messages?: AdminChatMessage[];
        };
        if (data.conversation) setActiveConv(data.conversation);
        if (Array.isArray(data.messages)) setMessages(data.messages);
        setReplyText('');
        fetchList();
      }
    } finally {
      setSending(false);
    }
  };

  const handleToggleMode = async () => {
    if (!activeConv) return;
    const nextMode = activeConv.mode === 'ai' ? 'human' : 'ai';
    const res = await fetch(
      '/api/chat',
      withAuthHeaders({
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConv._id,
          mode: nextMode,
        }),
      })
    );
    if (res.ok) {
      const data = (await res.json()) as {
        conversation?: AdminChatConversation;
        messages?: AdminChatMessage[];
      };
      if (data.conversation) setActiveConv(data.conversation);
      if (Array.isArray(data.messages)) setMessages(data.messages);
      fetchList();
    }
  };

  return (
    <div className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="support-box-container" style={{ minHeight: '620px' }}>
        {/* Left column: customer rooms */}
        <div className="support-list-col">
          <div
            style={{
              padding: '15px 18px',
              background: '#0c4a6e',
              color: 'white',
              fontWeight: 800,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>
              <i className="fas fa-comments"></i> Chat AI &amp; Khách ({conversations.length})
            </span>
            <button
              type="button"
              onClick={fetchList}
              style={{
                background: 'rgba(255,255,255,0.16)',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: '5px 9px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              <i className="fas fa-sync-alt"></i>
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {loadingList ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                Đang tải hội thoại...
              </div>
            ) : conversations.length === 0 ? (
              <div style={{ padding: '28px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>
                Chưa có khách nào nhắn tin vào Chatbox AI.
              </div>
            ) : (
              conversations.map((c) => {
                const isSelected = selectedId === c._id;
                const hasUnread = Number(c.unreadAdmin || 0) > 0;
                return (
                  <div
                    key={c._id}
                    onClick={() => setSelectedId(c._id)}
                    style={{
                      padding: '14px 16px',
                      borderBottom: '1px solid #e2e8f0',
                      cursor: 'pointer',
                      background: isSelected ? '#e0f2fe' : hasUnread ? '#f0f9ff' : '#ffffff',
                      borderLeft: hasUnread ? '4px solid #ef4444' : isSelected ? '4px solid #0284c7' : '4px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ color: '#0c4a6e', fontSize: '14px' }}>
                        {c.customerName || 'Khách hàng'}
                      </strong>
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '2px 7px',
                          borderRadius: '999px',
                          background: c.mode === 'human' ? '#fef2f2' : '#e0f2fe',
                          color: c.mode === 'human' ? '#dc2626' : '#0284c7',
                        }}
                      >
                        {c.mode === 'human' ? 'Cần Shop' : 'AI trực'}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: '6px',
                        gap: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12.5px',
                          color: '#475569',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontWeight: hasUnread ? 700 : 400,
                        }}
                      >
                        {c.lastMessage || 'Bắt đầu hội thoại'}
                      </span>
                      {hasUnread && (
                        <span
                          style={{
                            background: '#ef4444',
                            color: '#fff',
                            fontSize: '11px',
                            fontWeight: 800,
                            minWidth: '20px',
                            height: '20px',
                            borderRadius: '10px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0 6px',
                          }}
                        >
                          {c.unreadAdmin}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right column: live Shopee Seller chat thread */}
        <div className="support-chat-col">
          {!activeConv ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                color: '#94a3b8',
                padding: '24px',
              }}
            >
              <i className="fas fa-robot" style={{ fontSize: '48px', color: '#bae6fd', marginBottom: '12px' }}></i>
              <h3 style={{ margin: 0, color: '#0c4a6e', fontSize: '16px' }}>
                Chọn một cuộc trò chuyện để xem hoặc trả lời khách
              </h3>
              <p style={{ fontSize: '13px', marginTop: '6px' }}>
                Khi bạn gửi tin nhắn, AI sẽ tự động nhường quyền lại cho Người bán.
              </p>
            </div>
          ) : (
            <>
              <div
                style={{
                  padding: '12px 18px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  background: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: '#0284c7',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                    }}
                  >
                    {(activeConv.customerName || 'K').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, color: '#0c4a6e', fontSize: '15px' }}>
                      {activeConv.customerName || 'Khách hàng'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      {activeConv.customerPhone || activeConv.customerEmail || activeConv.sessionKey}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleMode}
                  style={{
                    border: 'none',
                    borderRadius: '999px',
                    padding: '7px 14px',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: activeConv.mode === 'ai' ? '#0c4a6e' : '#0284c7',
                    color: '#ffffff',
                  }}
                >
                  <i className={activeConv.mode === 'ai' ? 'fas fa-user-tie' : 'fas fa-robot'}></i>{' '}
                  {activeConv.mode === 'ai' ? 'Tiếp nhận (Tắt AI)' : 'Bật lại AI tự động'}
                </button>
              </div>

              <div
                style={{
                  flex: 1,
                  padding: '18px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  background: '#f0f9ff',
                }}
              >
                {messages.map((m, idx) => {
                  const key = m._id || `am-${idx}`;
                  if (m.sender === 'system') {
                    return (
                      <div key={key} style={{ textAlign: 'center', fontSize: '11.5px', color: '#64748b' }}>
                        <span style={{ background: '#e0f2fe', padding: '4px 12px', borderRadius: '999px' }}>
                          {m.text}
                        </span>
                      </div>
                    );
                  }
                  const isShopSide = m.sender === 'admin' || m.sender === 'ai';
                  return (
                    <div
                      key={key}
                      style={{
                        alignSelf: isShopSide ? 'flex-end' : 'flex-start',
                        maxWidth: '78%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isShopSide ? 'flex-end' : 'flex-start',
                        gap: '4px',
                      }}
                    >
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b' }}>
                        {m.sender === 'admin'
                          ? '🏪 Shop CIOs (Bạn)'
                          : m.sender === 'ai'
                            ? '✨ Trợ lý AI CIOs'
                            : `👤 ${activeConv.customerName || 'Khách'}`}
                      </span>
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: '14px',
                          fontSize: '13.5px',
                          lineHeight: 1.5,
                          whiteSpace: 'pre-line',
                          background:
                            m.sender === 'admin'
                              ? '#0284c7'
                              : m.sender === 'ai'
                                ? '#e0f2fe'
                                : '#ffffff',
                          color: m.sender === 'admin' ? '#ffffff' : '#0f172a',
                          border: m.sender === 'admin' ? 'none' : '1px solid #bae6fd',
                        }}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={handleSendReply}
                style={{
                  padding: '14px',
                  background: '#ffffff',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  gap: '10px',
                }}
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Nhập câu trả lời trực tiếp cho khách hàng..."
                  style={{
                    flex: 1,
                    padding: '11px 16px',
                    borderRadius: '999px',
                    border: '1px solid #bae6fd',
                    outline: 'none',
                    fontSize: '13.5px',
                  }}
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  style={{
                    background: '#0284c7',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '0 20px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <i className="fas fa-paper-plane"></i> Gửi
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
