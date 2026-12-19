/* 영상은 눌렀을 때만 그 자리에서 재생하고, 다른 영상은 멈춘다. 유튜브 자막은 끈 채로. */
(function(){
 function stop(){document.querySelectorAll('iframe.jplay').forEach(function(f){f.remove()})}
 function play(box,id,title){stop();var f=document.createElement('iframe');f.className='jplay';f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&playsinline=1&cc_load_policy=0&enablejsapi=1';f.title=title||'';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; gyroscope; accelerometer';f.allowFullscreen=true;box.appendChild(f)}
 document.querySelectorAll('[data-yt]').forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey)return;e.preventDefault();var b=a.querySelector('b'),im=a.querySelector('img');play(a.querySelector('.ph,.p')||a,a.dataset.yt,b?b.textContent:(im?im.alt:''))})});
 var still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
 document.querySelectorAll('video[data-loop]').forEach(function(v){if(still){v.removeAttribute('autoplay');v.pause();return}
  if('IntersectionObserver' in window)new IntersectionObserver(function(x){x.forEach(function(i){if(i.isIntersecting){var p=v.play();if(p&&p.catch)p.catch(function(){})}else v.pause()})}).observe(v)});
})();
