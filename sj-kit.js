/* sj-kit.js — 숏제주 공통 도구 (2026-12-01)
   1) 소개 페이지(/shortjeju/<slug>/)의 유튜브 영상 아래마다 「이 영상 수정 요청하기」
      → /shortjeju.html#revise=<게시물id>&v=<영상id>&t=<지금 본 시각> (게시판 수정 요청 화면으로 바로)
      게시물 id 는 <meta name="sj-post" content="SJ…"> 에서 읽는다(없으면 제목 찾기 화면으로).
   2) 「이 페이지 HTML로 받기」 — 이미지·CSS 를 안에 넣은 파일 하나로 저장(인터넷 없이 열림, 영상은 온라인일 때 재생).
   3) 다른 페이지가 쓰는 함수: window.sjKit.time(iframe) / .pause(iframe) / .savePage(url, name, btn)
   자동 표시는 /shortjeju/ 아래 페이지에서만(또는 <meta name="sj-kit" content="auto">). 넣기: tools/add_sjkit.py (jg.sh 배포 때 자동). */
(function () {
  "use strict";
  if (window.sjKit) return;
  var SITE = "https://jejugrapher.com";

  /* ---- 유튜브 재생 시각 추적: 플레이어가 부모 창에 보내는 infoDelivery 메시지를 듣는다 ---- */
  var times = new WeakMap();
  window.addEventListener("message", function (e) {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    var d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; }
    if (!d || !d.info || typeof d.info.currentTime !== "number") return;
    var fs = document.getElementsByTagName("iframe");
    for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === e.source) { times.set(fs[i], d.info.currentTime); break; }
  });
  function ytId(src) { var m = String(src || "").match(/youtube(?:-nocookie)?\.com\/(?:embed|shorts)\/([\w-]{11})/); return m ? m[1] : ""; }
  function time(f) { var t = times.get(f); return typeof t === "number" ? Math.floor(t) : null; }
  function pause(f) { try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*"); } catch (e) {} }
  function tfmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  // enablejsapi 가 없는 임베드엔 붙여서 시각 메시지가 오게 한다(자막 끄기 스크립트도 같은 일을 함 — 중복 무해)
  function ensureApi(f) {
    var s = f.getAttribute("src") || "";
    if (!/[?&]enablejsapi=1/.test(s)) f.setAttribute("src", s + (s.indexOf("?") < 0 ? "?" : "&") + "enablejsapi=1");
    // 다른 스크립트가 플레이어를 안 붙였으면 'listening' 을 보내 시각 메시지를 받는다
    var hello = function () { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "sjk" }), "*"); } catch (e) {} };
    f.addEventListener("load", function () { hello(); setTimeout(hello, 1500); });
    setTimeout(hello, 2500);
  }

  /* ---- 화면 꾸밈(이 스크립트가 넣는 것만) ---- */
  function css() {
    if (document.getElementById("sjk-css")) return;
    var st = document.createElement("style"); st.id = "sjk-css";
    st.textContent =
      ".sjk-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:10px 0 18px;font-family:'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif}" +
      ".sjk-rev{display:inline-flex;align-items:center;gap:6px;padding:11px 18px;border-radius:999px;background:#C97B5B;color:#fff !important;font-size:15px;font-weight:600;text-decoration:none !important;min-height:44px;box-sizing:border-box}" +
      ".sjk-rev:hover{background:#b96b4c}" +
      ".sjk-hint{font-size:12.5px;color:#827A70}" +
      ".sjk-save{max-width:880px;margin:36px auto 28px;padding:20px 22px;border:1px solid #E6DFD1;border-radius:16px;background:#FCFAF4;font-family:'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif;color:#2C2825;box-sizing:border-box}" +
      ".sjk-save b{display:block;font-size:16px;color:#1F3A5F;margin-bottom:4px}" +
      ".sjk-save p{margin:0 0 12px;font-size:14px;color:#5f574d;line-height:1.7}" +
      ".sjk-save .sjk-row{display:flex;flex-wrap:wrap;gap:10px}" +
      ".sjk-btn{display:inline-flex;align-items:center;gap:6px;padding:12px 20px;border-radius:999px;border:1px solid #1F3A5F;background:#1F3A5F;color:#fff;font:600 15px/1.2 inherit;cursor:pointer;min-height:46px;text-decoration:none !important}" +
      ".sjk-btn.ghost{background:transparent;color:#1F3A5F !important}" +
      ".sjk-btn:disabled{opacity:.55;cursor:wait}" +
      "@media(max-width:560px){.sjk-save{margin:28px 16px}.sjk-btn,.sjk-rev{width:100%;justify-content:center}}";
    document.head.appendChild(st);
  }
  function postId() { var m = document.querySelector('meta[name="sj-post"]'); return m ? (m.getAttribute("content") || "").trim() : ""; }
  function reviseHref(v, t) {
    var id = postId(), q = id ? "revise=" + encodeURIComponent(id) : "revise";
    if (id && v) q += "&v=" + v;
    if (id && t != null && t > 0) q += "&t=" + t;
    return "/shortjeju.html#" + q;
  }

  function addReviseBars() {
    var fs = document.querySelectorAll("iframe[src]");
    for (var i = 0; i < fs.length; i++) (function (f) {
      var v = ytId(f.getAttribute("src")); if (!v || f.__sjk) return; f.__sjk = true;
      ensureApi(f);
      var host = f.parentElement && f.parentElement.children.length === 1 && f.parentElement !== document.body ? f.parentElement : f;
      var bar = document.createElement("div"); bar.className = "sjk-bar"; bar.setAttribute("data-sjk", "");
      var a = document.createElement("a"); a.className = "sjk-rev"; a.href = reviseHref(v, null); a.textContent = "✎ 이 영상 수정 요청하기";
      var hint = document.createElement("span"); hint.className = "sjk-hint"; hint.textContent = "보다가 누르면 그 장면 시각이 함께 적힙니다";
      a.addEventListener("click", function () { var t = time(f); if (t) pause(f); a.href = reviseHref(v, t); });
      setInterval(function () { var t = time(f); if (t) hint.textContent = "지금 " + tfmt(t) + " 장면부터 적습니다"; }, 1000);
      bar.appendChild(a); bar.appendChild(hint);
      host.parentNode.insertBefore(bar, host.nextSibling);
    })(fs[i]);
  }

  function addSaveBox() {
    if (document.querySelector(".sjk-save")) return;
    var box = document.createElement("section"); box.className = "sjk-save"; box.setAttribute("data-sjk", "");
    box.innerHTML = "<b>이 페이지를 파일로 받기</b><p>사진과 글이 모두 들어 있는 HTML 파일 하나로 저장합니다. 인터넷 없이도 열리고, 영상은 인터넷이 연결되면 재생됩니다.</p>";
    var row = document.createElement("div"); row.className = "sjk-row";
    var b = document.createElement("button"); b.type = "button"; b.className = "sjk-btn"; b.textContent = "⬇ 이 페이지 HTML로 받기";
    b.addEventListener("click", function () { savePage(location.href, null, b); });
    var r = document.createElement("a"); r.className = "sjk-btn ghost"; r.href = reviseHref("", null); r.textContent = "✎ 수정 요청하기";
    row.appendChild(b); row.appendChild(r); box.appendChild(row);
    var anchor = document.getElementById("jgsh") || document.querySelector("footer") || document.getElementById("jg-copyright");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor); else document.body.appendChild(box);
  }

  /* ---- 한 파일로 저장 ---- */
  var cache = {};
  function toDataURL(abs) {
    if (cache[abs]) return cache[abs];
    return (cache[abs] = fetch(abs, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).then(function (b) {
      return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b); });
    }).catch(function () { return abs; })); // 못 받으면 원래 주소(온라인에서만 보임)
  }
  function absURL(u, base) { try { return new URL(u, base).href; } catch (e) { return u; } }
  function sameOrigin(abs) { try { return new URL(abs).origin === location.origin; } catch (e) { return false; } }
  async function inlineCssUrls(text, base) {
    var re = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g, m, jobs = [], seen = {};
    while ((m = re.exec(text))) {
      var u = m[2].trim(); if (/^(data:|#|about:)/.test(u) || seen[u]) continue; seen[u] = 1;
      (function (u) { var abs = absURL(u, base); jobs.push((sameOrigin(abs) ? toDataURL(abs) : Promise.resolve(abs)).then(function (d) { return [u, d]; })); })(u);
    }
    var pairs = await Promise.all(jobs);
    pairs.forEach(function (p) { text = text.split("url(" + p[0] + ")").join("url(" + p[1] + ")").split("url('" + p[0] + "')").join("url('" + p[1] + "')").split('url("' + p[0] + '")').join('url("' + p[1] + '")'); });
    return text;
  }
  async function savePage(url, name, btn) {
    var label = btn ? btn.textContent : "";
    var say = function (s) { if (btn) btn.textContent = s; };
    try {
      if (btn) btn.disabled = true; say("파일 만드는 중…");
      var base = absURL(url || location.href, location.href).split("#")[0];
      var html = await (await fetch(base, { cache: "no-cache", credentials: "omit" })).text();
      var doc = new DOMParser().parseFromString(html, "text/html");
      // 움직이는 부분(스크립트·공유·방문 집계·이 도구) 빼기
      doc.querySelectorAll("script,noscript,[data-sjk],#jgsh,#sjk-css,link[rel=preload],link[rel=modulepreload]").forEach(function (n) { n.remove(); });
      doc.querySelectorAll("meta[name=sj-post]").forEach(function (n) { n.remove(); });
      // 주소는 모두 절대 주소로(파일에서 열어도 링크가 살아 있게)
      doc.querySelectorAll("a[href]").forEach(function (a) { var h = a.getAttribute("href"); if (!/^(#|mailto:|tel:|sms:|javascript:)/.test(h)) a.setAttribute("href", absURL(h, base)); });
      // 스타일시트 → 안으로
      var links = Array.prototype.slice.call(doc.querySelectorAll('link[rel~="stylesheet"][href]'));
      for (var i = 0; i < links.length; i++) {
        var abs = absURL(links[i].getAttribute("href"), base);
        if (!sameOrigin(abs)) { links[i].setAttribute("href", abs); continue; } // 글꼴 등 외부는 그대로(온라인이면 적용)
        try { var t = await (await fetch(abs)).text(); var st = doc.createElement("style"); st.textContent = await inlineCssUrls(t, abs); links[i].replaceWith(st); } catch (e) { links[i].setAttribute("href", abs); }
      }
      var styles = doc.querySelectorAll("style");
      for (i = 0; i < styles.length; i++) styles[i].textContent = await inlineCssUrls(styles[i].textContent, base);
      var styled = doc.querySelectorAll("[style*='url(']");
      for (i = 0; i < styled.length; i++) styled[i].setAttribute("style", await inlineCssUrls(styled[i].getAttribute("style"), base));
      // 이미지 → 안으로
      var imgs = Array.prototype.slice.call(doc.querySelectorAll("img[src],source[srcset],video[poster],link[rel~='icon'][href]"));
      var n = 0;
      await Promise.all(imgs.map(function (el) {
        var attr = el.tagName === "SOURCE" ? "srcset" : el.tagName === "VIDEO" ? "poster" : el.tagName === "LINK" ? "href" : "src";
        var u = el.getAttribute(attr); if (!u || /^data:/.test(u)) return null;
        if (attr === "srcset") u = u.split(",")[0].trim().split(/\s+/)[0];
        var abs = absURL(u, base);
        if (el.tagName === "IMG") { el.removeAttribute("srcset"); el.removeAttribute("loading"); }
        return (sameOrigin(abs) ? toDataURL(abs) : Promise.resolve(abs)).then(function (d) { el.setAttribute(attr, d); n++; say("파일 만드는 중… " + n + "/" + imgs.length); });
      }));
      doc.querySelectorAll("video source[src],video[src]").forEach(function (v) { v.setAttribute("src", absURL(v.getAttribute("src"), base)); });
      // 유튜브: 파일에서 열면 재생이 막힐 수 있어 영상마다 '유튜브에서 보기' 링크를 붙인다
      doc.querySelectorAll("iframe[src]").forEach(function (f) {
        var v = ytId(f.getAttribute("src")); if (!v) return;
        var p = doc.createElement("p"); p.style.cssText = "margin:6px 0 14px;font-size:14px;text-align:center";
        p.innerHTML = '<a href="https://www.youtube.com/watch?v=' + v + '" target="_blank" rel="noopener">▶ 영상이 안 보이면 유튜브에서 보기</a>';
        var host = f.parentElement && f.parentElement.children.length === 1 ? f.parentElement : f;
        host.parentNode.insertBefore(p, host.nextSibling);
      });
      doc.querySelectorAll('link[rel="canonical"]').forEach(function (l) { l.setAttribute("href", absURL(l.getAttribute("href"), base)); });
      var stamp = new Date(); var ymd = stamp.getFullYear() + String(stamp.getMonth() + 1).padStart(2, "0") + String(stamp.getDate()).padStart(2, "0");
      var out = "<!doctype html>\n<!-- 저장한 페이지: " + base + " (" + ymd + ") · © JEJUGRAPHER -->\n" + doc.documentElement.outerHTML;
      var slug = (new URL(base).pathname.replace(/\/index\.html$/, "").replace(/^\/|\/$/g, "").replace(/[^\w-]+/g, "_")) || "page";
      var file = name || (slug + "_" + ymd + ".html");
      var blob = new Blob([out], { type: "text/html;charset=utf-8" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      say("받았습니다 ✓ (" + (blob.size / 1048576).toFixed(1) + "MB)");
      setTimeout(function () { say(label); if (btn) btn.disabled = false; }, 4000);
      return blob;
    } catch (e) {
      say("받지 못했습니다. 잠시 뒤 다시 눌러 주세요."); if (btn) btn.disabled = false;
      setTimeout(function () { say(label); }, 4000);
      return null;
    }
  }

  window.sjKit = { time: time, pause: pause, savePage: savePage, ytId: ytId, ensureApi: ensureApi };

  function auto() {
    var on = /^\/shortjeju\/[^/]+\//.test(location.pathname) || !!document.querySelector('meta[name="sj-kit"][content="auto"]');
    if (!on) return;
    css(); addReviseBars(); addSaveBox();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();
