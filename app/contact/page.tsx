"use client";

import { useState, useEffect } from "react";
import { Clock, Mail, MapPin, PhoneCall, Send } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import FloatingActions from "../components/FloatingActions";
import { clearWebAuthSession, fetchCurrentUser } from "../lib/clientAuth";

export default function ContactPage() {
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", phone: "", issue: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCurrentUser().then((parsedUser) => {
      if (!active || !parsedUser) return;
      setUser(parsedUser);
      setFormData({
        name: parsedUser.username || "",
        phone: parsedUser.phone || "",
        issue: "",
      });
    });
    return () => { active = false; };
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem("camera_bn_cart");
    await clearWebAuthSession();
    window.location.href = "/";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.issue) {
      alert("Vui lòng điền đủ thông tin!");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/supports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: formData.name,
          phone: formData.phone,
          issue: formData.issue,
          status: "Chưa trả lời",
        }),
      });
      if (res.ok) {
        alert("Đã gửi yêu cầu liên hệ thành công! Quản trị viên sẽ phản hồi sớm nhất.");
        setFormData({ ...formData, issue: "" });
      }
    } catch {
      alert("Lỗi kết nối máy chủ!");
    }
    setIsSubmitting(false);
  };

  return (
    <div className="vf-dark-page">
      <Header user={user} activePage="contact" onLogout={handleLogout} />

      {/* HỆ THỐNG SHOWROOM & LIÊN HỆ (GIỐNG GIÂY 00:32.667 TRONG VIDEO) */}
      <main className="vf-pdp-section">
        <div className="vf-container">
          <div className="vf-pdp-sec-head">
            <span className="vf-eyebrow">HỆ THỐNG SHOWROOM &amp; KỸ THUẬT</span>
            <h1>Liên hệ &amp; Đặt lịch khảo sát</h1>
          </div>

          <div className="vf-showroom-grid">
            {/* Cột trái: Thông tin Showroom + Bản đồ */}
            <div className="vf-showroom-card">
              <h3>Showroom &amp; Trung tâm Bảo hành CIOs</h3>

              <div className="vf-showroom-rows">
                <div className="vf-srow">
                  <MapPin size={17} />
                  <div>
                    <span>ĐỊA CHỈ SHOWROOM</span>
                    <strong>12 Trịnh Đình Thảo, P. Hòa Thạnh, Q. Tân Phú, TP. Hồ Chí Minh</strong>
                  </div>
                </div>

                <div className="vf-srow">
                  <PhoneCall size={17} />
                  <div>
                    <span>HOTLINE KỸ THUẬT &amp; BẢO HÀNH</span>
                    <strong className="is-accent">0971.024.173</strong>
                  </div>
                </div>

                <div className="vf-srow">
                  <Clock size={17} />
                  <div>
                    <span>GIỜ MỞ CỬA</span>
                    <strong>08:00 – 21:00 (Tất cả các ngày trong tuần)</strong>
                  </div>
                </div>

                <div className="vf-srow">
                  <Mail size={17} />
                  <div>
                    <span>EMAIL HỖ TRỢ</span>
                    <strong>hotro@cios-camera.vn</strong>
                  </div>
                </div>
              </div>

              <div className="vf-showroom-map">
                <iframe
                  src="https://maps.google.com/maps?q=12%20Tr%E1%BB%8Bnh%20%C4%90%C3%ACnh%20Th%E1%BA%A3o%2C%20Ho%C3%A0%20Th%E1%BA%A1nh%2C%20T%C3%A2n%20Ph%C3%BA%2C%20H%E1%BB%93%20Ch%C3%AD%20Minh&t=&z=16&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                />
              </div>
            </div>

            {/* Cột phải: Form gửi tin nhắn / yêu cầu báo giá */}
            <div className="vf-showroom-card">
              <h3>Gửi yêu cầu tư vấn / Báo giá</h3>
              <p className="vf-showroom-sub">
                Chuyên viên kỹ thuật sẽ liên hệ lại trong 15 phút để tư vấn thiết bị và phương án thi công tối ưu nhất.
              </p>

              <form onSubmit={handleSubmit} className="vf-modal-form">
                <div className="vf-form-row-2">
                  <div>
                    <label>HỌ VÀ TÊN *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Nhập tên của bạn"
                    />
                  </div>
                  <div>
                    <label>SỐ ĐIỆN THOẠI *</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="Số điện thoại liên hệ"
                    />
                  </div>
                </div>

                <div>
                  <label>NỘI DUNG CẦN HỖ TRỢ *</label>
                  <textarea
                    required
                    rows={6}
                    value={formData.issue}
                    onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
                    placeholder="Mô tả nhu cầu của bạn (Ví dụ: Tư vấn lắp trọn bộ 4 camera ngoài trời cho nhà phố, cấu hình đầu ghi...)"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="vf-btn-solid"
                  style={{ width: "100%", padding: "14px 20px" }}
                >
                  <Send size={15} />
                  <span>{isSubmitting ? "Đang gửi yêu cầu..." : "Gửi yêu cầu ngay"}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <FloatingActions />
      <Footer />
    </div>
  );
}
