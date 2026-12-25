/**
 * What the content repository may hold. The app, scripts/noi-dung/xuat.mjs and the check that runs on
 * GitHub (scripts/noi-dung/kho/may/kiem-tra.mjs) all use this one file.
 * Content is data only: no page and no script, so nothing downloaded can run.
 */
import { inUseProblem, SKIN_IN_USE, skinProblem } from "./skin.mjs";

export const INDEX = "danh-muc.json";
export const FORMAT = 1;

const NAME = "[\\p{L}\\p{N}_][\\p{L}\\p{N}_ -]{0,119}";
const KINDS = [
  ["chu", /^chu\/[a-z]{2}(-[A-Za-z]{2,4})?\.json$/, 1e6],
  ["lop1", /^lop-1\/tap-1\.json$/, 4e6],
  ["bia", /^lop-1\/bia\.json$/, 1e5],
  ["giao-dien", /^giao-dien\/[a-z0-9-]{1,40}\.json$/, 1e4],
  ["danh-muc", new RegExp(`^bai-hoc/${NAME}/category\\.json$`, "u"), 1e5],
  ["bai", new RegExp(`^bai-hoc/${NAME}/${NAME}/manifest\\.json$`, "u"), 1e5],
  ["muc", new RegExp(`^bai-hoc/${NAME}/${NAME}/items\\.json$`, "u"), 2e6],
  ["tieng-bai", new RegExp(`^bai-hoc/${NAME}/${NAME}/audio/${NAME}\\.mp3$`, "u"), 2e6],
  ["giong", new RegExp(`^giong/${NAME}\\.mp3$`, "u"), 2e6],
  ["tranh", new RegExp(`^tranh/${NAME}\\.(webp|png)$`, "u"), 1e6],
];
const MAX_FILES = 20000, MAX_TOTAL = 800e6;

/** The kind of a file, or null when the app has no use for it. */
export const kindOf = (path) => (path === path.normalize("NFC") && KINDS.find(([, shape]) => shape.test(path))?.[0]) || null;
/**
 * The set a file is downloaded with: one lesson, or the whole grade 1 set. Null for what everybody gets:
 * names and descriptions for the Community list, and words on screen.
 */
export function packOf(path) {
  const kind = kindOf(path);
  if (kind === "lop1") return "lop-1";
  return kind === "muc" ? path.slice(0, path.lastIndexOf("/")) : kind === "tieng-bai" ? path.split("/").slice(0, 3).join("/") : null;
}
export const isAudio = (path) => path.endsWith(".mp3");
const maxSize = (path) => KINDS.find(([, shape]) => shape.test(path))[2];

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const texts = (v) => Array.isArray(v) && v.every((x) => typeof x === "string" && x);

/** Why the list of files cannot be used, or null. */
export function indexProblem(index) {
  if (!isObj(index) || index.format !== FORMAT || !isObj(index.files) || typeof index.made !== "string") return "danh mục không đúng dạng";
  const files = Object.entries(index.files);
  if (files.length === 0 || files.length > MAX_FILES) return "số file không hợp lệ";
  let total = 0;
  for (const [path, info] of files) {
    if (!kindOf(path)) return `${path}: không phải file nội dung`;
    if (!Array.isArray(info) || !/^[0-9a-f]{64}$/.test(info[0]) || !(info[1] > 0 && info[1] <= maxSize(path))) return `${path}: sai cỡ hoặc mã kiểm`;
    total += info[1];
  }
  return total > MAX_TOTAL ? "tổng dung lượng quá lớn" : null;
}

/** Why one text file cannot be used, or null. */
export function jsonProblem(path, v) {
  switch (kindOf(path)) {
    case "chu": return isObj(v) && Object.values(v).every((x) => typeof x === "string") ? null : "mỗi dòng phải là \"mã\": \"chữ\"";
    case "giao-dien": return path === SKIN_IN_USE ? inUseProblem(v) : skinProblem(v);
    case "danh-muc": return isObj(v) && typeof v.title === "string" && Number.isFinite(v.order) && texts(v.subLessonIds) ? null : "danh mục cần title, order, subLessonIds";
    case "bia": return isObj(v) && typeof v.title === "string" && Number.isInteger(v.lessons) && v.lessons > 0 ? null : "bìa cần title và số bài (lessons)";
    case "bai": return isObj(v) && typeof v.title === "string" && v.title ? null : "bài học cần title";
    case "muc": {
      if (!Array.isArray(v) || v.length === 0) return "bài học chưa có mục nào";
      const bad = v.findIndex((x) => !isObj(x) || typeof x.id !== "string" || typeof x.label !== "string" || typeof x.value !== "string");
      if (bad >= 0) return `mục thứ ${bad + 1} thiếu id, label hoặc value`;
      return new Set(v.map((x) => x.id)).size === v.length ? null : "có hai mục trùng id";
    }
    case "lop1": {
      if (!isObj(v) || typeof v.title !== "string" || !Array.isArray(v.lessons) || v.lessons.length === 0 || !isObj(v.items)) return "thiếu title, lessons hoặc items";
      for (const l of v.lessons) {
        if (!isObj(l) || !Number.isInteger(l.no)) return "có bài thiếu số thứ tự";
        if (typeof l.title !== "string" || typeof l.cover !== "string" || typeof l.sentence !== "string" || !texts(l.new) || !texts(l.words) || !l.words.length || !texts(l.write)) return `Bài ${l.no}: thiếu title, cover, new, words, sentence hoặc write`;
        const missing = l.words.find((w) => !isObj(v.items[w]));
        if (missing) return `Bài ${l.no}: chưa có ghi chú cho "${missing}"`;
      }
      return null;
    }
    default: return "không phải file nội dung";
  }
}

/** What one file alone cannot show: a lesson without its other half, a category naming a lesson that is not there. */
export function setProblems(files, jsonOf) {
  const out = [], all = new Set(files);
  if (all.has("lop-1/tap-1.json") !== all.has("lop-1/bia.json")) out.push("lop-1: cần đủ cả tap-1.json và bia.json");
  else if (all.has("lop-1/bia.json") && jsonOf("lop-1/bia.json")?.lessons !== jsonOf("lop-1/tap-1.json")?.lessons?.length) out.push("lop-1/bia.json: số bài khác với tap-1.json");
  if (all.has(SKIN_IN_USE)) for (const [k, id] of Object.entries(jsonOf(SKIN_IN_USE) ?? {})) if (typeof id === "string" && !all.has(`giao-dien/${id}.json`)) out.push(`${SKIN_IN_USE}: "${k}" chọn bộ "${id}" nhưng chưa có file giao-dien/${id}.json`);
  for (const p of files) {
    const kind = kindOf(p), dir = p.slice(0, p.lastIndexOf("/"));
    if (kind === "bai" && !all.has(`${dir}/items.json`)) out.push(`${p}: thiếu items.json`);
    if (kind === "muc" && !all.has(`${dir}/manifest.json`)) out.push(`${p}: thiếu manifest.json`);
    if (kind === "bai" && !all.has(`${dir.slice(0, dir.lastIndexOf("/"))}/category.json`)) out.push(`${p}: thư mục danh mục chưa có category.json`);
    if (kind === "danh-muc") for (const id of jsonOf(p)?.subLessonIds ?? []) if (!all.has(`${dir}/${id}/manifest.json`)) out.push(`${p}: chưa có bài "${id}"`);
  }
  return out;
}
