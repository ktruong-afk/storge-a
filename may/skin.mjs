/**
 * Skins: one small file of colours that the app and the web pages both read (giao-dien/<name>.json in the
 * content repository). A skin names eight or so colours; every light, dark and pale shade is worked out here.
 * Data only: a value that is not a plain colour, or a picture that is not ours, is refused.
 * giao-dien/dang-dung.json says which skin the app and the web wear.
 */
export const SKIN_IN_USE = "giao-dien/dang-dung.json";
export const DEFAULT_SKIN = "mac-dinh";
export const PLACES = ["chao", "hoc", "tro-choi", "cong-dong", "tien-do", "cai-dat", "web"];
export const PAINTINGS = ["bien", "candy", "day-bien", "dem-trang", "farm", "forest", "hero-meadow", "lang-que", "pho-den-long", "playground", "ruong-bac-thang", "sky", "spring"];
const COLOURS = ["chinh", "phu", "hong", "cam", "tim", "vang", "ngoc", "chu"];
const HEX = /^#[0-9a-f]{6}$/i, isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

const parts = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (p) => `#${p.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
/** `a` with `k` of `b` in it. */
export const mix = (a, b, k) => { const x = parts(a), y = parts(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
const light = (h) => { const [r, g, b] = parts(h).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** What is wrong with a skin, in words its maker understands, or null. */
export function skinProblem(v) {
  if (!isObj(v) || typeof v.ten !== "string" || !v.ten.trim() || v.ten.length > 40) return 'thiếu "ten"';
  const c = v.mau ?? {}, places = v.canh ?? {};
  if (!isObj(c) || !isObj(places)) return '"mau" và "canh" phải nằm trong { }';
  for (const [k, x] of Object.entries(c)) {
    if (k === "nen") { if (!Array.isArray(x) || x.length < 1 || x.length > 3 || !x.every((h) => HEX.test(h))) return '"nen" cần 1 đến 3 màu dạng #RRGGBB'; if (x.some((h) => light(h) < 0.55)) return '"nen" quá tối, chữ sẽ khó đọc'; }
    else if (!COLOURS.includes(k)) return `không có màu tên "${k}"`;
    else if (!HEX.test(x)) return `"${k}" phải là màu dạng #RRGGBB`;
  }
  if (c.chu && contrast(c.chu, "#FFFFFF") < 9) return '"chu" chưa đủ đậm để đọc trên nền trắng';
  for (const k of ["chinh", "phu", "hong", "tim"]) if (c[k] && contrast(c[k], "#FFFFFF") < 2.2) return `"${k}" quá nhạt, chữ trắng trên nút sẽ khó đọc`;
  for (const [k, x] of Object.entries(places)) { if (!PLACES.includes(k)) return `không có chỗ tên "${k}"`; if (!PAINTINGS.includes(x)) return `không có tranh tên "${x}"`; }
  return null;
}
export const inUseProblem = (v) => (isObj(v) && ["app", "web"].every((k) => typeof v[k] === "string" && /^[a-z0-9-]{1,40}$/.test(v[k])) ? null : 'cần "app" và "web", mỗi chỗ là tên một bộ giao diện');

/** The same colour, dark enough for words on white. */
const deep = (h, need) => { let x = h; for (let i = 0; i < 30 && contrast(x, "#FFFFFF") < need; i++) x = mix(x, "#000000", 0.06); return x; };
const family = (name, h) => ({ [`--kids-${name}`]: h, [`--kids-${name}-light`]: mix(h, "#FFFFFF", 0.26), [`--kids-${name}-shadow`]: mix(h, "#000000", 0.3) });
/** CSS variables of the app for a skin; the default skin sets none, so nothing differs from the stylesheets. */
export function appVars(skin) {
  const c = skin?.mau ?? {}, out = {};
  if (c.nen) out["--kids-bg-gradient"] = c.nen.length === 1 ? c.nen[0] : `linear-gradient(135deg, ${c.nen.join(", ")})`;
  if (c.chinh) Object.assign(out, family("green", c.chinh), { "--kids-green-dark": mix(c.chinh, "#000000", 0.12), "--sk-go-a": mix(c.chinh, "#FFFFFF", 0.22), "--sk-go-b": mix(c.chinh, "#000000", 0.08), "--sk-go-d": mix(c.chinh, "#000000", 0.45) });
  if (c.phu) {
    Object.assign(out, family("blue", c.phu), { "--kids-surface-soft": mix(c.phu, "#FFFFFF", 0.94), "--kids-track": mix(c.phu, "#FFFFFF", 0.87) });
    // The pale shades of panels and edges
    for (const [i, k] of [0.955, 0.86, 0.72].entries()) out[`--sk-n${i + 1}`] = mix(c.phu, "#FFFFFF", k);
  }
  for (const [mine, theirs] of [["hong", "pink"], ["cam", "orange"], ["tim", "purple"], ["vang", "yellow"], ["ngoc", "teal"]]) if (c[mine]) Object.assign(out, family(theirs, c[mine]));
  if (c.chinh) out["--sk-logo"] = deep(c.chinh, 3);
  // The menu at the side, from top to bottom
  ["chinh", "phu", "cam", "hong", "tim", "ngoc"].forEach((k, i) => { if (c[k]) out[`--sk-nav-${i + 1}`] = c[k]; });
  if (c.tim) out["--sk-tim-t"] = deep(c.tim, 6);
  if (c.tim || c.hong) out["--kids-surface-lavender"] = `linear-gradient(160deg, ${mix(c.tim ?? "#8B6CFF", "#FFFFFF", 0.85)}, ${mix(c.hong ?? "#FF4F93", "#FFFFFF", 0.87)})`;
  if (c.tim || c.hong || c.cam) out["--sk-banner"] = `linear-gradient(100deg, ${mix(c.tim ?? "#6C5CE7", "#000000", 0.12)}, ${mix(c.tim ?? "#6C5CE7", c.hong ?? "#FF6F91", 0.55)} 45%, ${c.hong ?? "#FF6F91"} 75%, ${c.cam ?? "#FFA63D"})`;
  if (c.chu) Object.assign(out, { "--kids-ink": c.chu, "--kids-ink-secondary": mix(c.chu, "#FFFFFF", 0.24), "--kids-ink-muted": mix(c.chu, "#FFFFFF", 0.32) });
  return out;
}
/** The same skin for the web pages: text and buttons a little deeper, for small white words on them. */
export function webVars(skin) {
  const c = skin?.mau ?? {}, out = {};
  if (c.nen) out["--nen"] = c.nen.length === 1 ? c.nen[0] : `linear-gradient(135deg, ${c.nen.join(", ")})`;
  if (c.chinh) out["--xanh"] = deep(c.chinh, 3.4);
  if (c.phu) Object.assign(out, { "--troi": c.phu, "--lien": deep(c.phu, 5), "--vien": mix(c.phu, "#FFFFFF", 0.74), "--nhe": mix(c.phu, "#FFFFFF", 0.88), "--chan": mix(c.chinh ?? c.phu, "#FFFFFF", 0.68) });
  if (c.chu) Object.assign(out, { "--muc": c.chu, "--nhat": mix(c.chu, "#FFFFFF", 0.24) });
  return out;
}
export const cssOf = (vars) => Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(";");
