"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight, MapPin, Play } from "lucide-react";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import FloatingActions from "@/app/components/FloatingActions";
import { clearWebAuthSession, fetchCurrentUser } from "@/app/lib/clientAuth";

const ProjectSlider = ({ images }: { images: string[] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const displayImages =
    images && images.length > 0
      ? images
      : ["/uploads/dongsgn1.JPG"];

  const nextSlide = () =>
    setCurrentIndex((prev) => (prev + 1) % displayImages.length);
  const prevSlide = () =>
    setCurrentIndex((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1));

  return (
    <div className="vf-proj-slider">
      <img
        src={displayImages[currentIndex]}
        alt="Hình ảnh dự án"
        onError={(e) => {
          e.currentTarget.src = "/uploads/dongsgn1.JPG";
        }}
      />
      {displayImages.length > 1 && (
        <>
          <button
            type="button"
            className="vf-proj-arrow prev"
            onClick={prevSlide}
            aria-label="Ảnh trước"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="vf-proj-arrow next"
            onClick={nextSlide}
            aria-label="Ảnh tiếp"
          >
            <ChevronRight size={18} />
          </button>
          <div className="vf-proj-dots">
            {displayImages.map((_, idx) => (
              <span
                key={idx}
                className={currentIndex === idx ? "is-active" : ""}
                onClick={() => setCurrentIndex(idx)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const CORE_VALUES = [
  { code: "01", title: "CHÍNH TRỰC", desc: "100% thiết bị phân phối chính hãng nguyên seal, báo giá gốc minh bạch." },
  { code: "02", title: "THẨM MỸ", desc: "Đi dây âm tường hoặc nẹp gen gọn gàng chuẩn tiêu chuẩn kiến trúc." },
  { code: "03", title: "TỐC ĐỘ", desc: "Khảo sát và hoàn thiện lắp đặt tận nơi chỉ trong 2 giờ tại TP.HCM." },
  { code: "04", title: "ĐỒNG HÀNH", desc: "Bảo hành 24 tháng 1 đổi 1, hỗ trợ kỹ thuật từ xa 24/7 trọn đời." },
];

export default function ProjectsPage() {
  const [user, setUser] = useState<any>(null);
  const [projectsData, setProjectsData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCurrentUser().then((parsedUser) => {
      if (active && parsedUser) setUser(parsedUser);
    });

    fetch(`/api/projects?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setProjectsData(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch(() => { if (active) setIsLoading(false); });

    return () => { active = false; };
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem("camera_bn_cart");
    await clearWebAuthSession();
    window.location.href = "/";
  };

  return (
    <div className="vf-dark-page">
      <Header user={user} activePage="projects" onLogout={handleLogout} />

      {/* 1. EDITORIAL BANNER (GIỐNG GIÂY 00:27.333 TRONG VIDEO) */}
      <section className="vf-about-hero">
        <div
          className="vf-about-hero-bg"
          style={{ backgroundImage: 'url("/uploads/kalbi1.JPG")' }}
        />
        <div className="vf-about-hero-overlay" />
        <div className="vf-container vf-about-hero-inner">
          <span className="vf-eyebrow">HỒ SƠ NĂNG LỰC &amp; CÔNG TRÌNH THỰC TẾ</span>
          <h1>CIOs CAMERA</h1>
          <p>
            Đối tác tư vấn, thiết kế và thi công hệ thống camera an ninh AI 4.0 &amp; hạ tầng mạng chuyên nghiệp cho hàng trăm doanh nghiệp, chuỗi cửa hàng và gia đình Việt.
          </p>
        </div>
      </section>

      {/* 2. VỀ CHÚNG TÔI & SHOWREEL VIDEO (GIỐNG GIÂY 00:28.667 – 00:30.000) */}
      <section className="vf-pdp-section">
        <div className="vf-container">
          <div className="vf-about-split">
            <div>
              <span className="vf-eyebrow">VỀ CHÚNG TÔI</span>
              <h2>Mang lại giải pháp an ninh bền vững cho người Việt</h2>
              <p>
                Showroom CIOs Camera tại 12 Trịnh Đình Thảo, Quận Tân Phú quy tụ đầy đủ các dòng camera AI thế hệ mới nhất từ Hikvision, Imou, Ezviz, Dahua, KBVision cùng đội ngũ kỹ thuật viên giàu kinh nghiệm thực chiến.
              </p>

              <div className="vf-about-kpis">
                <div>
                  <strong>520+</strong>
                  <span>Dự án nghiệm thu</span>
                </div>
                <div>
                  <strong>10+ Năm</strong>
                  <span>Kinh nghiệm thi công</span>
                </div>
                <div>
                  <strong>24 Tháng</strong>
                  <span>Bảo hành tận nơi</span>
                </div>
              </div>
            </div>

            <div className="vf-about-video-card">
              <div className="vf-about-video-tag">
                <Play size={12} /> VIDEO GIỚI THIỆU CÔNG TY
              </div>
              <video
                src="/uploads/video-cong-ty.mp4"
                controls
                autoPlay
                muted
                loop
                playsInline
              />
            </div>
          </div>

          <div className="vf-values-grid">
            {CORE_VALUES.map((v) => (
              <div className="vf-value-card" key={v.code}>
                <span className="vf-value-watermark">{v.code}</span>
                <strong>{v.title}</strong>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. DANH SÁCH DỰ ÁN ĐÃ THI CÔNG */}
      <section className="vf-pdp-section vf-pdp-alt-bg">
        <div className="vf-container">
          <div className="vf-pdp-sec-head vf-head-between">
            <div>
              <span className="vf-eyebrow">CÔNG TRÌNH TIÊU BIỂU</span>
              <h2>Dự án đã triển khai thực tế</h2>
            </div>
            <Link href="/contact" className="vf-btn-solid">
              <span>Nhận báo giá dự án</span>
            </Link>
          </div>

          {isLoading ? (
            <div className="vf-empty-reviews">Đang tải hồ sơ dự án...</div>
          ) : projectsData.length === 0 ? (
            <div className="vf-empty-reviews">Chưa có dự án nào được đăng tải.</div>
          ) : (
            <div className="vf-projects-stack">
              {projectsData.map((project, index) => (
                <div
                  key={project._id || index}
                  className={`vf-project-showcase-row ${index % 2 === 1 ? "is-reversed" : ""}`}
                >
                  <div className="vf-project-col-media">
                    <ProjectSlider images={project.images} />
                  </div>

                  <div className="vf-project-col-copy">
                    <span className="vf-eyebrow">
                      <MapPin size={12} /> CÔNG TRÌNH NGHIỆM THU #{index + 1}
                    </span>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>

                    {Array.isArray(project.details) && project.details.length > 0 && (
                      <ul className="vf-project-points">
                        {project.details.map((detail: string, idx: number) => (
                          <li key={idx}>
                            <CheckCircle2 size={15} />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <FloatingActions />
      <Footer />
    </div>
  );
}
