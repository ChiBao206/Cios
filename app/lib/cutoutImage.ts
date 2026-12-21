// Tự động ánh xạ ảnh sản phẩm & gallery nền trắng sang bản PNG tách nền khử viền trắng /cutouts/
const CUTOUT_IDS = new Set([
  "1", "2", "3", "4", "5", "6", "7", "8", "9", "10",
  "11", "12", "13", "14", "15", "16", "17", "18", "19", "20",
  "21", "22", "23", "24", "25", "26", "27", "28", "29", "30",
  "31", "32", "33", "34", "35", "36", "37", "38", "39", "40",
]);

const GALLERY_CUTOUT_STEMS = new Set([
  "a9_hand", "arlo_pro4_45", "ax53_1", "ax53_3", "ax53_4", "ax53_5",
  "blink_mini_white", "bulb_scene", "cisco_cbs110_1", "cisco_cbs110_2",
  "cisco_cbs110_4", "hik_poe_4", "hik_poe_5", "logi_circle_1",
  "logi_circle_2", "logi_circle_3", "logi_circle_4", "p_100_angle_4",
  "p_103_angle_2", "p_92_angle_1", "p_92_angle_2", "p_92_angle_3",
  "p_94_angle_1", "p_94_angle_2", "p_95_angle_2", "p_99_angle_1",
  "tapo_c200_sd", "tenda_s105_1", "tenda_s105_4", "vantech_1",
  "vantech_3", "vantech_4", "vantech_black_angle", "vantech_black_clean",
  "vantech_dvr_4", "vantech_white_angle", "wyze_v3_cutout",
]);

export function resolveCutoutImage(src?: string | null): string {
  if (!src) return "/showcase/kbone-h21p.png";
  const clean = String(src).trim();
  const mainMatch = clean.match(/^\/?uploads\/(\d+)\.(jpg|jpeg|png|webp)$/i);
  if (mainMatch && CUTOUT_IDS.has(mainMatch[1])) {
    return `/cutouts/${mainMatch[1]}.png`;
  }
  const galMatch = clean.match(/^\/?uploads\/gallery\/([^/.]+)\.(jpg|jpeg|png|webp)$/i);
  if (galMatch && GALLERY_CUTOUT_STEMS.has(galMatch[1])) {
    return `/cutouts/gallery/${galMatch[1]}.png`;
  }
  return clean;
}

export function isCutoutPath(src?: string | null): boolean {
  if (!src) return false;
  return src.startsWith("/cutouts/") || src.startsWith("/showcase/");
}
