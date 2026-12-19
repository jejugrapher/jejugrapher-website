/* 영상은 눌렀을 때만 그 자리에서 재생하고, 다른 영상은 멈춘다. 유튜브 자막은 끈 채로. */
(function(){
 var D=document,all=function(s){return [].slice.call(D.querySelectorAll(s))};
 function stop(){all('iframe.jplay').forEach(function(f){f.parentNode.classList.remove('playing');f.remove()})}
 all('[data-yt]').forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();stop();
  var b=a.querySelector('b'),f=D.createElement('iframe');f.className='jplay';f.src='https://www.youtube-nocookie.com/embed/'+a.dataset.yt+'?autoplay=1&rel=0&playsinline=1&cc_load_policy=0&enablejsapi=1';f.title=b?b.textContent:'';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; gyroscope; accelerometer';f.allowFullscreen=true;a.classList.add('playing');a.appendChild(f)})});
 var still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
 /* 소리 없는 화면은 보일 때만 움직인다 */
 all('video[data-loop]').forEach(function(v){if(still){v.removeAttribute('autoplay');v.pause();return}
  if('IntersectionObserver' in window)new IntersectionObserver(function(x){x.forEach(function(i){if(i.isIntersecting){var p=v.play();if(p&&p.catch)p.catch(function(){})}else v.pause()})}).observe(v)});
 /* 밀어서 비교 */
 all('.cmp input').forEach(function(r){r.addEventListener('input',function(){r.parentNode.style.setProperty('--x',r.value+'%')})});
 /* 끌어서 둘러보는 360° 사진 */
 all('canvas.pano').forEach(function(c){
  var g=c.getContext('webgl');if(!g)return;var host=c.closest('.look')||c.parentNode;
  function sh(t,s){var x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x}
  var p=g.createProgram();
  g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'));
  g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision highp float;varying vec2 v;uniform sampler2D t;uniform float y,k,f,r;void main(){vec3 d=normalize(vec3(v.x*f*r,v.y*f,1.));float c=cos(k),s=sin(k);d=vec3(d.x,c*d.y+s*d.z,-s*d.y+c*d.z);float u=atan(d.x,d.z)+y;gl_FragColor=texture2D(t,vec2(fract(u/6.2831853+.5),.5-asin(clamp(d.y,-1.,1.))/3.14159265));}'));
  g.linkProgram(p);g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
  g.enableVertexAttribArray(0);g.bindAttribLocation(p,0,'a');g.vertexAttribPointer(g.getAttribLocation(p,'a'),2,g.FLOAT,false,0,0);
  var U=function(n){return g.getUniformLocation(p,n)},Y=U('y'),Kp=U('k'),F=U('f'),Rr=U('r'),yaw=+c.dataset.yaw||0,pit=+c.dataset.pitch||0,on=false,auto=!still,ok=false,vis=true,last=0;
  function draw(){var w=c.clientWidth,h=c.clientHeight,q=Math.min(window.devicePixelRatio||1,2);if(c.width!==Math.round(w*q)||c.height!==Math.round(h*q)){c.width=Math.round(w*q);c.height=Math.round(h*q)}
   g.viewport(0,0,c.width,c.height);var r=w/h,hf=r>1?1.05:.62;g.uniform1f(Y,yaw);g.uniform1f(Kp,pit);g.uniform1f(F,hf/r);g.uniform1f(Rr,r);g.drawArrays(g.TRIANGLES,0,3)}
  function tick(n){if(!ok)return;if(auto&&vis){yaw+=Math.min(50,n-last)*.00005;draw();}last=n;if(auto)requestAnimationFrame(tick)}
  var im=new Image();im.onload=function(){g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]].forEach(function(x){g.texParameteri(g.TEXTURE_2D,x[0],x[1])});ok=true;draw();requestAnimationFrame(tick)};im.src=innerWidth<900&&c.dataset.srcm?c.dataset.srcm:c.dataset.src;
  var px,py;function mv(dx,dy){auto=false;host.classList.add('moved');yaw-=dx*.0035;pit=Math.max(-1.2,Math.min(1.2,pit+dy*.0035));if(ok)draw()}
  c.addEventListener('pointerdown',function(e){on=true;px=e.clientX;py=e.clientY;try{c.setPointerCapture(e.pointerId)}catch(_){}});
  c.addEventListener('pointermove',function(e){if(!on)return;mv(e.clientX-px,e.clientY-py);px=e.clientX;py=e.clientY});
  ['pointerup','pointercancel'].forEach(function(n){c.addEventListener(n,function(){on=false})});
  c.tabIndex=0;c.addEventListener('keydown',function(e){var k={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(k){e.preventDefault();mv(k[0],k[1])}});
  addEventListener('resize',function(){if(ok)draw()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(x){vis=x[0].isIntersecting}).observe(c);
 });
})();

/* 휴대폰 메뉴 단추 글자를 고른 언어로 */
(function(){
  var b=document.querySelector('nav button.tg'); if(!b) return;
  var T={en:['☰ Menu','✕ Close'],zh:['☰ 菜单','✕ 关闭'],ja:['☰ メニュー','✕ 閉じる'],ko:['☰ 메뉴','✕ 닫기']};
  function fix(){var t=T[window.__jgLang||'ko'][b.getAttribute('aria-expanded')==='true'?1:0]; if(b.textContent!==t) b.textContent=t;}
  new MutationObserver(fix).observe(b,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['aria-expanded']});
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#jglang')) setTimeout(fix,0);});
})();
/* 첫 화면 최근 영상: 표지를 먼저 보여 주고 누르면 재생 */
(function(){document.querySelectorAll('.latest .vwrap iframe').forEach(function(f){
var m=(f.getAttribute('src')||f.getAttribute('data-src')||'').match(/embed\/([\w-]{11})/);if(!m)return;
var b=document.createElement('button');b.type='button';b.className='ytface';b.setAttribute('aria-label',f.title||'YouTube');
b.style.backgroundImage='url(https://i.ytimg.com/vi/'+m[1]+'/maxresdefault.jpg)';b.innerHTML='<i>▶</i>';var w=f.parentNode;f.remove();w.appendChild(b);
b.addEventListener('click',function(){f.src='https://www.youtube.com/embed/'+m[1]+'?autoplay=1&cc_load_policy=0&rel=0';f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';f.allowFullscreen=true;b.remove();w.appendChild(f)})})})();
