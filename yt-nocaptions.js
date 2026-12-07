/* yt-nocaptions.js — 제주그래퍼 사이트 전역 자막(YouTube CC) 끄기
   사이트의 모든 유튜브 임베드에서 켜고 끌 수 있는 자막(CC)이 기본으로 나오지 않게 한다.
   방법: YouTube IFrame 임베드에 postMessage 로 자막 모듈을 unload 한다.
   - cc_load_policy=1(강제표시)이 있어도, 없더라도 런타임에서 cc_load_policy=0 으로 맞추고 꺼준다.
   - 다국어 자막(SRT)이 올라간 영상은 '재생 직후' 자막 모듈이 뒤늦게 다시 올라와
     한 번만 끄면 되살아난다 → 재생이 시작되면 15초 동안 반복해서 끈다.
   - ★ new YT.Player(기존 iframe).unloadModule() 은 이미 로드가 끝난 iframe 에서
     듣지 않는 경우가 있어(2026-12-08 남해해성고에서 확인) 신뢰하지 않는다.
     대신 iframe.contentWindow 로 직접 postMessage 하는 '검증된' 방식만 쓴다.
   - 잠금(복호화 후 삽입) 등 나중에 생기는 iframe 도 childList 관찰로 처리.
   - 보는 사람의 유튜브 계정 '항상 자막 표시' 설정과 무관하게 꺼진다.
   ※ 영상 화면에 '구워 넣은'(burned-in) 자막은 영상 픽셀의 일부라 여기서 끌 수 없다. */
(function () {
  "use strict";
  var API = "https://www.youtube.com/iframe_api";
  function isYT(s) { return /\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//.test(s || ""); }

  function normalize(f) {
    var s = f.getAttribute("src") || "";
    if (!isYT(s)) return;
    var o = s;
    // cc_load_policy=1(강제표시)은 0으로, 아예 없으면 0을 추가(기본 끔 명시)
    if (/[?&]cc_load_policy=1(&|$)/.test(s)) s = s.replace(/([?&])cc_load_policy=1(&|$)/, "$1cc_load_policy=0$2");
    else if (!/[?&]cc_load_policy=/.test(s)) s += (s.indexOf("?") < 0 ? "?" : "&") + "cc_load_policy=0";
    if (!/[?&]enablejsapi=1(&|$)/.test(s)) s += (s.indexOf("?") < 0 ? "?" : "&") + "enablejsapi=1";
    if (s !== o) f.setAttribute("src", s); // 최초 1회만 바뀜(그 뒤엔 동일 → 재설정/루프 없음)
  }

  // 자막 끄기는 반드시 iframe 의 contentWindow 로 '직접' postMessage 한다(검증된 방식).
  function rawKill(win) {
    if (!win) return;
    var send = function (func, args) {
      try { win.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*"); } catch (e) {}
    };
    send("unloadModule", ["captions"]);
    send("unloadModule", ["cc"]);
    send("setOption", ["captions", "track", {}]);
  }

  // 재생이 시작되면 자막 모듈이 뒤늦게 올라오므로 15초 동안 1초 간격(+초기 빠른 몇 번)으로 반복해 끈다.
  var recent = []; // [{win, t}] 짧은 시간 내 중복 호출 억제
  function killSeq(win) {
    if (!win) return;
    var now = Date.now();
    for (var i = 0; i < recent.length; i++) {
      if (recent[i].win === win && now - recent[i].t < 1000) return;
    }
    recent.push({ win: win, t: now });
    if (recent.length > 24) recent.shift();
    rawKill(win);
    setTimeout(function () { rawKill(win); }, 300);
    setTimeout(function () { rawKill(win); }, 800);
    var n = 0;
    var iv = setInterval(function () { n++; rawKill(win); if (n >= 15) clearInterval(iv); }, 1000);
  }

  // 모든 유튜브 iframe 이 보내는 상태 메시지를 듣고, 재생/버퍼링이 되면 끈다.
  function onMessage(ev) {
    if (!ev || !ev.source) return;
    var d;
    try { d = JSON.parse(ev.data); } catch (e) { return; }
    if (!d) return;
    if (d.event === "onReady") { rawKill(ev.source); return; }
    if (d.event === "onApiChange" || d.event === "apiInfoDelivery") { rawKill(ev.source); return; }
    if (d.event === "infoDelivery" && d.info && typeof d.info.playerState !== "undefined") {
      if (d.info.playerState === 1 || d.info.playerState === 3) killSeq(ev.source); // 1=PLAYING, 3=BUFFERING
    }
  }
  window.addEventListener("message", onMessage);

  function attach(f) {
    if (!f || f.__nocap) return;
    if (!isYT(f.getAttribute("src"))) return;
    normalize(f);
    f.__nocap = true;
    var w = f.contentWindow;
    // 상태 메시지(infoDelivery) 수신을 시작시키는 핸드셰이크 — YT.Player 없이도 동작하게.
    var listen = function () { try { w.postMessage(JSON.stringify({ event: "listening", id: f.id || "", channel: "widget" }), "*"); } catch (e) {} };
    listen();
    [200, 600, 1200, 2500].forEach(function (ms) { setTimeout(listen, ms); });
    // 초기 기본 끔
    rawKill(w);
    [500, 1500].forEach(function (ms) { setTimeout(function () { rawKill(w); }, ms); });
    // YT.Player 가 있으면 핸드셰이크 보강용으로만 붙인다(끄기 자체는 위 postMessage 가 담당).
    if (window.YT && YT.Player) {
      try {
        new YT.Player(f, {
          events: {
            onReady: function (e) { try { rawKill(e.target.getIframe().contentWindow); } catch (x) { rawKill(w); } },
            onApiChange: function (e) { try { rawKill(e.target.getIframe().contentWindow); } catch (x) { rawKill(w); } },
            onStateChange: function (e) {
              if (e.data === 1 || e.data === 3) { try { killSeq(e.target.getIframe().contentWindow); } catch (x) { killSeq(w); } }
            }
          }
        });
      } catch (e) {}
    }
  }

  function scan() {
    var ifr = document.getElementsByTagName("iframe");
    for (var i = 0; i < ifr.length; i++) {
      if (isYT(ifr[i].getAttribute("src"))) attach(ifr[i]);
    }
  }

  if (!window.YT && !document.querySelector('script[src*="iframe_api"]')) {
    var t = document.createElement("script");
    t.src = API; (document.head || document.documentElement).appendChild(t);
  }
  var prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    if (typeof prev === "function") { try { prev(); } catch (e) {} }
    scan();
  };

  function start() {
    scan();
    try {
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          if (muts[i].addedNodes && muts[i].addedNodes.length) { scan(); return; }
        }
      });
      mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
