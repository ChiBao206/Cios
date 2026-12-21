"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, Lock } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import FloatingActions from "../components/FloatingActions";
import { clearWebAuthSession, fetchCurrentUser, withAuthHeaders } from "../lib/clientAuth";

export default function NotificationsPage() {
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCurrentUser().then((parsedUser) => {
      if (!active) return;
      if (parsedUser) {
        setUser(parsedUser);
        fetchNotifications(parsedUser.phone || "", parsedUser.username || "");
        localStorage.setItem("lastReadNotifs", Date.now().toString());
      } else {
        setIsLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem("camera_bn_cart");
    await clearWebAuthSession();
    window.location.href = "/";
  };

  const fetchNotifications = async (phone: string, username: string) => {
    setIsLoading(true);
    try {
      const [orderRes, supportRes] = await Promise.all([
        fetch("/api/orders", withAuthHeaders()).catch(() => ({ ok: false, json: () => [] })),
        fetch("/api/supports", withAuthHeaders()).catch(() => ({ ok: false, json: () => [] })),
      ]);

      const orders = orderRes.ok ? await orderRes.json() : [];
      const supports = supportRes.ok ? await supportRes.json() : [];

      const myOrders = Array.isArray(orders)
        ? orders.filter((o: any) => o.customer_phone === phone)
        : [];
      const mySupports = Array.isArray(supports)
        ? supports.filter((s: any) => s.customer === username || s.phone === phone)
        : [];

      const notifs: any[] = [];

      myOrders.forEach((o: any) => {
        notifs.push({
          id: `order_success_${o._id}`,
          icon: "fas fa-check-circle",
          color: "#34d399",
          title: "Đặt hàng thành công",
          message: `Đơn hàng #${String(o._id || o.id).slice(-6).toUpperCase()} trị giá ${Number(o.total_money).toLocaleString("vi-VN")}đ đã được ghi nhận.`,
          date: o.createdAt || new Date().toISOString(),
          link: "/profile",
        });

        if (o.status === "Đang giao hàng" || o.status === "Đã vận chuyển") {
          notifs.push({
            id: `order_shipping_${o._id}`,
            icon: "fas fa-truck",
            color: "#fbbf24",
            title: "Đơn hàng đang trung chuyển",
            message: `Kiện hàng #${String(o._id || o.id).slice(-6).toUpperCase()} đang trên đường giao đến bạn.`,
            date: o.updatedAt || o.createdAt,
            link: "/profile",
          });
        }
      });

      mySupports.forEach((s: any) => {
        if (s.status === "Đã trả lời" && s.admin_reply) {
          notifs.push({
            id: `support_reply_${s._id}`,
            icon: "fas fa-comment-dots",
            color: "#38bdf8",
            title: "Quản trị viên đã phản hồi",
            message: `"${s.admin_reply}"`,
            date: s.updatedAt || s.createdAt,
            link: "/profile",
          });
        }
      });

      notifs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setNotifications(notifs);
    } catch (error) {
      console.error("Lỗi lấy thông báo:", error);
    }
    setIsLoading(false);
  };

  return (
    <div className="vf-dark-page">
      <Header user={user} activePage="notifications" onLogout={handleLogout} />

      <main className="vf-pdp-section" style={{ flex: 1 }}>
        <div className="vf-container" style={{ maxWidth: "820px" }}>
          <div className="vf-pdp-sec-head">
            <span className="vf-eyebrow">CẬP NHẬT ĐƠN HÀNG &amp; HỖ TRỢ</span>
            <h1 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Bell size={24} color="#38bdf8" /> Thông báo của bạn
            </h1>
          </div>

          {!user && !isLoading && (
            <div className="vf-empty-box">
              <Lock size={42} color="#38bdf8" />
              <h3>Vui lòng đăng nhập để xem thông báo</h3>
              <p>Theo dõi tiến độ giao lắp đơn hàng và phản hồi kỹ thuật theo thời gian thực.</p>
              <div className="vf-empty-actions">
                <Link href="/login" className="vf-btn-solid">
                  <span>Đăng nhập</span>
                </Link>
                <Link href="/register" className="vf-btn-outline">
                  <span>Tạo tài khoản</span>
                </Link>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="vf-empty-reviews">Đang đồng bộ thông báo mới nhất...</div>
          )}

          {user && !isLoading && notifications.length === 0 && (
            <div className="vf-empty-box">
              <Bell size={40} color="#64748b" />
              <h3>Chưa có thông báo mới</h3>
              <p>Khi bạn đặt hàng hoặc gửi câu hỏi kỹ thuật, thông báo sẽ hiển thị tại đây.</p>
              <Link href="/" className="vf-btn-solid">
                <span>Khám phá thiết bị</span>
              </Link>
            </div>
          )}

          {user && !isLoading && notifications.length > 0 && (
            <div className="vf-notif-stack">
              {notifications.map((item) => (
                <Link href={item.link} key={item.id} className="vf-notif-item">
                  <div
                    className="vf-notif-icon"
                    style={{ color: item.color, borderColor: `${item.color}40` }}
                  >
                    <i className={item.icon} />
                  </div>
                  <div className="vf-notif-body">
                    <div className="vf-notif-head">
                      <strong>{item.title}</strong>
                      <span>
                        {new Date(item.date).toLocaleDateString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p>{item.message}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      <FloatingActions />
      <Footer />
    </div>
  );
}
