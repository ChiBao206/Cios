"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  SlidersHorizontal,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";

interface HomeShowcaseSectionsProps {
  onSelectCategorySearch?: (keyword: string) => void;
}

const SPACE_PRESETS = [
  {
    id: "home",
    label: "Kbone H21P AI",
    tag: "Nhà phố • 360°",
    unitPrice: 520000,
    installPerCam: 150000,
    recommendedModel: "Kbone H21P Smart AI 360°",
    image: "/showcase/kbone-h21p.png",
    keyword: "Kbone",
    defaultCams: 2,
    note: "Gọn gàng không đi dây phức tạp, đàm thoại 2 chiều & báo động AI qua điện thoại.",
  },
  {
    id: "luxury",
    label: "Dahua Hero A1",
    tag: "Căn hộ • Luxury",
    unitPrice: 690000,
    installPerCam: 150000,
    recommendedModel: "Dahua Wifi Hero A1 Starlight",
    image: "/showcase/dahua-hero.png",
    keyword: "Dahua",
    defaultCams: 2,
    note: "Thiết kế viền Champagne sang trọng chuẩn studio, nhìn đêm siêu rõ & bám chuyển động người.",
  },
  {
    id: "shop",
    label: "Tapo C200 HD",
    tag: "Cửa hàng • Cafe",
    unitPrice: 590000,
    installPerCam: 180000,
    recommendedModel: "TP-Link Tapo C200 + Thẻ 128GB",
    image: "/cutouts/21.png",
    keyword: "Tapo",
    defaultCams: 4,
    note: "Bao quát trọn quầy thu ngân & lối vào, xem đồng thời nhiều máy trên điện thoại và PC.",
  },
  {
    id: "outdoor",
    label: "Imou Bullet 2C",
    tag: "Mặt tiền • IP67",
    unitPrice: 790000,
    installPerCam: 220000,
    recommendedModel: "Imou Bullet 2C Ngoài Trời IP67",
    image: "/showcase/imou-bullet2c.png",
    keyword: "Imou",
    defaultCams: 4,
    note: "Chịu mưa nắng IP67, ăng-ten kép bắt sóng xa, nhìn rõ biển số và khuôn mặt ban đêm.",
  },
  {
    id: "pro",
    label: "Ezviz C3TN 3MP",
    tag: "Kho xưởng • 3MP",
    unitPrice: 1150000,
    installPerCam: 240000,
    recommendedModel: "Ezviz C3TN OutPro Full-Color",
    image: "/showcase/ezviz-c3tn.png",
    keyword: "Ezviz",
    defaultCams: 6,
    note: "Ghi hình có màu ban đêm 30m, tích hợp còi hú & đèn chớp răn đe xâm nhập chủ động.",
  },
  {
    id: "ptz",
    label: "Imou Cruiser 4MP",
    tag: "Sân vườn • PTZ",
    unitPrice: 1450000,
    installPerCam: 250000,
    recommendedModel: "Imou Cruiser S42FP PTZ 4MP",
    image: "/cutouts/14.png",
    keyword: "Cruiser",
    defaultCams: 4,
    note: "Camera PTZ ngoài trời xoay 360° góc siêu rộng, theo dõi chuyển động thông minh 24/24.",
  },
];

const STORAGE_OPTIONS = [
  { days: 7, label: "7 ngày", extraPerCam: 90000, spec: "Thẻ 32GB / Lưu cơ bản" },
  { days: 15, label: "15 ngày", extraPerCam: 160000, spec: "Thẻ 64GB / Khuyên dùng" },
  { days: 30, label: "30 ngày", extraPerCam: 280000, spec: "Thẻ 128GB / Ổ cứng NVR" },
];

const WHY_CHOOSE = [
  {
    num: "01",
    title: "Thiết bị chính hãng 100%, nguyên seal",
    desc: "Phân phối trực tiếp từ Hikvision, Imou, Ezviz, Dahua, KBVision kèm tem bảo hành điện tử chính hãng.",
  },
  {
    num: "02",
    title: "Báo giá gốc minh bạch, không phát sinh",
    desc: "Khảo sát thực tế tận nơi miễn phí, lên sơ đồ góc quay và báo giá trọn gói rõ ràng trước khi thi công.",
  },
  {
    num: "03",
    title: "Thi công giấu dây thẩm mỹ trong 2 giờ",
    desc: "Đội ngũ kỹ thuật viên kinh nghiệm trên 10 năm đi dây gọn gàng trong nẹp/ống gen chuẩn thẩm mỹ công trình.",
  },
  {
    num: "04",
    title: "Bảo hành 24 tháng — 1 đổi 1 tận nơi",
    desc: "Hỗ trợ kỹ thuật trọn đời qua Hotline, Zalo và Trợ lý AI CIOs 24/7, có mặt xử lý nhanh trong ngày.",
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
    scale: "Camera AI thu âm + Router 4G",
    image: "/uploads/photobooth2.JPG",
  },
];

const TESTIMONIALS = [
  {
    name: "Anh Minh Quân",
    role: "Chủ chuỗi Cafe & Bakery — Q. Tân Phú",
    comment:
      "Đội ngũ kỹ thuật CIOs đến khảo sát cực nhanh, đi dây giấu trần rất gọn đẹp. Camera Imou ban đêm sáng rõ như ban ngày, mở điện thoại xem 3 chi nhánh mượt không độ trễ.",
    projectTag: "Trọn bộ 12 Camera",
  },
  {
    name: "Chị Thanh Trúc",
    role: "Căn hộ chung cư — Q. Bình Thạnh",
    comment:
      "Mua 2 camera Wifi xoay 360 để trông bé ở nhà. Chat AI trên web tư vấn rất đúng nhu cầu, giao hàng và lắp đặt trong 2 tiếng, thanh toán VietQR nhanh gọn.",
    projectTag: "Camera Gia Đình",
  },
  {
    name: "Anh Hoàng Nam",
    role: "Giám đốc Kho vận — KCN Tân Bình",
    comment:
      "Hệ thống 24 camera Hikvision ngoài trời hoạt động ổn định suốt mùa mưa. Cảnh báo AI phát hiện người ban đêm chính xác, xuất hóa đơn VAT và hỗ trợ kỹ thuật rất chuyên nghiệp.",
    projectTag: "Kho Xưởng IP67",
  },
];

export default function HomeShowcaseSections({
  onSelectCategorySearch,
}: HomeShowcaseSectionsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVideoMuted, setIsVideoMuted] = useState(true);

  // State công cụ tương tác "Dự toán gói lắp camera" (giống đoạn tính chi phí trong video)
  const [spaceId, setSpaceId] = useState(SPACE_PRESETS[0].id);
  const [camCount, setCamCount] = useState(SPACE_PRESETS[0].defaultCams);
  const [storageDays, setStorageDays] = useState(15);

  // Form đăng ký tư vấn & khảo sát nhanh (giống giây 00:25 trong video)
  const [leadForm, setLeadForm] = useState({
    name: "",
    phone: "",
    need: "Tư vấn lắp đặt Camera Gia Đình",
    note: "",
  });
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadDone, setLeadDone] = useState(false);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name.trim() || !leadForm.phone.trim()) return;
    setLeadSubmitting(true);
    try {
      const res = await fetch("/api/supports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: leadForm.name.trim(),
          phone: leadForm.phone.trim(),
          issue: `[${leadForm.need}] ${leadForm.note.trim() || "Đăng ký khảo sát & tư vấn từ Trang chủ"}`,
          status: "Chưa trả lời",
        }),
      });
      if (res.ok) {
        setLeadDone(true);
        setLeadForm({ ...leadForm, note: "" });
      }
    } catch {
      // ignore network error silently, user can retry
    } finally {
      setLeadSubmitting(false);
    }
  };

  const selectedSpace =
    SPACE_PRESETS.find((s) => s.id === spaceId) || SPACE_PRESETS[0];
  const selectedStorage =
    STORAGE_OPTIONS.find((s) => s.days === storageDays) || STORAGE_OPTIONS[1];

  const hardwareCost = selectedSpace.unitPrice * camCount;
  const storageCost = selectedStorage.extraPerCam * camCount;
  const rawInstallCost = selectedSpace.installPerCam * camCount;
  // Miễn phí 50% công lắp nội thành cho đơn từ 4 camera trở lên
  const comboDiscount = camCount >= 4 ? Math.round(rawInstallCost * 0.5) : 0;
  const totalEstimated = hardwareCost + storageCost + rawInstallCost - comboDiscount;

  // Scroll Reveal đầm, mượt theo đúng phong cách Editorial
  useEffect(() => {
    const container = rootRef.current;
    if (!container) return;

    const revealItems = Array.from(
      container.querySelectorAll<HTMLElement>("[data-ed-reveal]")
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
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    revealItems.forEach((el) => observer.observe(el));

    const fallbackTimer = setTimeout(() => {
      revealItems.forEach((el) => el.classList.add("is-visible"));
    }, 1600);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, []);

  const handleSelectSpace = (space: (typeof SPACE_PRESETS)[number]) => {
    setSpaceId(space.id);
    setCamCount(space.defaultCams);
  };

  const toggleVideoMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isVideoMuted;
    videoRef.current.muted = nextMuted;
    setIsVideoMuted(nextMuted);
  };

  return (
    <div ref={rootRef} className="ed-showcase-root">
      {/* 1. CÔNG CỤ TƯƠNG TÁC: DỰ TOÁN GÓI LẮP ĐẶT CAMERA */}
      <section className="ed-section ed-estimator-section" data-ed-reveal>
        <div className="ed-container">
          <div className="ed-section-header">
            <div>
              <div className="ed-eyebrow">
                <SlidersHorizontal size={13} />
                <span>CÔNG CỤ DỰ TOÁN THÔNG MINH</span>
              </div>
              <h2 className="ed-heading">
                Lắp đặt hệ thống Camera <span>tốn bao nhiêu?</span>
              </h2>
            </div>
            <p className="ed-header-note">
              Chọn không gian thực tế và kéo thanh trượt số lượng camera để nhận bảng ước tính trọn gói minh bạch ngay lập tức.
            </p>
          </div>

          <div className="ed-estimator-grid">
            {/* Cột trái: Chọn không gian + Thanh trượt số lượng camera + Lưu trữ */}
            <div className="ed-estimator-controls">
              <div className="ed-control-block">
                <label className="ed-control-label">1. Chọn dòng thiết bị &amp; không gian lắp đặt</label>
                <div className="ed-space-grid ed-space-grid-6">
                  {SPACE_PRESETS.map((space) => (
                    <button
                      key={space.id}
                      type="button"
                      className={`ed-space-card ${space.id === spaceId ? "is-active" : ""}`}
                      onClick={() => handleSelectSpace(space)}
                    >
                      <div className="ed-space-thumb">
                        <img src={space.image} alt={space.label} />
                      </div>
                      <div className="ed-space-info">
                        <strong>{space.label}</strong>
                        <span>{space.tag}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ed-control-block">
                <div className="ed-slider-head">
                  <label className="ed-control-label" htmlFor="ed-cam-range">
                    2. Số lượng camera
                  </label>
                  <strong className="ed-slider-val">{camCount} camera</strong>
                </div>
                <div className="ed-range-wrap">
                  <input
                    id="ed-cam-range"
                    type="range"
                    min={1}
                    max={16}
                    step={1}
                    value={camCount}
                    onChange={(e) => setCamCount(Number(e.target.value))}
                    className="ed-range-slider"
                    style={
                      {
                        "--range-ratio": (camCount - 1) / 15,
                      } as React.CSSProperties
                    }
                  />
                  <div className="ed-range-ticks" role="group" aria-label="Mốc số lượng camera">
                    {[1, 4, 8, 12, 16].map((tick) => {
                      const ratio = (tick - 1) / 15;
                      const alignClass =
                        tick === 1 ? "is-first" : tick === 16 ? "is-last" : "is-mid";
                      return (
                        <button
                          key={tick}
                          type="button"
                          onClick={() => setCamCount(tick)}
                          className={`ed-range-tick ${alignClass} ${camCount === tick ? "is-active" : ""}`}
                          style={{ "--tick-ratio": ratio } as React.CSSProperties}
                        >
                          <span className="ed-range-tick-mark" aria-hidden="true" />
                          <span className="ed-range-tick-label">
                            {tick} <span className="ed-range-tick-unit">camera</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="ed-control-block">
                <label className="ed-control-label">3. Thời gian lưu trữ lịch sử</label>
                <div className="ed-storage-pills">
                  {STORAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      className={`ed-storage-pill ${storageDays === opt.days ? "is-active" : ""}`}
                      onClick={() => setStorageDays(opt.days)}
                    >
                      <strong>{opt.label}</strong>
                      <span>{opt.spec}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cột phải: Bảng kết quả dự toán trực tiếp */}
            <div className="ed-estimator-result">
              <div className="ed-result-preview">
                <img
                  src={selectedSpace.image}
                  alt={selectedSpace.recommendedModel}
                  key={selectedSpace.id}
                />
                <div>
                  <span className="ed-result-kicker">CẤU HÌNH ĐỀ XUẤT</span>
                  <h3>{selectedSpace.recommendedModel}</h3>
                  <p>{selectedSpace.note}</p>
                </div>
              </div>

              <div className="ed-result-breakdown">
                <div className="ed-break-row">
                  <span>Thiết bị ({camCount} camera chính hãng)</span>
                  <strong>{hardwareCost.toLocaleString("vi-VN")} ₫</strong>
                </div>
                <div className="ed-break-row">
                  <span>Lưu trữ ({selectedStorage.label} — {selectedStorage.spec})</span>
                  <strong>{storageCost.toLocaleString("vi-VN")} ₫</strong>
                </div>
                <div className="ed-break-row">
                  <span>Công lắp đặt &amp; vật tư tiêu chuẩn</span>
                  <strong>{rawInstallCost.toLocaleString("vi-VN")} ₫</strong>
                </div>
                {comboDiscount > 0 && (
                  <div className="ed-break-row is-saving">
                    <span>
                      <Check size={13} /> Ưu đãi combo từ 4 camera (-50% công lắp)
                    </span>
                    <strong>-{comboDiscount.toLocaleString("vi-VN")} ₫</strong>
                  </div>
                )}
              </div>

              <div className="ed-result-total">
                <div>
                  <span>Tổng chi phí dự kiến trọn gói</span>
                  <small>Đã bao gồm bảo hành 24 tháng tận nơi</small>
                </div>
                <strong>{totalEstimated.toLocaleString("vi-VN")} ₫</strong>
              </div>

              <div className="ed-result-actions">
                <button
                  type="button"
                  className="ed-btn-primary"
                  onClick={() => {
                    if (onSelectCategorySearch) {
                      onSelectCategorySearch(selectedSpace.keyword);
                    }
                  }}
                >
                  <span>Xem thiết bị gói này</span>
                  <ArrowRight size={15} />
                </button>
                <Link href="/contact" className="ed-btn-secondary">
                  <span>Đặt lịch khảo sát</span>
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. VÌ SAO KHÁCH HÀNG CHỌN CIOs CAMERA + VIDEO SHOWREEL (EDITORIAL 45/55) */}
      <section className="ed-section ed-why-section" data-ed-reveal>
        <div className="ed-container">
          <div className="ed-why-grid">
            <div className="ed-why-left">
              <div className="ed-eyebrow">VỀ CHÚNG TÔI • CIOs CAMERA</div>
              <h2 className="ed-heading">
                Vì sao khách hàng <span>chọn CIOs Camera</span>
              </h2>

              <div className="ed-why-list">
                {WHY_CHOOSE.map((item) => (
                  <div className="ed-why-item" key={item.num}>
                    <span className="ed-why-num">{item.num}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="ed-why-right">
              <div className="ed-video-frame">
                <div className="ed-video-topbar">
                  <span className="ed-video-label">
                    <span className="ed-live-indicator" />
                    SHOWREEL CÔNG TY • CIOs SECURITY
                  </span>
                  <button
                    type="button"
                    className="ed-mute-btn"
                    onClick={toggleVideoMute}
                    aria-label={isVideoMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                    title={isVideoMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                  >
                    {isVideoMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  </button>
                </div>

                <div className="ed-video-box">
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

                <div className="ed-video-stats">
                  <div>
                    <strong>10+</strong>
                    <span>Năm kinh nghiệm</span>
                  </div>
                  <div>
                    <strong>520+</strong>
                    <span>Công trình thực tế</span>
                  </div>
                  <div>
                    <strong>4.9/5</strong>
                    <span>Đánh giá hài lòng</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DỰ ÁN THI CÔNG THỰC TẾ TIÊU BIỂU */}
      <section className="ed-section ed-projects-section" data-ed-reveal>
        <div className="ed-container">
          <div className="ed-section-header">
            <div>
              <div className="ed-eyebrow">CÔNG TRÌNH THỰC TẾ</div>
              <h2 className="ed-heading">
                Dự án tiêu biểu <span>đã nghiệm thu</span>
              </h2>
            </div>
            <Link href="/projects" className="ed-btn-secondary">
              <span>Xem toàn bộ dự án</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="ed-projects-grid">
            {FEATURED_PROJECTS.map((proj) => (
              <Link href="/projects" key={proj.title} className="ed-project-card">
                <div className="ed-project-media">
                  <img src={proj.image} alt={proj.title} loading="lazy" />
                  <span className="ed-project-tag">{proj.category}</span>
                </div>
                <div className="ed-project-body">
                  <h3>{proj.title}</h3>
                  <div className="ed-project-meta">
                    <span>
                      <MapPin size={13} /> {proj.location}
                    </span>
                    <span className="ed-project-scale">{proj.scale}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. ĐÁNH GIÁ THỰC TẾ TỪ KHÁCH HÀNG */}
      <section className="ed-section ed-reviews-section" data-ed-reveal>
        <div className="ed-container">
          <div className="ed-section-header">
            <div>
              <div className="ed-eyebrow">PHẢN HỒI THỰC TẾ • 4.9 / 5.0 SAO</div>
              <h2 className="ed-heading">
                Niềm tin từ <span>gia đình &amp; doanh nghiệp</span>
              </h2>
            </div>
            <Link href="/contact" className="ed-btn-secondary">
              <span>Liên hệ tư vấn miễn phí</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="ed-reviews-grid">
            {TESTIMONIALS.map((review) => (
              <div className="ed-review-card" key={review.name}>
                <div className="ed-review-top">
                  <div className="ed-review-stars" aria-label="5 sao">
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star key={s} size={13} fill="#38bdf8" color="#38bdf8" />
                    ))}
                  </div>
                  <span className="ed-review-tag">{review.projectTag}</span>
                </div>
                <p className="ed-review-quote">&ldquo;{review.comment}&rdquo;</p>
                <div className="ed-review-author">
                  <div className="ed-review-avatar">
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

      {/* 5. ĐĂNG KÝ TƯ VẤN & KHẢO SÁT TẬN NƠI (GIỐNG GIÂY 00:25 TRONG VIDEO) */}
      <section className="ed-section ed-consult-section" data-ed-reveal>
        <div className="ed-container">
          <div className="vf-consult-grid">
            <div className="vf-consult-left">
              <div className="ed-eyebrow">KHẢO SÁT MIỄN PHÍ TẠI NHÀ</div>
              <h2 className="ed-heading">
                Đăng ký tư vấn <span>&amp; khảo sát tận nơi</span>
              </h2>
              <p className="vf-consult-desc">
                Để lại thông tin, kỹ thuật viên CIOs Camera sẽ gọi lại trong 15 phút để tư vấn góc lắp tối ưu và báo giá trọn gói minh bạch.
              </p>

              <div className="vf-consult-showcase">
                <div className="vf-consult-meta">
                  <span>MẪU ĐƯỢC CHỌN NHIỀU NHẤT</span>
                  <strong>Dahua Wifi Hero A1</strong>
                  <small>Xoay 360° AI • Bảo hành 24 tháng 1 đổi 1</small>
                  <div className="vf-consult-price">
                    <span>Giá trọn bộ từ</span>
                    <strong>690.000 ₫</strong>
                  </div>
                </div>
                <img src="/showcase/dahua-hero.png" alt="Dahua Hero A1" />
              </div>
            </div>

            <div className="vf-consult-right">
              <div className="vf-consult-info-bar">
                <div>
                  <span>SHOWROOM TP.HCM</span>
                  <strong>12 Trịnh Đình Thảo, Q. Tân Phú</strong>
                </div>
                <div>
                  <span>HOTLINE KỸ THUẬT 24/7</span>
                  <strong>0971.024.173</strong>
                </div>
              </div>

              <form className="vf-consult-form" onSubmit={handleLeadSubmit}>
                <div className="vf-form-row-2">
                  <input
                    type="text"
                    required
                    placeholder="Họ và tên *"
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Số điện thoại *"
                    value={leadForm.phone}
                    onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  />
                </div>

                <select
                  value={leadForm.need}
                  onChange={(e) => setLeadForm({ ...leadForm, need: e.target.value })}
                >
                  <option value="Tư vấn lắp đặt Camera Gia Đình">Tư vấn lắp đặt Camera Gia Đình</option>
                  <option value="Lắp đặt Camera Cửa Hàng / Quán Cafe">Lắp đặt Camera Cửa Hàng / Quán Cafe</option>
                  <option value="Hệ thống Camera Kho Xưởng / Văn Phòng">Hệ thống Camera Kho Xưởng / Văn Phòng</option>
                  <option value="Nâng cấp Hạ tầng Wifi / Đầu ghi hình">Nâng cấp Hạ tầng Wifi / Đầu ghi hình</option>
                </select>

                <textarea
                  rows={3}
                  placeholder="Ghi chú thêm (số lượng camera dự kiến, khu vực quận/huyện...)"
                  value={leadForm.note}
                  onChange={(e) => setLeadForm({ ...leadForm, note: e.target.value })}
                />

                <div className="vf-form-submit-row">
                  <span>
                    {leadDone
                      ? "✓ Đã tiếp nhận! Kỹ thuật viên sẽ liên hệ ngay."
                      : "Miễn phí 100% chi phí khảo sát nội thành."}
                  </span>
                  <button type="submit" className="vf-btn-solid" disabled={leadSubmitting}>
                    <span>{leadSubmitting ? "Đang gửi..." : "Đặt lịch khảo sát"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
