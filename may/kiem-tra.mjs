/**
 * Checks everything in this repository and writes what the app downloads.
 *   node may/kiem-tra.mjs            check only
 *   node may/kiem-tra.mjs _trang     check, then write the files and danh-muc.json to _trang
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { homePage, webSkin } from "./trang-chu.mjs";
import { FORMAT, INDEX, indexProblem, jsonProblem, kindOf, setProblems } from "./rules.mjs";

const SHARED = ["giao-dien", "chu", "lop-1", "bai-hoc", "giong", "tranh"];

export function readAll(root) {
  const files = {}, json = new Map(), bad = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const real = `${dir}/${e.name}`, name = real.normalize("NFC");
      if (e.isDirectory()) { walk(real); continue; }
      if (e.name.startsWith(".") || e.name === "DOC-TOI.md") continue;
      if (!e.isFile() || !kindOf(name)) { bad.push(`${name}: tên hoặc loại file không dùng được`); continue; }
      const bytes = fs.readFileSync(path.join(root, real));
      if (name in files) { bad.push(`${name}: có hai file trùng tên`); continue; }
      files[name] = [createHash("sha256").update(bytes).digest("hex"), bytes.length, real];
      if (name.endsWith(".json")) {
        try {
          const v = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
          json.set(name, v);
          const p = jsonProblem(name, v);
          if (p) bad.push(`${name}: ${p}`);
        } catch (err) { bad.push(`${name}: sai cú pháp (thường là thiếu hoặc thừa dấu phẩy, dấu ngoặc kép). ${err.message}`); }
      } else if (!sound(name, bytes)) bad.push(`${name}: nội dung không đúng loại file`);
    }
  };
  for (const d of SHARED) if (fs.existsSync(path.join(root, d))) walk(d);
  bad.push(...setProblems(Object.keys(files), (p) => json.get(p)));
  return { files, bad };
}

/** A renamed file would be downloaded by everybody and play nowhere. */
function sound(name, b) {
  if (name.endsWith(".mp3")) return b.subarray(0, 3).toString("latin1") === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
  if (name.endsWith(".png")) return b.subarray(1, 4).toString("latin1") === "PNG";
  return b.subarray(8, 12).toString("latin1") === "WEBP";
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const { files, bad } = readAll(root);
  const index = { format: FORMAT, made: new Date().toISOString(), files: Object.fromEntries(Object.entries(files).map(([p, [h, n]]) => [p, [h, n]])) };
  const whole = bad.length === 0 && indexProblem(index);
  if (whole) bad.push(whole);
  // The home page people see in a browser; the app itself never reads it
  let privacy, talk, home = "";
  if (fs.existsSync(path.join(root, "trang-chu/khung.html"))) {
    const [owner, name] = (process.env.GITHUB_REPOSITORY ?? "ktruong-afk/storge-a").split("/");
    const base = `https://${owner.toLowerCase()}.github.io/${name}/`;
    try { home = homePage(root, base); privacy = homePage(root, base, "rieng-tu.html"); talk = homePage(root, base, "cong-dong.html"); } catch (e) { bad.push(`trang-chu/thong-tin.json: ${e.message}`); }
  }
  if (bad.length > 0) {
    for (const line of bad.slice(0, 50)) console.error(process.env.GITHUB_ACTIONS ? `::error::${line}` : `LỖI  ${line}`);
    console.error(`Có ${bad.length} chỗ cần sửa. App vẫn dùng bản đúng gần nhất.`);
    process.exit(1);
  }
  const out = process.argv[2];
  if (out) {
    const to = path.resolve(root, out);
    fs.rmSync(to, { recursive: true, force: true });
    for (const [name, [, , real]] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(to, name)), { recursive: true });
      fs.copyFileSync(path.join(root, real), path.join(to, name));
    }
    if (home) {
      fs.cpSync(path.join(root, "trang-chu"), path.join(to, "trang-chu"), { recursive: true, filter: (f) => !/\.(html|json)$/.test(f) && !/[\\/]canh$/.test(f) });
      const { painting } = webSkin(root);
      if (painting) { fs.mkdirSync(path.dirname(path.join(to, painting)), { recursive: true }); fs.copyFileSync(path.join(root, painting), path.join(to, painting)); }
      fs.writeFileSync(path.join(to, "index.html"), home);
      fs.writeFileSync(path.join(to, "rieng-tu.html"), privacy);
      fs.writeFileSync(path.join(to, "cong-dong.html"), talk);
      // The app itself, to try in a browser: made by scripts/noi-dung/web.mjs in the project
      if (fs.existsSync(path.join(root, "ung-dung/index.html"))) fs.cpSync(path.join(root, "ung-dung"), path.join(to, "ung-dung"), { recursive: true });
    }
    fs.writeFileSync(path.join(to, INDEX), JSON.stringify(index));
    // Without this GitHub leaves out names that begin with "_"
    fs.writeFileSync(path.join(to, ".nojekyll"), "");
  }
  console.log(`Đúng hết: ${Object.keys(files).length} file, ${(Object.values(files).reduce((n, f) => n + f[1], 0) / 1e6).toFixed(1)} MB.`);
}
