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
      "#sjk-guide{position:fixed;inset:0;z-index:2147483000;background:rgba(20,17,15,.55);display:flex;align-items:center;justify-content:center;padding:18px;font-family:'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif}" +
      ".sjk-gbox{position:relative;max-width:460px;width:100%;background:#fff;color:#2C2825;border-radius:16px;padding:24px 22px 20px;box-shadow:0 18px 50px rgba(0,0,0,.3);max-height:88vh;overflow:auto}" +
      ".sjk-gbox b{display:block;font-size:17px;color:#1F3A5F;margin-bottom:12px}" +
      ".sjk-gbox ol{margin:0 0 16px;padding-left:1.25em;font-size:14.5px;line-height:1.75;color:#3d3833}.sjk-gbox li{margin-bottom:9px}" +
      ".sjk-gx{position:absolute;top:10px;right:12px;border:0;background:none;font-size:24px;line-height:1;color:#9A9287;cursor:pointer;min-height:44px;min-width:44px}" +
      "@media(max-width:560px){.sjk-save{margin:28px 16px}.sjk-btn,.sjk-rev{width:100%;justify-content:center}.sjk-gbox .sjk-row{flex-direction:column}}";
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
    box.innerHTML = "<b>이 소개를 가져가기</b><p>블로그·카페에 올리거나, 사진과 글이 든 HTML 파일 하나로 저장합니다. 「블로그에 옮기기」는 글과 사진을 복사하고 사진을 묶어 내려받아, 네이버 글쓰기에 바로 붙여넣을 수 있게 합니다.</p>";
    var row = document.createElement("div"); row.className = "sjk-row";
    var bl = document.createElement("button"); bl.type = "button"; bl.className = "sjk-btn"; bl.textContent = "📋 블로그에 옮기기";
    bl.addEventListener("click", function () { blogExport(bl); });
    var b = document.createElement("button"); b.type = "button"; b.className = "sjk-btn ghost"; b.textContent = "⬇ 이 페이지 HTML로 받기";
    b.addEventListener("click", function () { savePage(location.href, null, b); });
    var r = document.createElement("a"); r.className = "sjk-btn ghost"; r.href = reviseHref("", null); r.textContent = "✎ 수정 요청하기";
    row.appendChild(bl); row.appendChild(b); row.appendChild(r); box.appendChild(row);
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

  /* ---- 블로그에 옮기기: 본문·사진·영상 링크를 블로그용으로 복사 + 사진 zip + 네이버 글쓰기 ---- */
  function txt(el) { if (!el) return ""; var c = el.cloneNode(true); var brs = c.querySelectorAll ? c.querySelectorAll("br") : []; for (var i = 0; i < brs.length; i++) brs[i].replaceWith(" "); return (c.textContent || "").replace(/\s+/g, " ").trim(); }
  function heroTitle() {
    var ko = document.querySelector(".hero .ko") || document.querySelector("h1");
    var line = document.querySelector(".hero .line");
    return { title: txt(ko) || document.title.replace(/\s*[—·|].*$/, "").trim(), sub: txt(line) };
  }
  // 고객 채널(제주그래퍼·유튜브·구글·네이버·플랫폼 제외한 외부 링크 = 고객 소유). 페이지에 있는 값만 쓴다.
  function customerLinks() {
    var out = [], seen = {};
    document.querySelectorAll("a[href]").forEach(function (a) {
      if (a.closest("#jgsh,#jg-copyright,.sjk-save,[data-sjk],footer")) return;
      var abs; try { abs = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
      if (!/^https?:$/.test(abs.protocol)) return;
      var host = abs.hostname.replace(/^www\./, "");
      if (/(^|\.)jejugrapher\.com$/.test(host)) return;
      if (/(youtube\.com|youtu\.be|google\.com|googleusercontent\.com|gstatic\.com|naver\.com|facebook\.com|tiktok\.com)$/.test(host)) return;
      if (seen[abs.href]) return; seen[abs.href] = 1;
      out.push({ href: abs.href, text: txt(a) || host });
    });
    return out;
  }
  // 본문 추출: SHORT JEJU 표기·크레딧·저작권·공유·도구는 빼고, 글/사진/영상만 순서대로
  function gatherBlog() {
    var photos = [], htmlParts = [], textParts = [], vids = [], pn = 0, seenImg = {};
    var ht = heroTitle();
    var nodes = document.querySelectorAll("header.hero img, h2, h3, figure, .plate, .passage > p, .info dl, .end .q, iframe[src]");
    nodes.forEach(function (el) {
      if (el.closest("#jgsh,#jg-copyright,.sjk-save,[data-sjk],footer")) return;
      // 사진
      var img = el.tagName === "IMG" ? el : el.querySelector ? el.querySelector("img") : null;
      if (img && !img.classList.contains("logo")) {
        var abs = absURL(img.getAttribute("src"), location.href);
        if (sameOrigin(abs) && !seenImg[abs]) {
          seenImg[abs] = 1; pn++;
          var cap = txt(el.querySelector ? el.querySelector("figcaption,.tag") : null) || img.getAttribute("alt") || "";
          cap = cap.replace(/사진\s*다이브비앤비.*$/, "").trim();
          photos.push({ n: pn, url: abs, name: "사진 " + pn + ".jpg", cap: cap });
          htmlParts.push('<p><strong>[사진 ' + pn + ']</strong>' + (cap ? " " + esc(cap) : "") + "</p>");
          htmlParts.push('<p><img src="' + esc(abs) + '" alt="' + esc(cap) + '" style="max-width:100%"></p>');
          textParts.push("[사진 " + pn + "]" + (cap ? " " + cap : ""));
        }
        if (el.tagName === "IMG" || (img && el.querySelector("figcaption,.tag"))) return;
      }
      // 영상
      if (el.tagName === "IFRAME") {
        var v = ytId(el.getAttribute("src"));
        if (v && vids.indexOf(v) < 0) {
          vids.push(v);
          htmlParts.push('<p>영상 보기: <a href="https://www.youtube.com/watch?v=' + v + '">youtube.com/watch?v=' + v + "</a></p>");
          textParts.push("영상 보기: https://www.youtube.com/watch?v=" + v);
        }
        return;
      }
      // 글
      var t = txt(el);
      if (!t || t.length < 2) return;
      if (/^(SHORT JEJU|사진\b|화면\b|숫자는|가격은|소개 내용)/.test(t) || /확인\)\.?$/.test(t) || /저작권|무단|All rights/.test(t)) return;
      if (el.tagName === "H2" || el.tagName === "H3") { htmlParts.push("<h3>" + esc(t) + "</h3>"); textParts.push("\n■ " + t); }
      else if (el.classList && el.classList.contains("q")) { htmlParts.push("<p><strong>" + esc(t) + "</strong></p>"); textParts.push(t); }
      else if (el.tagName === "DL") {
        var dd = [];
        el.querySelectorAll("dt").forEach(function (dt) { var v2 = dt.nextElementSibling; dd.push(txt(dt) + " — " + txt(v2)); });
        dd.forEach(function (line) { if (!/바로가기/.test(line)) { htmlParts.push("<p>" + esc(line) + "</p>"); textParts.push(line); } });
      } else { htmlParts.push("<p>" + esc(t) + "</p>"); textParts.push(t); }
    });
    return { ht: ht, photos: photos, htmlParts: htmlParts, textParts: textParts, vids: vids, links: customerLinks() };
  }
  function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function buildBlog(g) {
    var linkLineH = g.links.map(function (l) { return '<a href="' + esc(l.href) + '">' + esc(l.text) + "</a>"; }).join(" · ");
    var linkLineT = g.links.map(function (l) { return l.text + " " + l.href; }).join(" · ");
    var H = [], T = [];
    H.push("<h2>" + esc(g.ht.title) + "</h2>"); T.push(g.ht.title);
    if (g.ht.sub) { H.push("<p>" + esc(g.ht.sub) + "</p>"); T.push(g.ht.sub); }
    if (linkLineH) { H.push("<p>" + linkLineH + "</p>"); T.push(linkLineT); }
    H.push.apply(H, g.htmlParts); T.push.apply(T, g.textParts);
    if (linkLineH) { H.push("<p>" + linkLineH + "</p>"); T.push("\n" + linkLineT); }
    H.push("<p>제작 제주그래퍼</p>"); T.push("제작 제주그래퍼");
    return { html: H.join("\n"), text: T.join("\n\n") };
  }
  /* 최소 ZIP(무압축 store) — 한글 파일명 UTF-8 플래그 */
  function u16(n) { return [n & 255, (n >> 8) & 255]; }
  function u32(n) { return [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255]; }
  var CRCT = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(buf) { var c = 0xFFFFFFFF; for (var i = 0; i < buf.length; i++) c = (c >>> 8) ^ CRCT[(c ^ buf[i]) & 0xFF]; return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      var local = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(crc), u32(sz), u32(sz), u16(name.length), u16(0));
      parts.push(new Uint8Array(local), name, f.data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(crc), u32(sz), u32(sz), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += local.length + name.length + sz;
    });
    var cdLen = 0; central.forEach(function (p) { cdLen += p.length; });
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdLen), u32(offset), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: "application/zip" });
  }
  function copyRich(html, text) {
    try {
      var d = document.createElement("div"); d.setAttribute("contenteditable", "true");
      d.style.cssText = "position:fixed;left:-9999px;top:0;white-space:pre-wrap;opacity:0";
      d.innerHTML = html; document.body.appendChild(d);
      var rng = document.createRange(); rng.selectNodeContents(d);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rng);
      var ok = document.execCommand("copy");
      sel.removeAllRanges(); d.remove();
      if (ok) return true;
    } catch (e) {}
    try {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(ta); ta.focus(); ta.select();
      var ok2 = document.execCommand("copy"); ta.remove(); return !!ok2;
    } catch (e) { return false; }
  }
  async function blogExport(btn) {
    var label = btn ? btn.textContent : "";
    var say = function (s) { if (btn) btn.textContent = s; };
    try {
      if (btn) btn.disabled = true; say("글·사진 챙기는 중…");
      var g = gatherBlog(), out = buildBlog(g);
      // 1) 클립보드 — 먼저 동기 execCommand(제스처 안전·호환성 높음), 이어서 Clipboard API 로 보강
      var ok = copyRich(out.html, out.text);
      try {
        if (navigator.clipboard && window.ClipboardItem) { navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([out.html], { type: "text/html" }), "text/plain": new Blob([out.text], { type: "text/plain" }) })]).then(function () { ok = true; }, function () {}); }
        else if (navigator.clipboard) { navigator.clipboard.writeText(out.text).then(function () { ok = true; }, function () {}); }
      } catch (e) {}
      // 2) 사진 zip
      say("사진 담는 중… 0/" + g.photos.length);
      var files = [], got = 0;
      for (var i = 0; i < g.photos.length; i++) {
        try { var r = await fetch(g.photos[i].url, { credentials: "omit" }); var ab = new Uint8Array(await r.arrayBuffer()); files.push({ name: g.photos[i].name, data: ab }); } catch (e) {}
        got++; say("사진 담는 중… " + got + "/" + g.photos.length);
      }
      if (files.length) {
        var slug = (location.pathname.replace(/\/index\.html$/, "").replace(/^\/|\/$/g, "").split("/").pop()) || "page";
        var zb = zipStore(files), a = document.createElement("a"); a.href = URL.createObjectURL(zb); a.download = slug + "_사진.zip";
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      }
      // 3) 안내 + 네이버 글쓰기
      blogGuide(g.photos.length, ok);
      say(ok ? "복사했습니다 ✓" : "사진만 받았습니다(글은 아래 안내대로)");
      setTimeout(function () { say(label); if (btn) btn.disabled = false; }, 5000);
    } catch (e) { say("옮기지 못했습니다. 다시 눌러 주세요."); if (btn) btn.disabled = false; setTimeout(function () { say(label); }, 4000); }
  }
  function blogGuide(nPhotos, copied) {
    var old = document.getElementById("sjk-guide"); if (old) old.remove();
    var w = document.createElement("div"); w.id = "sjk-guide"; w.setAttribute("data-sjk", "");
    w.innerHTML =
      '<div class="sjk-gbox"><button type="button" class="sjk-gx" aria-label="닫기">×</button>' +
      "<b>블로그·카페에 옮기는 순서</b>" +
      "<ol><li>네이버 글쓰기에서 <b>붙여넣기</b>(" + (copied ? "이미 복사됨 · " : "") + "⌘/Ctrl+V). 제목·글·사진·영상 링크가 들어갑니다.</li>" +
      "<li>사진이 <b>[사진 1]</b>·[OBJ]로 보이면, 받은 <b>사진 zip</b>의 같은 번호 사진을 그 자리에 올리세요" + (nPhotos ? " (사진 " + nPhotos + "장)" : "") + ".</li>" +
      "<li>영상은 붙인 <b>유튜브 링크</b>를 한 줄 띄우면 네이버에서 자동으로 재생틀이 됩니다.</li></ol>" +
      '<div class="sjk-row"><a class="sjk-btn" href="https://blog.naver.com/GoBlogWrite.naver" target="_blank" rel="noopener">네이버 블로그 글쓰기 열기</a>' +
      '<a class="sjk-btn ghost" href="https://section.cafe.naver.com/" target="_blank" rel="noopener">네이버 카페 열기</a></div></div>';
    document.body.appendChild(w);
    w.querySelector(".sjk-gx").addEventListener("click", function () { w.remove(); });
    w.addEventListener("click", function (e) { if (e.target === w) w.remove(); });
  }

  window.sjKit = { time: time, pause: pause, savePage: savePage, ytId: ytId, ensureApi: ensureApi, blogExport: blogExport };

  function auto() {
    var on = /^\/shortjeju\/[^/]+\//.test(location.pathname) || !!document.querySelector('meta[name="sj-kit"][content="auto"]');
    if (!on) return;
    css(); addReviseBars(); addSaveBox();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();
