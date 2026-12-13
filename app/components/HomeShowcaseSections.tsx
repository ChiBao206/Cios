"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AndroidApkLink from "./AndroidApkLink";

interface HomeShowcaseSectionsProps {
  onSelectCategorySearch?: (keyword: string) => void;
}

const SOLUTIONS = [
  {
    id: "home",
    icon: "fa-home",
    badge: "Phổ biến nhất",
    title: "Nhà Phố & Căn Hộ",
    subtitle: "Bảo vệ tổ ấm 24/7 chỉ từ 1 chạm điện thoại",
    priceFrom: "Từ 520.000 đ",
    keyword: "Wifi",
    highlights: [
      "Xoay 360° toàn cảnh, theo dõi chuyển động tự động",
      "Đàm thoại 2 chiều trò chuyện với người thân, trẻ nhỏ",
      "Báo động còi hú & đèn chớp khi có người lạ đột nhập",
    ],
  },
  {
    id: "shop",
    icon: "fa-store",
    badge: "Tiết kiệm chi phí",
    title: "Cửa Hàng & Quán Cafe",
    subtitle: "Quản lý thu ngân, nhân viên và khách hàng từ xa",
    priceFrom: "Từ 1.490.000 đ",
    keyword: "Imou",
    highlights: [
      "Góc rộng 130° bao quát trọn quầy thu ngân & lối vào",
      "Ghi âm rõ nét, lưu trữ liên tục 15 - 30 ngày",
      "Phân quyền xem cùng lúc trên nhiều điện thoại & PC",
    ],
  },
  {
    id: "factory",
    icon: "fa-warehouse",
    badge: "Siêu bền IP67",
    title: "Kho Xưởng & Bãi Xe",
    subtitle: "Chịu mưa nắng khắc nghiệt, tầm nhìn đêm 40m",
    priceFrom: "Từ 2.950.000 đ",
    keyword: "Hikvision",
    highlights: [
      "Vỏ hợp kim chống nước bụi IP67, chống ngược sáng WDR",
      "Nhận diện biển số xe & khoanh vùng hàng rào ảo AI",
      "Đầu ghi hình tập trung hoạt động ổn định 24/24",
    ],
  },
  {
    id: "office",
    icon: "fa-city",
    badge: "Giải pháp doanh nghiệp",
    title: "Văn Phòng & Tòa Nhà",
    subtitle: "Hạ tầng mạng Wifi + Camera đồng bộ chuyên nghiệp",
    priceFrom: "Báo giá trọn gói",
    keyword: "Đầu ghi",
    highlights: [
      "Thiết kế sơ đồ đi dây âm tường chuẩn thẩm mỹ 100%",
      "Hệ thống Switch PoE, Router chịu tải cao không giật lag",
      "Xuất hóa đơn VAT, hợp đồng bảo trì định kỳ tận nơi",
    ],
  },
];

const AI_TECH_TABS = [
  {
    id: "ai-detect",
    icon: "fa-user-shield",
    label: "AI Nhận Diện Người",
    title: "Phân biệt chuẩn xác Con Người & Phương Tiện bằng Deep Learning",
    desc: "Thuật toán AI thế hệ 4.0 tự động lọc bỏ 99% cảnh báo giả từ mưa gió, lá rơi hay thú cưng — chỉ gửi thông báo kèm ảnh chụp tức thì khi phát hiện người lạ xâm nhập vùng cấm.",
    metrics: [
      { value: "99.6%", label: "Độ chính xác AI" },
      { value: "< 0.3s", label: "Tốc độ cảnh báo" },
      { value: "360°", label: "Tự động bám theo" },
    ],
  },
  {
    id: "night-color",
    icon: "fa-moon",
    label: "Có Màu Ban Đêm 4K",
    title: "Cảm biến Starlight 4K — Ban đêm sáng rõ chân thực như ban ngày",
    desc: "Trang bị khẩu độ lớn F1.0 kết hợp đèn trợ sáng thông minh Warm-LED giúp ghi lại rõ từng chi tiết biển số, màu áo và khuôn mặt ngay cả trong điều kiện thiếu sáng hoàn toàn.",
    metrics: [
      { value: "4K UHD", label: "Độ nét siêu thực" },
      { value: "30 - 40m", label: "Tầm nhìn đêm màu" },
      { value: "WDR 120dB", label: "Chống ngược sáng" },
    ],
  },
  {
    id: "remote-app",
    icon: "fa-mobile-alt",
    label: "Xem Mọi Lúc Mọi Nơi",
    title: "Đồng bộ App Điện Thoại, Máy Tính & Trợ Lý AI CIOs 24/7",
    desc: "Quản lý hàng chục camera tại nhiều chi nhánh ngay trên một màn hình điện thoại mượt mà. Tua lại lịch sử thông minh theo mốc sự kiện, tải video bằng chứng chỉ với 1 chạm.",
    metrics: [
      { value: "iOS / Android", label: "Đa nền tảng" },
      { value: "AES-256", label: "Mã hóa dữ liệu" },
      { value: "24/7", label: "Hỗ trợ kỹ thuật" },
    ],
  },
];

const FEATURED_PROJECTS = [
  {
    title: "Hệ Thống An Ninh Khu Đô Thị Đông Sài Gòn",
    category: "Biệt thự & Khu dân cư",
    location: "TP. Thủ Đức, TP.HCM",
    scale: "24 Camera IP 4K + Đầu ghi NVR",
    image: "/uploads/dongsgn1.JPG",
  },
  {
    title: "Chuỗi Nhà Hàng Nướng Kalbi BBQ",
    category: "Nhà hàng • F&B",
    location: "Quận Tân Phú, TP.HCM",
    scale: "16 Camera góc rộng + Wifi Mesh",
    image: "/uploads/kalbi1.JPG",
  },
  {
    title: "Trung Tâm Logistics OOCL Việt Nam",
    category: "Kho vận • Doanh nghiệp",
    location: "TP. Hồ Chí Minh",
    scale: "32 Camera IP67 + Hạ tầng quang",
    image: "/uploads/oocl1.JPG",
  },
  {
    title: "Hệ Thống Giám Sát & Mạng Photobooth",
    category: "Chuỗi cửa hàng tự động",
    location: "Quận 1 & Quận 10, TP.HCM",
    scale: "Camera AI thu âm + Router 4G dự phòng",
    image: "/uploads/photobooth2.JPG",
  },
];

const INSTALL_STEPS = [
  {
    step: "01",
    icon: "fa-comments",
    title: "Khảo Sát & Tư Vấn Miễn Phí",
    desc: "Kỹ thuật viên tiếp nhận nhu cầu qua Hotline/Chat AI hoặc đến tận công trình khảo sát góc lắp tối ưu nhất.",
  },
  {
    step: "02",
    icon: "fa-file-invoice-dollar",
    title: "Thiết Kế Sơ Đồ & Báo Giá Gốc",
    desc: "Lên phương án thiết bị chính hãng, báo giá trọn gói minh bạch không phát sinh chi phí ẩn.",
  },
  {
    step: "03",
    icon: "fa-tools",
    title: "Thi Công Thẩm Mỹ Trong 2H",
    desc: "Đi dây gọn gàng trong nẹp/ống gen thẩm mỹ, căn chỉnh góc quay chuẩn xác không điểm mù.",
  },
  {
    step: "04",
    icon: "fa-award",
    title: "Bàn Giao & Bảo Hành 24 Tháng",
    desc: "Cài đặt ứng dụng xem từ xa, hướng dẫn sử dụng chi tiết và kích hoạt bảo hành 1 đổi 1 tận nơi.",
  },
];

const TESTIMONIALS = [
  {
    name: "Anh Minh Quân",
    role: "Chủ chuỗi Cafe & Bakery — Q. Tân Phú",
    rating: 5,
    comment:
      "Đội ngũ kỹ thuật CIOs đến khảo sát cực nhanh, đi dây giấu trần rất đẹp. Hình ảnh camera Imou ban đêm sáng rõ như ban ngày, mở điện thoại xem 3 chi nhánh mượt không độ trễ.",
    projectTag: "Lắp trọn bộ 12 Camera",
  },
  {
    name: "Chị Thanh Trúc",
    role: "Gia đình căn hộ chung cư — Q. Bình Thạnh",
    rating: 5,
    comment:
      "Mình mua 2 camera Wifi xoay 360 để trông bé ở nhà. Chat AI trên web tư vấn rất đúng nhu cầu, giao hàng và lắp trong 2 tiếng, thanh toán VietQR nhanh gọn.",
    projectTag: "Camera Wifi Gia Đình",
  },
  {
    name: "Anh Hoàng Nam",
    role: "Giám đốc Kho vận — KCN Tân Bình",
    rating: 5,
    comment:
      "Hệ thống 24 mắt Hikvision ngoài trời hoạt động bền bỉ suốt mùa mưa. Tính năng AI báo người xâm nhập ban đêm cực chuẩn, có hóa đơn VAT và hỗ trợ kỹ thuật 24/7 rất yên tâm.",
    projectTag: "Hệ thống Kho Xưởng IP67",
  },
];

export default function HomeShowcaseSections({
  onSelectCategorySearch,
}: HomeShowcaseSectionsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeTech, setActiveTech] = useState(AI_TECH_TABS[0].id);
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Scroll Reveal 3D mượt mà
  useEffect(() => {
    const container = rootRef.current;
    if (!container) return;

    const revealItems = Array.from(
      container.querySelectorAll<HTMLElement>("[data-reveal-3d]")
    );

    if (typeof IntersectionObserver === "undefined") {
      revealItems.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach((el) => observer.observe(el));

    // Safety fallback để không bao giờ bị ẩn trên màn hình nhỏ
    const fallbackTimer = setTimeout(() => {
      revealItems.forEach((el) => el.classList.add("is-visible"));
    }, 1800);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, []);

  const currentTech =
    AI_TECH_TABS.find((t) => t.id === activeTech) || AI_TECH_TABS[0];

  const toggleVideoMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isVideoMuted;
    videoRef.current.muted = nextMuted;
    setIsVideoMuted(nextMuted);
  };

  return (
    <div ref={rootRef} className="home-showcase-wrapper">
      {/* 1. GIẢI PHÁP AN NINH CHUYÊN BIỆT THEO KHÔNG GIAN */}
      <section className="showcase-section" data-reveal-3d>
        <div className="showcase-container">
          <div className="showcase-heading-center">
            <span className="showcase-eyebrow">
              <i className="fas fa-layer-group"></i> GIẢI PHÁP TRỌN GÓI 3D
            </span>
            <h2 className="showcase-title">
              Thiết Kế Hệ Thống Giám Sát <span>Chuẩn Từng Không Gian</span>
            </h2>
            <p className="showcase-subtitle">
              Chọn đúng gói giải pháp phù hợp với nhu cầu thực tế — tối ưu góc nhìn, tiết kiệm chi phí đầu tư và đảm bảo thẩm mỹ tuyệt đối.
            </p>
          </div>

          <div className="solutions-3d-grid">
            {SOLUTIONS.map((sol, idx) => (
              <div
                className="solution-card-3d"
                key={sol.id}
                style={{ transitionDelay: `${idx * 70}ms` }}
              >
                <div className="solution-card-glow"></div>
                <div className="solution-card-top">
                  <div className="solution-icon-3d">
                    <i className={`fas ${sol.icon}`}></i>
                  </div>
                  <span className="solution-badge-pill">{sol.badge}</span>
                </div>

                <h3>{sol.title}</h3>
                <p className="solution-subtitle">{sol.subtitle}</p>

                <ul className="solution-points">
                  {sol.highlights.map((item) => (
                    <li key={item}>
                      <i className="fas fa-check-circle"></i>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="solution-card-footer">
                  <div className="solution-price">
                    <span>Chi phí tham khảo</span>
                    <strong>{sol.priceFrom}</strong>
                  </div>
                  <button
                    type="button"
                    className="solution-cta-btn"
                    onClick={() => {
                      if (onSelectCategorySearch) {
                        onSelectCategorySearch(sol.keyword);
                      }
                    }}
                  >
                    <span>Xem thiết bị</span>
                    <i className="fas fa-arrow-right"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. TRUNG TÂM CÔNG NGHỆ AI 4.0 + VIDEO GIỚI THIỆU CIOs */}
      <section className="showcase-section showcase-ocean-band" data-reveal-3d>
        <div className="showcase-ocean-pattern" aria-hidden="true"></div>
        <div className="showcase-container">
          <div className="ai-cinema-grid">
            {/* Bên trái: Video giới thiệu 3D Glass Frame */}
            <div className="cinema-3d-frame">
              <div className="cinema-frame-header">
                <div className="cinema-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <div className="cinema-title-pill">
                  <span className="live-dot-green"></span>
                  CIOs CAMERA • SHOWREEL CÔNG TY
                </div>
                <button
                  type="button"
                  className="cinema-mute-btn"
                  onClick={toggleVideoMute}
                  title={isVideoMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                >
                  <i className={`fas ${isVideoMuted ? "fa-volume-mute" : "fa-volume-up"}`}></i>
                </button>
              </div>

              <div className="cinema-video-box">
                <video
                  ref={videoRef}
                  src="/uploads/video-cong-ty.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                />
              </div>

              <div className="cinema-bottom-strip">
                <div>
                  <i className="fas fa-check-double"></i> Đội ngũ kỹ thuật 10+ năm kinh nghiệm
                </div>
                <Link href="/projects" className="cinema-link-more">
                  Hồ sơ năng lực <i className="fas fa-arrow-right"></i>
                </Link>
              </div>
            </div>

            {/* Bên phải: Công nghệ lõi tương tác */}
            <div className="ai-tech-panel">
              <span className="showcase-eyebrow eyebrow-light">
                <i className="fas fa-microchip"></i> CÔNG NGHỆ ĐỘT PHÁ
              </span>
              <h2 className="ai-tech-heading">
                Trải Nghiệm Công Nghệ An Ninh AI Chuẩn Flagship
              </h2>

              <div className="ai-tech-tabs" role="tablist">
                {AI_TECH_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTech === tab.id}
                    className={`ai-tech-tab ${activeTech === tab.id ? "active" : ""}`}
                    onClick={() => setActiveTech(tab.id)}
                  >
                    <i className={`fas ${tab.icon}`}></i>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="ai-tech-card" key={currentTech.id}>
                <h3>{currentTech.title}</h3>
                <p>{currentTech.desc}</p>

                <div className="ai-tech-metrics">
                  {currentTech.metrics.map((m) => (
                    <div className="ai-metric-box" key={m.label}>
                      <strong>{m.value}</strong>
                      <span>{m.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ai-tech-actions">
                <Link href="/contact" className="btn-hero-primary btn-3d-shine">
                  <i className="fas fa-calendar-check"></i> Đặt Lịch Khảo Sát Tận Nơi
                </Link>
                <a href="tel:0971024173" className="btn-hero-secondary">
                  <i className="fas fa-phone-alt"></i> 0971.024.173
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DỰ ÁN THI CÔNG THỰC TẾ TIÊU BIỂU */}
      <section className="showcase-section" data-reveal-3d>
        <div className="showcase-container">
          <div className="showcase-header-split">
            <div>
              <span className="showcase-eyebrow">
                <i className="fas fa-hard-hat"></i> CÔNG TRÌNH THỰC TẾ
              </span>
              <h2 className="showcase-title">
                Dự Án Tiêu Biểu <span>Đã Triển Khai</span>
              </h2>
            </div>
            <Link href="/projects" className="btn-outline-ocean">
              <span>Xem tất cả dự án</span>
              <i className="fas fa-arrow-right"></i>
            </Link>
          </div>

          <div className="projects-3d-grid">
            {FEATURED_PROJECTS.map((proj, idx) => (
              <Link
                href="/projects"
                key={proj.title}
                className="project-card-3d"
                style={{ transitionDelay: `${idx * 70}ms` }}
              >
                <div className="project-img-box">
                  <img src={proj.image} alt={proj.title} loading="lazy" />
                  <div className="project-img-overlay"></div>
                  <span className="project-cat-badge">{proj.category}</span>
                  <span className="project-done-badge">
                    <i className="fas fa-check-circle"></i> Đã nghiệm thu
                  </span>
                </div>
                <div className="project-body-3d">
                  <h3>{proj.title}</h3>
                  <div className="project-meta-row">
                    <span>
                      <i className="fas fa-map-marker-alt"></i> {proj.location}
                    </span>
                  </div>
                  <div className="project-scale-pill">
                    <i className="fas fa-video"></i> {proj.scale}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. QUY TRÌNH LẮP ĐẶT 4 BƯỚC CHUYÊN NGHIỆP */}
      <section className="showcase-section showcase-soft-band" data-reveal-3d>
        <div className="showcase-container">
          <div className="showcase-heading-center">
            <span className="showcase-eyebrow">
              <i className="fas fa-route"></i> QUY TRÌNH 5 SAO
            </span>
            <h2 className="showcase-title">
              Lắp Đặt Nhanh Gọn Chỉ Với <span>4 Bước Chuyên Nghiệp</span>
            </h2>
          </div>

          <div className="process-3d-grid">
            {INSTALL_STEPS.map((item) => (
              <div className="process-card-3d" key={item.step}>
                <div className="process-step-num">{item.step}</div>
                <div className="process-icon-orb">
                  <i className={`fas ${item.icon}`}></i>
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. KHÁCH HÀNG NÓI GÌ VỀ CIOs CAMERA */}
      <section className="showcase-section" data-reveal-3d>
        <div className="showcase-container">
          <div className="showcase-heading-center">
            <span className="showcase-eyebrow">
              <i className="fas fa-star"></i> ĐÁNH GIÁ 4.9 / 5.0 TỪ 2.400+ KHÁCH HÀNG
            </span>
            <h2 className="showcase-title">
              Niềm Tin Từ <span>Khách Hàng & Doanh Nghiệp</span>
            </h2>
          </div>

          <div className="testimonials-3d-grid">
            {TESTIMONIALS.map((review) => (
              <div className="testimonial-card-3d" key={review.name}>
                <div className="testimonial-top">
                  <div className="testimonial-stars" aria-label={`${review.rating} sao`}>
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <i key={i} className="fas fa-star"></i>
                    ))}
                  </div>
                  <span className="testimonial-tag">{review.projectTag}</span>
                </div>
                <p className="testimonial-quote">&ldquo;{review.comment}&rdquo;</p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">
                    {review.name.split(" ").pop()?.charAt(0) || "C"}
                  </div>
                  <div>
                    <strong>{review.name}</strong>
                    <span>{review.role}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BANNER QUẢNG BÁ CTA 3D CUỐI TRANG */}
      <section className="showcase-section showcase-cta-section" data-reveal-3d>
        <div className="showcase-container">
          <div className="cta-3d-banner">
            <div className="cta-3d-orb cta-3d-orb-a" aria-hidden="true"></div>
            <div className="cta-3d-orb cta-3d-orb-b" aria-hidden="true"></div>

            <div className="cta-3d-content">
              <div className="cta-brand-chip">
                <img src="/logo-cios.png" alt="CIOs Camera" />
                <span>ƯU ĐÃI KHẢO SÁT & LẮP ĐẶT HÔM NAY</span>
              </div>
              <h2>
                Sẵn Sàng Nâng Cấp Hệ Thống An Ninh Cho Ngôi Nhà & Doanh Nghiệp Của Bạn?
              </h2>
              <p>
                Miễn phí khảo sát tận nơi tại TP.HCM, tặng kèm gói cấu hình xem từ xa trên điện thoại, bảo hành chính hãng 24 tháng 1 đổi 1.
              </p>
              <div className="cta-3d-buttons">
                <Link href="/contact" className="btn-hero-primary btn-3d-shine">
                  <i className="fas fa-paper-plane"></i> Nhận Báo Giá Miễn Phí Ngay
                </Link>
                <a href="tel:0971024173" className="btn-hero-secondary">
                  <i className="fas fa-phone-volume"></i> Gọi Hotline: 0971.024.173
                </a>
                <AndroidApkLink variant="hero" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
