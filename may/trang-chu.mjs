/** Makes the home page from trang-chu/khung.html and the words in trang-chu/thong-tin.json. */
import fs from "node:fs";
import path from "node:path";
import { cssOf, SKIN_IN_USE, webVars } from "./skin.mjs";

const safe = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isText = (v) => typeof v === "string";

/** What is wrong with the information file, in words its editor understands. */
export function infoProblems(i) {
  const out = [];
  for (const k of ["ten", "cau_chinh", "mo_ta"]) if (!isText(i?.[k]) || !i[k].trim()) out.push(`thiếu "${k}"`);
  for (const [k, need] of [["nhat_ky", ["phien_ban", "ngay"]], ["tin_tuc", ["ngay", "tieu_de", "noi_dung"]], ["hoi_dap", ["hoi", "dap"]]]) {
    if (i?.[k] === undefined) continue;
    if (!Array.isArray(i[k])) out.push(`"${k}" phải là danh sách trong [ ]`);
    else i[k].forEach((x, n) => need.forEach((f) => { if (!isText(x?.[f])) out.push(`"${k}", mục ${n + 1}: thiếu "${f}"`); }));
  }
  (Array.isArray(i?.nhat_ky) ? i.nhat_ky : []).forEach((v, n) => ["moi", "da_sua"].forEach((k) => { if (v?.[k] !== undefined && !(Array.isArray(v[k]) && v[k].every(isText))) out.push(`"nhat_ky", mục ${n + 1}: "${k}" phải là danh sách câu trong [ ]`); }));
  const l = i?.tai_ve?.link;
  if (l && !/^https:\/\//.test(l)) out.push('"tai_ve.link" phải bắt đầu bằng https://');
  for (const k of ["zalo", "facebook"]) if (i?.lien_he?.[k] && !/^https:\/\//.test(i.lien_he[k])) out.push(`"lien_he.${k}" phải là đường dẫn bắt đầu bằng https://`);
  if (i?.lien_he?.email && !/^[^\s@]+@[^\s@]+$/.test(i.lien_he.email)) out.push('"lien_he.email" không đúng dạng');
  return out;
}

/** The skin the web pages wear: its name in giao-dien/dang-dung.json, its painting in trang-chu/anh/canh. */
export function webSkin(root) {
  const read = (p) => { try { return JSON.parse(fs.readFileSync(path.join(root, p), "utf8")); } catch { return null; } };
  const skin = read(`giao-dien/${read(SKIN_IN_USE)?.web ?? "mac-dinh"}.json`), painting = skin?.canh?.web, file = painting && `trang-chu/anh/canh/${painting}.webp`;
  return { vars: webVars(skin), painting: file && fs.existsSync(path.join(root, file)) ? file : null };
}

export function homePage(root, base, file = "khung.html") {
  const dir = path.join(root, "trang-chu");
  const i = JSON.parse(fs.readFileSync(path.join(dir, "thong-tin.json"), "utf8"));
  const bad = infoProblems(i);
  if (bad.length > 0) throw new Error(bad.join("; "));
  const t = i.tai_ve ?? {}, c = i.lien_he ?? {}, news = i.tin_tuc ?? [], faq = i.hoi_dap ?? [];
  const link = (href, text) => `<a href="${safe(href)}">${safe(text)}</a>`;
  const contacts = [c.email && link(`mailto:${c.email}`, c.email), c.dien_thoai && link(`tel:${c.dien_thoai.replace(/[^\d+]/g, "")}`, c.dien_thoai), c.zalo && link(c.zalo, "Zalo"), c.facebook && link(c.facebook, "Facebook")].filter(Boolean);
  const issues = `https://github.com/${new URL(base).hostname.split(".")[0]}${new URL(base).pathname.replace(/\/$/, "")}/issues`;
  let server = "";
  try { server = JSON.parse(fs.readFileSync(path.join(dir, "may-chu.json"), "utf8")).taiKhoan ?? ""; } catch { /* no accounts yet */ }
  const points = (title, list) => (list?.length ? `<h3>${title}</h3><ul>${list.map((x) => `<li>${safe(x)}</li>`).join("")}</ul>` : "");
  // The newest version is open, older ones open with a click
  const versions = (i.nhat_ky ?? []).map((v, n) => { const name = `<b>Bản ${safe(v.phien_ban)}</b><time>${safe(v.ngay)}</time>`, body = points("Mới", v.moi) + points("Đã sửa", v.da_sua); return n === 0 ? `<div class="pb"><div class="pb-dau">${name}</div>${body}</div>` : `<details class="pb"><summary>${name}</summary>${body}</details>`; });
  const { vars, painting } = webSkin(root);
  if (painting) Object.assign(vars, { "--canh": `url(${painting.replace("trang-chu/", "")})`, "--man": "linear-gradient(90deg, rgba(255,255,255,.82), rgba(255,255,255,.5) 45%, transparent 72%)", "--man-doc": "linear-gradient(rgba(255,255,255,.84), rgba(255,255,255,.72) 50%, transparent 74%)" });
  const parts = {
    giao_dien: Object.keys(vars).length ? `<style>:root{${cssOf(vars)}}</style>\n` : "",
    may_chu: safe(/^(https:\/\/|http:\/\/localhost)/.test(server) ? server : ""), gop_y: safe(issues),
    nhat_ky: versions.join("") || "<p>Chưa có bản nào.</p>",
    ten: safe(i.ten), cau_chinh: safe(i.cau_chinh), mo_ta: safe(i.mo_ta), goc: safe(base),
    nut_tai: t.link ? `<a class="nut" href="${safe(t.link)}">Tải về miễn phí</a>` : '<span class="nut cho">Bản cài sắp có</span>',
    nut_tai_nho: t.link ? `<a class="nut" href="${safe(t.link)}">Tải về</a>` : '<span class="nut cho">Sắp ra mắt</span>',
    ghi_chu_tai: t.ghi_chu || t.phien_ban ? `<p class="nho">${safe([t.ghi_chu, t.phien_ban && `bản ${t.phien_ban}`].filter(Boolean).join(", "))}</p>` : "",
    tin_tuc: news.length ? `<section id="tin" class="tin"><h2>Tin mới</h2><ul>${news.map((n) => `<li><time>${safe(n.ngay)}</time><b>${safe(n.tieu_de)}</b><p>${safe(n.noi_dung)}</p></li>`).join("")}</ul></section>` : "",
    hoi_dap: faq.length ? `<section class="tin"><h2>Phụ huynh hay hỏi</h2><div>${faq.map((q, n) => `<details${n === 0 ? " open" : ""}><summary>${safe(q.hoi)}</summary><p>${safe(q.dap)}</p></details>`).join("")}</div></section>` : "",
    lien_he_ro: contacts.length ? contacts.join(", ") : link(issues, "trang góp ý của Union"),
    lien_he: contacts.length ? `<div class="lien-he">${contacts.join("")}</div>` : "",
  };
  return fs.readFileSync(path.join(dir, file), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k] ?? "");
}
