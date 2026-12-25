// The talk on the Community page. Everything people wrote goes on screen as text, never as HTML.
(() => {
  const SERVER = document.body.dataset.mayChu.replace(/\/+$/, "");
  if (!SERVER) return;
  const $ = (id) => document.getElementById(id), area = $("khu"), meButton = $("toi"), writeButton = $("viet");
  const TOKEN = "unionlab-tk-token", VERIFIER = "unionlab-tk-verifier";
  const KINDS = { "hoi": "Hỏi đáp", "chia-se": "Chia sẻ", "gop-y": "Góp ý sửa" }, ROLES = { "phu-huynh": "Phụ huynh", "thay-co": "Thầy cô", "gop-bai": "Người góp bài" };
  const COLOURS = { chao: "#BFE3FF", yeu: "#FFD3E2", vay: "#D8F5C8", "co-vu": "#FFE7A3", hoc: "#DCD0FF", sao: "#FFD9B8" };
  const ERRORS = {
    "mat-mang": "Chưa kết nối được. Bạn xem lại mạng rồi thử lại nhé.", "email-sai": "Địa chỉ email chưa đúng.", "ma-sai": "Mã chưa đúng. Bạn xem lại nhé.", "ma-het-han": "Mã này không dùng được nữa. Bạn lấy mã mới nhé.",
    "cho-mot-lat": "Bạn làm hơi nhanh. Chờ một lát rồi thử lại nhé.", "khong-gui-duoc-thu": "Chưa gửi được thư. Bạn thử lại sau nhé.", "ngan-qua": "Bạn viết dài thêm một chút nhé.", "bi-khoa": "Tài khoản này không viết bài được nữa.",
    "da-dong": "Bài này đã đóng, không trả lời thêm được.", "khong-co": "Bài này không còn nữa.", "chua-dang-nhap": "Bạn đăng nhập lại nhé.",
  };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* signed in until the page closes */ } } };
  let token = store.get(TOKEN) || "", me = null, view = { kind: "", q: "", waiting: false }, turn = 0;

  /** h("p", { class: "x" }, "text", child) */
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props ?? {})) {
      if (v === false || v == null) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v; else e.setAttribute(k, v === true ? "" : v);
    }
    e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
    return e;
  }
  async function api(method, path, body) {
    let r, v;
    try {
      r = await fetch(SERVER + path, { method, cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(25000), headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
      v = await r.json();
    } catch { throw new Error("mat-mang"); }
    if (r.status === 401 && token) { token = ""; store.set(TOKEN, ""); me = null; drawMe(); if (method === "GET") return api(method, path); }
    if (!r.ok) throw new Error(v.error);
    return v;
  }
  const say = (e) => ERRORS[e.message] ?? "Có lỗi, chưa làm được. Bạn thử lại sau nhé.";
  const ago = (iso) => { const m = (Date.now() - new Date(iso)) / 60000; return m < 1 ? "vừa xong" : m < 60 ? `${Math.floor(m)} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : m < 10080 ? `${Math.floor(m / 1440)} ngày trước` : new Date(iso).toLocaleDateString("vi-VN"); };
  /** Text with its web addresses made into links. */
  const linked = (text) => text.split(/(https?:\/\/[^\s<>"]+)/g).map((x, i) => (i % 2 ? h("a", { href: x, target: "_blank", rel: "nofollow ugc noopener noreferrer" }, x) : x));

  /* ── Boxes on top of the page ── */
  function box(title, build) {
    const close = () => d.close(), d = h("dialog", { class: "hop", "aria-label": title, onclose: () => d.remove() });
    d.append(build(close, (...kids) => d.replaceChildren(...kids))); document.body.append(d); d.showModal(); return d;
  }
  /** A form that shows what went wrong and cannot be sent twice. */
  function form(send, submit, close, ...kids) {
    const wrong = h("p", { class: "cd-loi", role: "alert", hidden: true }), button = h("button", { class: "nut" }, submit);
    const f = h("form", { novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); button.disabled = true; wrong.hidden = true;
      try { await send(new FormData(f)); } catch (err) { wrong.textContent = err.show ?? say(err); wrong.hidden = false; }
      button.disabled = false;
    } }, ...kids, wrong, h("div", { class: "hang" }, close && h("button", { type: "button", class: "nut trang", onclick: close }, "Để sau"), button));
    return f;
  }
  const tell = (text) => Object.assign(new Error("x"), { show: text });

  async function enter(v) { token = v.token; store.set(TOKEN, token); me = v.user; drawMe(); show(); }
  function signIn(then) {
    box("Đăng nhập", (close, put) => {
      const wait = h("div", { class: "hop-in" }, h("p", {}, "Đang kết nối…"));
      const done = async (v) => { await enter(v); close(); if (!me.name) nameBox(then); else then?.(); };
      api("GET", "/v1/methods").then((ways) => {
        const adult = h("input", { type: "checkbox", name: "adult" }), need = () => { if (!adult.checked) throw tell("Bạn đánh dấu vào ô ở trên trước nhé."); };
        const googleWrong = h("p", { class: "cd-loi", role: "alert", hidden: true });
        const google = ways.google && h("button", { type: "button", class: "nut trang", onclick: async () => {
          try { need(); await startGoogle(); } catch (e) { googleWrong.textContent = e.show ?? say(e); googleWrong.hidden = false; }
        } }, "Tiếp tục với Google");
        const email = h("input", { type: "email", name: "email", autocomplete: "email", maxlength: 200 });
        const top = [h("h2", {}, "Đăng nhập"), h("p", {}, "Dùng chung tài khoản với app Union. Đọc bài thì không cần đăng nhập."),
          h("label", { class: "dau-o" }, adult, h("span", {}, "Tôi từ 18 tuổi trở lên và đồng ý với ", h("a", { href: "rieng-tu.html", target: "_blank" }, "chính sách riêng tư"), ".")), google, googleWrong];
        if (!ways.email) { put(h("div", { class: "hop-in" }, ...top.filter(Boolean), h("div", { class: "hang" }, h("button", { type: "button", class: "nut trang", onclick: close }, "Để sau")))); return; }
        put(form(async () => {
          need();
          const { id } = await api("POST", "/v1/email/start", { email: email.value, adult: true, lang: "vi" });
          const code = h("input", { class: "ma", name: "code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: 8 });
          put(form(async () => done(await api("POST", "/v1/email/check", { id, code: code.value })), "Đăng nhập", close, h("h2", {}, "Nhập mã"),
            h("p", {}, `Mã 6 số đã gửi tới ${email.value.trim()}. Nếu chưa thấy, bạn xem trong mục thư rác.`), ways.trial && h("p", { class: "cd-luu" }, "Đang chạy thử trên máy này: mã nằm trong cửa sổ đen, không gửi thư thật."), h("label", {}, "Mã", code)));
          code.focus();
        }, "Gửi mã đăng nhập", close, ...top, h("label", {}, "Email của bạn", email)));
      }, (e) => put(h("div", { class: "hop-in" }, h("p", { class: "cd-loi" }, say(e)), h("div", { class: "hang" }, h("button", { type: "button", class: "nut", onclick: close }, "Đóng")))));
      return wait;
    });
  }
  const b64 = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  async function startGoogle() {
    const verifier = b64(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    const { url } = await api("POST", "/v1/google/start", { challenge, back: location.origin + location.pathname, lang: "vi", adult: true });
    if (!url.startsWith("https://accounts.google.com/")) throw new Error("x");
    sessionStorage.setItem(VERIFIER, verifier); location.assign(url);
  }
  function nameBox(then) {
    box("Tên của bạn", (close) => {
      const name = h("input", { name: "name", maxlength: 40, value: me.name, autocomplete: "nickname" });
      const kinds = Object.entries(ROLES).map(([k, t]) => h("label", {}, h("input", { type: "radio", name: "kind", value: k, checked: me.kind === k }), h("span", {}, t)));
      const f = form(async (d) => {
        if (!name.value.trim()) throw tell("Bạn cho mọi người biết tên để gọi nhé.");
        me = (await api("POST", "/v1/me", { name: name.value, kind: d.get("kind") ?? "" })).user; drawMe(); close(); if (then) then(); else show();
      }, "Lưu", close, h("h2", {}, me.name ? "Tài khoản của tôi" : "Mọi người gọi bạn là gì?"), h("p", {}, "Tên này ai cũng thấy. Email của bạn thì không ai thấy. Đừng ghi tên bé."), h("label", {}, "Tên", name), h("fieldset", { class: "kieu" }, h("legend", {}, "Bạn là"), ...kinds),
        me.name && h("p", {}, h("button", { type: "button", class: "cd-nho", onclick: async () => { await api("POST", "/v1/signout", {}).catch(() => {}); token = ""; store.set(TOKEN, ""); me = null; drawMe(); close(); show(); } }, "Đăng xuất")));
      return f;
    });
  }
  const ready = (then) => (!me ? signIn(then) : !me.name ? nameBox(then) : then());
  function drawMe() { meButton.hidden = false; writeButton.hidden = false; meButton.textContent = me ? me.name || "Tài khoản" : "Đăng nhập"; }
  meButton.addEventListener("click", () => (me ? nameBox() : signIn()));
  writeButton.addEventListener("click", () => ready(() => box("Viết bài", (close) => {
    const title = h("input", { name: "title", maxlength: 120 }), text = h("textarea", { name: "text", maxlength: 4000 });
    return form(async (d) => {
      if (title.value.trim().length < 5 || text.value.trim().length < 5) throw new Error("ngan-qua");
      const { id } = await api("POST", "/v1/talk/new", { kind: d.get("kind"), title: title.value, text: text.value });
      close(); location.hash = `bai=${id}`;
    }, "Đăng", close, h("h2", {}, "Viết bài"), h("fieldset", { class: "kieu" }, h("legend", {}, "Loại bài"), ...Object.entries(KINDS).map(([k, t], i) => h("label", {}, h("input", { type: "radio", name: "kind", value: k, checked: view.kind ? view.kind === k : i === 0 }), h("span", {}, t)))),
      h("label", {}, "Tiêu đề", title), h("label", {}, "Nội dung", text), h("p", {}, "Đừng ghi tên, trường lớp hay thông tin riêng của bé."));
  })));

  /* ── The list and one topic ── */
  const tags = (t) => [t.pinned && h("span", { class: "nhan" }, "Ghim"), h("span", { class: `nhan ${t.kind}` }, KINDS[t.kind]), t.done && h("span", { class: "nhan xong" }, t.kind === "gop-y" ? "Đã sửa" : "Đã xong"), t.state === "wait" && h("span", { class: "nhan cho" }, "Chờ duyệt")];
  async function list(from = 0, into) {
    const my = ++turn, q = new URLSearchParams({ kind: view.kind, q: view.q, from, ...(view.waiting ? { waiting: 1 } : {}) });
    let v;
    try { v = await api("GET", `/v1/talk?${q}`); } catch (e) { if (my === turn) area.replaceChildren(h("p", { class: "cd-trong" }, `${say(e)} `, h("button", { type: "button", class: "cd-nho", onclick: () => list() }, "Thử lại"))); return; }
    if (my !== turn) return;
    const rows = v.topics.map((t) => h("li", {}, h("a", { href: `#bai=${t.id}` }, h("span", { class: "cd-tin" }, ...tags(t)), h("b", {}, t.title), t.text && h("p", {}, t.text), h("span", { class: "cd-tin" }, t.by.name, h("span", {}, ago(t.last)), h("span", {}, t.replies ? `${t.replies} trả lời` : "Chưa có trả lời"), t.thanks > 0 && h("span", {}, `${t.thanks} cảm ơn`)))));
    const more = v.next && h("button", { type: "button", class: "cd-nho", style: "margin-top:14px", onclick: (e) => { const ul = e.target.previousElementSibling; e.target.remove(); void list(v.next, ul); } }, "Xem thêm");
    if (into) { into.append(...rows); if (more) into.after(more); return; }
    const pick = (label, on, change) => h("button", { type: "button", "aria-pressed": String(on), onclick: () => { Object.assign(view, change); void list(); } }, label);
    const find = h("input", { type: "search", value: view.q, placeholder: "Tìm bài", "aria-label": "Tìm bài", maxlength: 100 });
    area.replaceChildren(h("div", { class: "cd-loc" }, pick("Tất cả", !view.kind && !view.waiting, { kind: "", waiting: false }), ...Object.entries(KINDS).map(([k, t]) => pick(t, view.kind === k && !view.waiting, { kind: k, waiting: false })), v.waiting !== undefined && pick(`Chờ duyệt (${v.waiting})`, view.waiting, { kind: "", waiting: true }),
      h("form", { role: "search", onsubmit: (e) => { e.preventDefault(); view.q = find.value.trim(); void list(); } }, find)),
      rows.length ? h("ul", { class: "cd-ds" }, ...rows) : h("p", { class: "cd-trong", style: "margin-top:16px" }, view.waiting ? "Không có bài nào chờ duyệt." : view.q ? "Không tìm thấy bài nào. Bạn thử từ khác nhé." : "Chưa có bài nào. Bạn viết bài đầu tiên nhé."), more || "");
  }
  async function topic(id) {
    const my = ++turn;
    let t;
    try { t = (await api("GET", `/v1/talk/topic?id=${encodeURIComponent(id)}`)).topic; } catch (e) { if (my === turn) area.replaceChildren(back(), h("p", { class: "cd-trong", style: "margin-top:12px" }, say(e))); return; }
    if (my !== turn) return;
    const again = () => topic(id);
    const act = (path, body) => async (e) => { e.target.disabled = true; try { await api("POST", path, body); await (path.endsWith("remove") && !body.reply ? (location.hash = "", undefined) : again()); } catch (err) { e.target.disabled = false; alertBox(say(err)); } };
    const card = (x, isTopic) => {
      const at = isTopic ? { id } : { id, reply: x.id };
      const small = (label, on) => h("button", { type: "button", class: "cd-nho", onclick: on }, label);
      const sure = (text, go) => (e) => box("Xác nhận", (close) => h("div", { class: "hop-in" }, h("p", {}, text), h("div", { class: "hang" }, h("button", { type: "button", class: "nut trang", onclick: close }, "Thôi"), h("button", { type: "button", class: "nut", onclick: () => { close(); void go(e); } }, "Đồng ý"))));
      const admin = (what, label, ask) => small(label, ask ? sure(ask, act("/v1/talk/admin", { ...at, do: what })) : act("/v1/talk/admin", { ...at, do: what }));
      return h("article", { class: "cd-the" },
        isTopic && h("div", { class: "cd-tin" }, ...tags(t)), isTopic && h("h2", {}, t.title),
        x.by.name && h("div", { class: "cd-nguoi" }, h("span", { class: "cd-mat", style: `background-color:${COLOURS[x.by.avatar] ?? COLOURS.chao}`, "aria-hidden": "true" }), h("span", {}, h("b", {}, x.by.name), h("span", {}, [x.by.admin ? "Nhóm Union" : ROLES[x.by.kind], ago(x.at)].filter(Boolean).join(" · ")))),
        x.text && h("p", { class: "cd-chu" }, ...linked(x.text)),
        x.state === "wait" && h("p", { class: "cd-luu" }, x.mine ? "Bài đang chờ nhóm Union duyệt. Trong lúc này chỉ bạn thấy." : `Đang chờ duyệt${x.reports ? `, có ${x.reports} người báo cáo` : ""}.`),
        x.by.name && h("div", { class: "cd-lam" },
          x.state === "ok" && !x.mine && h("button", { type: "button", class: "cd-nho", "aria-pressed": String(x.thanked), onclick: (e) => ready(() => act("/v1/talk/thank", at)(e)) }, x.thanks ? `Cảm ơn (${x.thanks})` : "Cảm ơn"),
          x.mine && x.thanks > 0 && h("span", { class: "cd-tin" }, `${x.thanks} người cảm ơn`),
          !x.mine && !me?.admin && small("Báo cáo", (e) => ready(() => sure("Báo cho nhóm Union bài này không phù hợp?", async (ev) => { await act("/v1/talk/report", at)(ev); alertBox("Cảm ơn bạn. Nhóm Union sẽ xem."); })(e))),
          (x.mine || me?.admin) && small("Xóa", sure("Xóa hẳn, không lấy lại được. Bạn chắc chứ?", act("/v1/talk/remove", at))),
          me?.admin && x.state === "wait" && admin("ok", "Duyệt"), me?.admin && x.state === "ok" && !x.mine && admin("hide", "Ẩn"),
          me?.admin && isTopic && [admin("pin", t.pinned ? "Bỏ ghim" : "Ghim"), admin("done", t.done ? "Bỏ dấu đã xong" : t.kind === "gop-y" ? "Đã sửa" : "Đã xong"), admin("lock", t.locked ? "Mở lại" : "Đóng bài")],
          me?.admin && !x.mine && !x.by.admin && admin("ban", "Khóa người này", `Không cho ${x.by.name} viết bài nữa, và ẩn bài này?`)));
    };
    const text = h("textarea", { name: "text", maxlength: 2000, "aria-label": "Trả lời", placeholder: "Viết trả lời" });
    const answer = t.locked && !me?.admin ? h("p", { class: "cd-trong" }, "Bài này đã đóng, không trả lời thêm được.")
      : me ? Object.assign(form(() => new Promise((ok, no) => ready(() => api("POST", "/v1/talk/reply", { id, text: text.value }).then(again).then(ok, no))), "Trả lời", null, text), { className: "cd-the cd-tra" })
      : h("p", { class: "cd-trong" }, h("button", { type: "button", class: "nut", onclick: () => signIn(again) }, "Đăng nhập để trả lời"));
    area.replaceChildren(h("div", { class: "cd-bai" }, back(), card(t, true), ...t.list.map((r) => card(r, false)), answer));
  }
  const back = () => h("p", { style: "margin:0" }, h("a", { href: "#trao-doi", class: "cd-nho", style: "display:inline-flex;align-items:center;text-decoration:none" }, "Tất cả bài"));
  const alertBox = (text) => box("Union", (close) => h("div", { class: "hop-in" }, h("p", {}, text), h("div", { class: "hang" }, h("button", { type: "button", class: "nut", onclick: close }, "Đóng"))));
  function show() { const id = /^#bai=(t[0-9a-f]{16})$/.exec(location.hash)?.[1]; return id ? topic(id) : list(); }
  let shownTopic = /^#bai=/.test(location.hash);
  addEventListener("hashchange", () => { const now = /^#bai=/.test(location.hash); if (now || shownTopic) { void show(); if (now) $("trao-doi").scrollIntoView(); } shownTopic = now; });

  (async () => {
    const ticket = /^#dang-nhap=([\w-]+)$/.exec(location.hash)?.[1];
    if (ticket) {
      history.replaceState(null, "", location.pathname);
      try { if (ticket === "loi") throw new Error("google"); await enter(await api("POST", "/v1/ticket", { ticket, verifier: sessionStorage.getItem(VERIFIER) ?? "" })); sessionStorage.removeItem(VERIFIER); if (!me.name) nameBox(); return; } catch { alertBox("Chưa đăng nhập được bằng Google. Bạn thử lại nhé."); }
    }
    if (token) await api("GET", "/v1/me").then((v) => { me = v.user; }, () => {});
    drawMe(); await show();
  })();
})();
