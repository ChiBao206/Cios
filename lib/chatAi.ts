export interface ChatCatalogProduct {
  _id?: unknown;
  id?: string | number;
  name?: string;
  category?: string;
  price?: number | string;
  old_price?: number | string;
  image?: string;
  img?: string;
  images?: string[];
  description?: string;
  quantity?: number | string;
  stock?: number | string;
  sold?: number;
}

export interface ChatProductCard {
  id: string;
  name: string;
  price: number;
  old_price: number;
  image: string;
  sold: number;
  quantity: number;
}

export interface ChatHistoryTurn {
  sender: 'user' | 'ai' | 'admin' | 'system';
  text: string;
}

export interface ChatShopSettings {
  saleDays?: string;
  saleDiscount?: number;
  feeHCM?: number;
  feeSouth?: number;
  feeOther?: number;
}

export interface ChatVoucher {
  code?: string;
  discountPercent?: number;
  minOrderValue?: number;
  isActive?: boolean;
}

export interface ChatOrderSummary {
  id: string;
  status?: string;
  total_money?: number;
  createdAt?: string;
}

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
];

const HUMAN_HANDOFF_PATTERNS = [
  /gap\s*(nhan\s*vien|nguoi\s*ban|chu\s*shop|tu\s*van\s*vien|shop|admin|nguoi\s*that)/i,
  /chat\s*(voi\s*)?(nhan\s*vien|nguoi\s*ban|chu\s*shop|shop|nguoi\s*that|admin)/i,
  /ket\s*noi\s*(nhan\s*vien|nguoi\s*ban|shop|admin)/i,
  /(nhan\s*vien|nguoi\s*that)\s*(tu\s*van|ho\s*tro|tra\s*loi)/i,
  /\b(talk to human|live agent|human support)\b/i,
];

/** Strip Vietnamese accents and lowercase text for robust keyword matching. */
export function normalizeVi(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

/** Detect if the customer explicitly asked to talk to a human seller/staff member. */
export function detectHumanHandoffIntent(message: string): boolean {
  const norm = normalizeVi(message);
  return HUMAN_HANDOFF_PATTERNS.some((re) => re.test(norm));
}

/** Parse Vietnamese price budget hints like "duoi 1 trieu", "500k", "1 - 3 trieu". */
export function parsePriceBudgetVnd(message: string): { min?: number; max?: number } {
  const norm = normalizeVi(message).replace(/,/g, '.');
  const toVnd = (numStr: string, unit: string): number => {
    const n = parseFloat(numStr);
    if (Number.isNaN(n)) return 0;
    if (unit.startsWith('tr') || unit === 'm') return Math.round(n * 1_000_000);
    if (unit.startsWith('k') || unit.startsWith('ng')) return Math.round(n * 1_000);
    return Math.round(n);
  };

  const rangeMatch = norm.match(
    /(?:tu\s*)?(\d+(?:\.\d+)?)\s*(tr(?:ieu)?|k|nghin|ngan|m)?\s*(?:-|den|toi)\s*(\d+(?:\.\d+)?)\s*(tr(?:ieu)?|k|nghin|ngan|m)/
  );
  if (rangeMatch) {
    const unit2 = rangeMatch[4];
    const unit1 = rangeMatch[2] || unit2;
    const min = toVnd(rangeMatch[1], unit1);
    const max = toVnd(rangeMatch[3], unit2);
    if (min > 0 && max >= min) return { min, max };
  }

  const underMatch = norm.match(
    /(?:duoi|nho hon|re hon|toi da|<=?)\s*(\d+(?:\.\d+)?)\s*(tr(?:ieu)?|k|nghin|ngan|m)/
  );
  if (underMatch) {
    const max = toVnd(underMatch[1], underMatch[2]);
    if (max > 0) return { max };
  }

  const overMatch = norm.match(
    /(?:tren|lon hon|hon|tu|>=?)\s*(\d+(?:\.\d+)?)\s*(tr(?:ieu)?|k|nghin|ngan|m)/
  );
  if (overMatch) {
    const min = toVnd(overMatch[1], overMatch[2]);
    if (min > 0) return { min };
  }

  return {};
}

function toProductCard(p: ChatCatalogProduct): ChatProductCard {
  const image =
    (Array.isArray(p.images) && p.images[0]) ||
    p.image ||
    p.img ||
    '/icons/icon-192x192.png';
  return {
    id: String(p._id || p.id || ''),
    name: String(p.name || 'Thiết bị an ninh CIOs'),
    price: Number(p.price || 0),
    old_price: Number(p.old_price || 0),
    image: String(image),
    sold: Number(p.sold || 0),
    quantity: Number(p.quantity ?? p.stock ?? 0),
  };
}

/** Find the most relevant shop products matching customer query keywords and price range. */
export function matchRelevantProducts(
  message: string,
  products: ChatCatalogProduct[],
  limit = 3
): ChatProductCard[] {
  if (!Array.isArray(products) || products.length === 0) return [];
  const norm = normalizeVi(message);
  const budget = parsePriceBudgetVnd(message);

  const stopWords = new Set([
    'toi', 'tui', 'minh', 'shop', 'cho', 'hoi', 'co', 'khong', 'ko', 'nao', 'gia',
    'bao', 'nhieu', 'muon', 'mua', 'can', 'tu', 'van', 'giup', 'duoi', 'tren',
    'trieu', 'ngan', 'nghin', 'dong', 'la', 'voi', 'cua', 'cai', 'loai', 'tot',
    'nhat', 're', 'dep', 'xem', 'tim', 'san', 'pham', 'hang', 'chinh', 'bao', 'hanh',
  ]);
  const tokens = norm
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));

  const wantsRecommendation =
    tokens.length > 0 ||
    budget.min !== undefined ||
    budget.max !== undefined ||
    /(camera|wifi|dau ghi|switch|router|the nho|bo nguon|goi y|ban chay|san pham|thiet bi|gia)/.test(norm);

  if (!wantsRecommendation) return [];

  const scored = products
    .map((p) => {
      const card = toProductCard(p);
      const haystack = normalizeVi(`${p.name || ''} ${p.category || ''} ${p.description || ''}`);
      let score = 0;

      for (const tk of tokens) {
        if (haystack.includes(tk)) score += tk.length >= 4 ? 4 : 2;
      }

      if (budget.max !== undefined) {
        if (card.price > 0 && card.price <= budget.max) score += 5;
        else if (card.price > budget.max) score -= 4;
      }
      if (budget.min !== undefined) {
        if (card.price >= budget.min) score += 4;
        else score -= 3;
      }

      if (/(ban chay|hot|pho bien|top)/.test(norm)) {
        score += Math.min(5, Math.floor(card.sold / 2));
      }
      if (/(re|gia tot|tiet kiem)/.test(norm) && card.price > 0 && card.price <= 1_000_000) {
        score += 3;
      }

      if (card.quantity > 0) score += 0.5;
      score += Math.min(1.5, card.sold * 0.05);

      return { card, score };
    })
    .filter((x) => x.card.id && x.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.card);

  return scored;
}

function formatVnd(amount: number): string {
  return `${Math.round(amount || 0).toLocaleString('vi-VN')} đ`;
}

/** Build grounded fallback response when Gemini API is unavailable or unconfigured. */
export function buildGroundedFallbackReply(params: {
  message: string;
  matchedProducts: ChatProductCard[];
  settings?: ChatShopSettings;
  vouchers?: ChatVoucher[];
  userOrders?: ChatOrderSummary[];
}): string {
  const norm = normalizeVi(params.message);
  const s = params.settings || {};

  if (/(ship|van chuyen|giao hang|phi)/.test(norm)) {
    return `Phí giao hàng tại CIOs Camera hiện là: TP.HCM ${formatVnd(s.feeHCM ?? 30000)}, khu vực Miền Nam ${formatVnd(s.feeSouth ?? 50000)}, và các tỉnh khác ${formatVnd(s.feeOther ?? 80000)}. Lắp đặt hỏa tốc 2H tại TP.HCM, bảo hành chính hãng 24 tháng 1 đổi 1. Bạn cần mình kiểm tra sản phẩm nào không ạ?`;
  }

  if (/(voucher|ma giam|khuyen mai|sale)/.test(norm)) {
    const activeV = (params.vouchers || []).filter((v) => v.isActive !== false && v.code);
    const vText =
      activeV.length > 0
        ? activeV
            .slice(0, 3)
            .map((v) => `${v.code} (-${v.discountPercent || 0}% đơn từ ${formatVnd(v.minOrderValue || 0)})`)
            .join(', ')
        : 'hiện chưa có mã riêng nhưng có ưu đãi Ngày Vàng định kỳ';
    return `Chương trình ưu đãi của CIOs Camera: Ngày Vàng (${s.saleDays || '1, 11, 15'}) giảm thêm ${s.saleDiscount ?? 5}%. Mã voucher đang mở: ${vText}. Bạn lưu mã ngay tại Trang chủ nhé!`;
  }

  if (/(don hang|trang thai|kiem tra don|giao toi dau)/.test(norm)) {
    if (params.userOrders && params.userOrders.length > 0) {
      const latest = params.userOrders[0];
      return `Đơn hàng gần nhất của bạn (#${latest.id.slice(-6).toUpperCase()}) hiện đang ở trạng thái: "${latest.status || 'Chờ xử lý'}" với tổng tiền ${formatVnd(latest.total_money || 0)}. Nếu cần hỗ trợ chi tiết hơn, bạn bấm nút "Gặp người bán" ở góc trên nhé!`;
    }
    return 'Để kiểm tra đơn hàng, bạn vui lòng đăng nhập đúng tài khoản đặt hàng hoặc bấm "Gặp người bán" và gửi mã đơn + SĐT để Shop tra cứu ngay giúp bạn ạ!';
  }

  if (params.matchedProducts.length > 0) {
    const lines = params.matchedProducts
      .map((p) => `• ${p.name}: ${formatVnd(p.price)} (${p.quantity > 0 ? `Còn ${p.quantity}` : 'Liên hệ kho'})`)
      .join('\n');
    return `Dưới đây là các thiết bị phù hợp nhất tại CIOs Camera:\n${lines}\nTất cả đều bảo hành chính hãng 24 tháng 1 đổi 1. Bạn bấm trực tiếp vào thẻ sản phẩm bên dưới để xem chi tiết hoặc nhắn thêm nhu cầu để mình tư vấn kỹ hơn nhé!`;
  }

  return 'Chào bạn đến với CIOs Camera! Mình là Trợ lý AI có thể tư vấn chọn camera Wifi/IP, đầu ghi, thiết bị mạng theo ngân sách, báo phí ship & mã giảm giá. Bạn đang cần lắp camera cho khu vực nào, hay muốn bấm "Gặp người bán" để chat trực tiếp với kỹ thuật viên?';
}

function buildShopSystemInstruction(params: {
  products: ChatCatalogProduct[];
  matchedProducts: ChatProductCard[];
  settings?: ChatShopSettings;
  vouchers?: ChatVoucher[];
  userOrders?: ChatOrderSummary[];
}): string {
  const s = params.settings || {};
  const activeVouchers = (params.vouchers || [])
    .filter((v) => v.isActive !== false && v.code)
    .slice(0, 5)
    .map((v) => `${v.code} (-${v.discountPercent || 0}%, đơn từ ${formatVnd(v.minOrderValue || 0)})`)
    .join('; ');

  const featuredList = (
    params.matchedProducts.length > 0
      ? params.matchedProducts
      : [...params.products]
          .sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0))
          .slice(0, 8)
          .map(toProductCard)
  )
    .map((p) => `- ${p.name} | Giá: ${formatVnd(p.price)} | Đã bán: ${p.sold} | Kho: ${p.quantity}`)
    .join('\n');

  const ordersInfo =
    params.userOrders && params.userOrders.length > 0
      ? params.userOrders
          .slice(0, 3)
          .map((o) => `#${o.id.slice(-6).toUpperCase()}: ${o.status || 'Chờ xử lý'} (${formatVnd(o.total_money || 0)})`)
          .join('; ')
      : 'Khách chưa đăng nhập hoặc chưa có đơn hàng.';

  return [
    'Bạn là Trợ lý AI bán hàng chuyên nghiệp của cửa hàng CIOs Camera (tương tự trợ lý tư vấn trên Shopee Mall / TikTok Shop).',
    'Phong cách trả lời: thân thiện, súc tích (2-5 câu), tự nhiên bằng Tiếng Việt, không bịa giá hay sản phẩm không có trong danh sách.',
    'Thông tin cửa hàng CIOs Camera:',
    '- Chuyên Camera an ninh 4K AI, Camera Wifi, Đầu ghi hình, Switch/Router mạng chính hãng.',
    '- Bảo hành 24 tháng 1 đổi 1, hỗ trợ lắp đặt hỏa tốc 2H tại TP.HCM, Hotline/Zalo: 0971.024.173.',
    `- Phí vận chuyển: TP.HCM ${formatVnd(s.feeHCM ?? 30000)}, Miền Nam ${formatVnd(s.feeSouth ?? 50000)}, Tỉnh khác ${formatVnd(s.feeOther ?? 80000)}.`,
    `- Ngày Vàng Sale: ngày ${s.saleDays || '1, 11, 15'} hàng tháng giảm ${s.saleDiscount ?? 5}%. Voucher hiện có: ${activeVouchers || 'Không có'}.`,
    `- Đơn hàng gần đây của khách: ${ordersInfo}`,
    'Danh sách sản phẩm liên quan trong kho:',
    featuredList || '(Đang cập nhật kho)',
    'Quy tắc: Nếu có thẻ sản phẩm đính kèm bên dưới, nhắc khách bấm vào thẻ để xem chi tiết. Không dùng ký tự markdown như ** hay dấu backtick ` trong câu trả lời, viết văn bản thuần dễ đọc. Nếu khách cần báo giá thi công công trình lớn hoặc khiếu nại đơn hàng phức tạp, gợi ý khách bấm nút "Gặp Shop" ở góc trên khung chat.',
  ].join('\n');
}

/** Generate a live Gemini reply grounded in CIOs Camera catalog, falling back safely if unavailable. */
export async function generateGeminiShopReply(params: {
  message: string;
  history: ChatHistoryTurn[];
  products: ChatCatalogProduct[];
  settings?: ChatShopSettings;
  vouchers?: ChatVoucher[];
  userOrders?: ChatOrderSummary[];
}): Promise<{ reply: string; products: ChatProductCard[]; provider: 'gemini' | 'fallback' }> {
  const matchedProducts = matchRelevantProducts(params.message, params.products, 3);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return {
      reply: buildGroundedFallbackReply({
        message: params.message,
        matchedProducts,
        settings: params.settings,
        vouchers: params.vouchers,
        userOrders: params.userOrders,
      }),
      products: matchedProducts,
      provider: 'fallback',
    };
  }

  const systemInstruction = buildShopSystemInstruction({
    products: params.products,
    matchedProducts,
    settings: params.settings,
    vouchers: params.vouchers,
    userOrders: params.userOrders,
  });

  const recentTurns = params.history
    .filter((h) => h.sender !== 'system' && h.text.trim())
    .slice(-8)
    .map((h) => ({
      role: h.sender === 'user' ? 'user' : 'model',
      parts: [{ text: h.text.slice(0, 600) }],
    }));

  const payload = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [
      ...recentTurns,
      { role: 'user', parts: [{ text: params.message.slice(0, 1200) }] },
    ],
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 450,
    },
  };

  for (const modelName of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 11000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();
      if (text) {
        return { reply: text, products: matchedProducts, provider: 'gemini' };
      }
    } catch {
      // Try next fallback model
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    reply: buildGroundedFallbackReply({
      message: params.message,
      matchedProducts,
      settings: params.settings,
      vouchers: params.vouchers,
      userOrders: params.userOrders,
    }),
    products: matchedProducts,
    provider: 'fallback',
  };
}
