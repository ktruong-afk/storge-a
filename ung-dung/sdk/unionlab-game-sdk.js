/**
 * UNIONLAB Third-Party Game / VR Mini-App SDK (v1 — Zero Boilerplate)
 * ===============================================================
 * Drop-in browser SDK for 3rd-party HTML5 / Three.js / WebXR / Unity WebGL / Godot games.
 * Only 3 functions needed:
 *   1. const ctx = await UNIONLAB.ready();
 *   2. UNIONLAB.playAudio("con_cas.mp3");
 *   3. UNIONLAB.finish({ score: 95, expEarned: 30, completed: true });
 *
 * When opened directly in a standalone browser (outside UNIONLAB), `UNIONLAB.ready()`
 * automatically returns realistic Vietnamese mock items so developers can test
 * 100% locally with zero configuration.
 */
(function (global) {
  "use strict";

  var DEFAULT_MOCK_CONTEXT = {
    mode: "standalone-browser-mock",
    studentName: "Bé An (Dev Mock)",
    locale: "en",
    cate: "vnc5",
    voiceId: "thuy-dung",
    items: [
      { id: "vnc_w_ba_father", text: "ba", audioFile: "ba.mp3", meaning: "father / dad" },
      { id: "vnc_w_con_ca", text: "con cá", audioFile: "con_cas.mp3", meaning: "fish" },
      { id: "vnc_w_bong_hoa", text: "bông hoa", audioFile: "boong_hoa.mp3", meaning: "flower" },
      { id: "vnc_w_dep", text: "đẹp", audioFile: "ddepj.mp3", meaning: "beautiful" },
    ],
  };

  var isEmbedded = false;
  try {
    isEmbedded = global.parent && global.parent !== global;
  } catch (_) {
    isEmbedded = true;
  }

  var cachedContext = null;

  function ready(customMock) {
    if (cachedContext) return Promise.resolve(cachedContext);
    var fallback = Object.assign({}, DEFAULT_MOCK_CONTEXT, customMock || {});

    if (!isEmbedded) {
      cachedContext = fallback;
      console.info("[UNIONLAB SDK] Running standalone in browser — using mock context.", cachedContext);
      return Promise.resolve(cachedContext);
    }

    return new Promise(function (resolve) {
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          cachedContext = fallback;
          resolve(cachedContext);
        }
      }, 1500);

      function onMessage(event) {
        if (event.source !== global.parent) return;
        var msg = event && event.data;
        if (!msg || msg.channel !== "UNIONLAB_MINI_APP" || msg.type !== "UNIONLAB_CONTEXT") return;
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          global.removeEventListener("message", onMessage);
          cachedContext = Object.assign({}, fallback, msg.payload || {}, { mode: "unionlab-sandbox" });
          resolve(cachedContext);
        }
      }

      global.addEventListener("message", onMessage);
      global.parent.postMessage({ channel: "UNIONLAB_MINI_APP", type: "UNIONLAB_INIT", sdkVersion: "1.0.0" }, "*");
    });
  }

  function playAudio(audioFileOrText, fallbackText) {
    if (isEmbedded) {
      global.parent.postMessage(
        {
          channel: "UNIONLAB_MINI_APP",
          type: "UNIONLAB_PLAY_AUDIO",
          payload: { audioFile: String(audioFileOrText || ""), text: String(fallbackText || audioFileOrText || "") },
        },
        "*"
      );
      return;
    }

    // Standalone browser preview fallback via Web Speech API
    if ("speechSynthesis" in global) {
      global.speechSynthesis.cancel();
      var spoken = String(fallbackText || audioFileOrText || "").replace(/\.mp3$/i, "").replace(/_/g, " ");
      var u = new SpeechSynthesisUtterance(spoken);
      u.lang = "vi-VN";
      global.speechSynthesis.speak(u);
    }
  }

  function finish(result) {
    var payload = Object.assign(
      { score: 100, expEarned: 25, completed: true, finishedAt: new Date().toISOString() },
      result || {}
    );
    if (isEmbedded) {
      global.parent.postMessage({ channel: "UNIONLAB_MINI_APP", type: "UNIONLAB_FINISH", payload: payload }, "*");
    } else {
      console.info("[UNIONLAB SDK] Standalone finish():", payload);
    }
    return payload;
  }

  global.UNIONLAB = {
    sdkVersion: "1.0.0",
    ready: ready,
    playAudio: playAudio,
    finish: finish,
  };
  global.MANB = global.UNIONLAB; // giữ tên cũ để game đã viết theo MANB vẫn chạy
})(window);
