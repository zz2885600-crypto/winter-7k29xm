// I-SOX greeting runtime (classic script, runs before the bundle):
// device tier, built-in photo list, Asia/Seoul Christmas trigger, photo lightbox, celebration overlay, load fallback.
(function () {
  var q = new URLSearchParams(location.search);
  var mobile = q.has('mobile') || matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) <= 820;
  window.__ISOX_WEBGL__ = false;
  try {
    var probe=document.createElement('canvas'), context=probe.getContext('webgl2');
    window.__ISOX_WEBGL__=!!context;
    if(context){var release=context.getExtension('WEBGL_lose_context');if(release)release.loseContext();}
    probe=null; context=null;
  }catch(e){}
  window.__ISOX_MOBILE__ = mobile;
  window.__ISOX_LITE__ = q.has('lite');
  window.__ISOX_PHOTOS__ = [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return './photos/' + i + '.jpg?v=20261219-mobile'; });

  // 2026-12-25 00:00 Asia/Seoul (UTC+9, no DST) = 2026-12-24 15:00 UTC
  var TARGET = Date.UTC(2026, 11, 24, 15, 0, 0);
  var t0 = Date.now();
  var xmas = q.get('xmas'); // test entry: ?xmas=preview (countdown hits zero in 15 s) | ?xmas=after (opened on Christmas)
  window.__ISOX_TARGET__ = TARGET;
  window.__ISOX_NOW__ =
    xmas === 'preview' ? function () { return TARGET - 15000 + (Date.now() - t0); } :
    xmas === 'after' ? function () { return TARGET + 3600000 + (Date.now() - t0); } :
    function () { return Date.now(); };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  // ---------- Lightbox ----------
  var lb, lbImg, lbCount, idx = 0;
  function lbShow() {
    var list = window.__ISOX_PHOTOS__;
    idx = (idx + list.length) % list.length;
    lbImg.src = list[idx];
    lbCount.textContent = (idx + 1) + ' / ' + list.length;
  }
  function lbBuild() {
    lb = el('div', 'isox-lb', '<img alt="Christmas photo"><button class="lb-btn lb-close" aria-label="Close">&times;</button>' +
      '<button class="lb-btn lb-prev" aria-label="Previous">&#8249;</button><button class="lb-btn lb-next" aria-label="Next">&#8250;</button><div class="lb-count"></div>');
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCount = lb.querySelector('.lb-count');
    lb.querySelector('.lb-close').onclick = lbClose;
    lb.querySelector('.lb-prev').onclick = function (e) { e.stopPropagation(); idx--; lbShow(); };
    lb.querySelector('.lb-next').onclick = function (e) { e.stopPropagation(); idx++; lbShow(); };
    lb.onclick = function (e) { if (e.target === lb) lbClose(); };
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { idx += dx < 0 ? 1 : -1; lbShow(); }
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowLeft') { idx--; lbShow(); }
      if (e.key === 'ArrowRight') { idx++; lbShow(); }
    });
  }
  function lbClose() { lb.classList.remove('open'); if(window.__isoxFocus)window.__isoxFocus.focus(); }
  window.__isoxOpen = function (i) {
    if (!lb) lbBuild();
    window.__isoxFocus=document.activeElement; idx = i || 0; lbShow(); lb.setAttribute('role','dialog'); lb.setAttribute('aria-label','Christmas photo viewer'); lb.setAttribute('aria-modal','true'); lb.querySelector('.lb-close').focus();
    requestAnimationFrame(function () { lb.classList.add('open'); });
  };

  // ---------- Wish card ----------
  var card;
  function cardBuild() {
    card = el('div', 'isox-wish',
      '<p class="w1">Merry Christmas, Mr. Choi!</p>' +
      '<p class="w2">Wishing you and everyone at I-SOX<br>a Christmas filled with warmth and joy.</p>' +
      '<p class="w3">Warm wishes from Aaron</p>' +
      '<button class="w-replay" type="button">&#8635; Replay</button>');
    document.body.appendChild(card);
    card.querySelector('.w-replay').onclick = function () { play(); };
  }

  // ---------- Celebration (2D overlay on top of the WebGL tree) ----------
  var running = false, introDone = false, triggered = false;
  window.__isoxIntroDone = function () { introDone = true; };
  setTimeout(function () { introDone = true; }, 15000); // never wait forever on the intro splash

  function ease(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }

  function treeScreen(W, H) {
    var cam = window.__isoxCam, T3 = window.__THREE__;
    var top = { x: W / 2, y: H * 0.14 }, base = { x: W / 2, y: H * 0.92 };
    if (cam && T3) {
      var a = new T3.Vector3(0, 8.2, 0).project(cam), b = new T3.Vector3(0, -7.5, 0).project(cam);
      top = { x: (a.x + 1) / 2 * W, y: (1 - a.y) / 2 * H };
      base = { x: (b.x + 1) / 2 * W, y: (1 - b.y) / 2 * H };
    }
    return { top: top, base: base, half: (base.y - top.y) * 0.42 };
  }

  function play() {
    if (running) return;
    running = true;
    if (!card) cardBuild();
    card.classList.remove('show');
    var cv = el('canvas', 'isox-fx');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    var dpr = mobile ? 1 : Math.min(devicePixelRatio || 1, 2);
    var W, H;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);

    var parts = [], bursts = mobile ? [6.0, 6.5, 7.1, 7.6] : [6.0, 6.3, 6.7, 7.0, 7.4, 7.8], fired = 0;
    var perBurst = mobile ? 45 : 110;
    var start = performance.now();

    function burst(x, y) {
      for (var i = 0; i < perBurst; i++) {
        var ang = Math.random() * Math.PI * 2, sp = (mobile ? 1.6 : 2) + Math.random() * 2.6;
        parts.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, decay: 0.008 + Math.random() * 0.01,
          hue: Math.random() < 0.8 ? '255,205,110' : '255,245,225' });
      }
    }

    function frame(now) {
      var t = (now - start) / 1000, g = treeScreen(W, H);
      window.__isoxCelebrationTime=t;
      ctx.clearRect(0, 0, W, H);

      // Dimming and top-down lighting are applied to real scene materials.
      // 2 s+: star at the tree top shines (strongest 2-6 s, then settles)
      if (t > 2) {
        var k = ease((t - 2) / 2) * (1 - 0.6 * ease((t - 8) / 3)) * (1 - ease((t - 11) / 1));
        if (k > 0.001) {
          ctx.globalCompositeOperation = 'lighter';
          var r = (mobile ? 70 : 110) * k * (1 + 0.12 * Math.sin(t * 7));
          var sg = ctx.createRadialGradient(g.top.x, g.top.y, 0, g.top.x, g.top.y, r);
          sg.addColorStop(0, 'rgba(255,250,225,' + 0.95 * k + ')'); sg.addColorStop(0.25, 'rgba(255,210,120,' + 0.6 * k + ')'); sg.addColorStop(1, 'rgba(255,190,90,0)');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(g.top.x, g.top.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,225,150,' + 0.5 * k + ')'; ctx.lineWidth = 1.5;
          for (var i = 0; i < 8; i++) {
            var a = t * 0.6 + i * Math.PI / 4, len = r * (i % 2 ? 1.1 : 1.7);
            ctx.beginPath(); ctx.moveTo(g.top.x, g.top.y); ctx.lineTo(g.top.x + Math.cos(a) * len, g.top.y + Math.sin(a) * len); ctx.stroke();
          }
        }
      }

      // 6-8 s: golden fireworks on both sides of the tree
      while (fired < bursts.length && t >= bursts[fired]) {
        var side = fired % 2 ? 1 : -1;
        burst(g.base.x + side * (g.half + W * 0.06 + Math.random() * W * 0.06), g.top.y + (g.base.y - g.top.y) * (0.15 + Math.random() * 0.3));
        fired++;
      }
      if (parts.length) {
        ctx.globalCompositeOperation = 'lighter';
        for (var j = parts.length - 1; j >= 0; j--) {
          var p = parts[j];
          p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.035; p.life -= p.decay;
          if (p.life <= 0) { parts.splice(j, 1); continue; }
          ctx.fillStyle = 'rgba(' + p.hue + ',' + p.life + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 + p.life * 1.6, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 8-10 s: wish text rises in (CSS transition)
      if (t > 8 && !card.classList.contains('show')) card.classList.add('show');

      if (t < 10.5 || parts.length) requestAnimationFrame(frame);
      else { removeEventListener('resize', size); cv.remove(); running = false; window.__isoxCelebrationTime=null; }
    }
    requestAnimationFrame(frame);
  }

  // Trigger: first open on/after Christmas, or when a live countdown reaches zero.
  setInterval(function () {
    if (triggered || !introDone || window.__ISOX_NOW__() < TARGET || !window.__isoxReady && !window.__isoxFailed) return;
    triggered = true;
    play();
  }, 250);


  // A first rendered frame, not the existence of an intro canvas, marks readiness.
  window.__isoxFallback=function(reason){
    if(window.__isoxFailed)return;
    window.__isoxFailed=true;
    document.querySelectorAll('#root canvas').forEach(c=>c.style.visibility='hidden');
    var back=el('div','isox-static', '<svg viewBox="0 0 500 700" aria-label="Golden Christmas tree" role="img"><defs><radialGradient id="gold"><stop stop-color="#fff4cf"/><stop offset="1" stop-color="#be8231"/></radialGradient></defs><g fill="url(#gold)"><path d="M250 60l11 30 32 1-25 20 9 31-27-18-27 18 9-31-25-20 32-1z"/><path d="M250 145L180 270h35l-95 140h50L65 570h370L330 410h50l-95-140h35z"/><rect x="235" y="570" width="30" height="50"/></g><g fill="#fff4cd">'+Array.from({length:80},(_,i)=>{var y=170+Math.random()*380,x=250+(Math.random()-.5)*(y-120)*.65;return '<circle cx="'+x+'" cy="'+y+'" r="'+(1+Math.random()*3)+'"/>'}).join('')+'</g></svg><p>Merry Christmas</p><small>'+reason+'</small><button type="button">Christmas Album</button>');
    back.querySelector('button').onclick=()=>window.__isoxOpen(0);
    document.body.appendChild(back);introDone=true;
  };
  document.addEventListener('DOMContentLoaded',function(){if(!window.__ISOX_WEBGL__)window.__isoxFallback('A warm Christmas greeting, in a lighter view.');});
  setTimeout(function(){if(!window.__isoxReady)window.__isoxFallback('A warm Christmas greeting, in a lighter view.');},20000);
})();
