/* 云暖・旅居 —— 全站访问密码门
 * 受邀访客输入密码后进入；30 天内免再次输入。
 * 设计：梯田晨雾背景 + 毛玻璃入场卡片，与站点浅绿暖橙调性一致。
 */
(function () {
  'use strict';

  /* ---- 密码校验（轻量混淆，避免源码直读明文） ---- */
  var K = [50, 48, 50, 51, 48, 54, 49, 50]; /* 对应目标密码的字符码 */
  function check(input) {
    var want = '';
    for (var i = 0; i < K.length; i++) want += String.fromCharCode(K[i]);
    return String(input).trim() === want;
  }

  /* ---- 已解锁则直接放行 ---- */
  var KEY = 'yv_gate_v1';
  var TTL = 30 * 24 * 3600 * 1000;
  try {
    var rec = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (rec && rec.t && (Date.now() - rec.t) < TTL) return;
  } catch (e) {}

  /* ---- 未解锁：立即锁住页面，避免内容闪现 ---- */
  var root = document.documentElement;
  root.setAttribute('data-yv-locked', '1');
  window.__YV_LOCKED = true;

  var CSS = [
    'html[data-yv-locked] body > *:not(#yv-gate){display:none !important;}',
    'html[data-yv-locked]{overflow:hidden;background:#0f2b24;}',
    'html[data-yv-locked],html[data-yv-locked] body{margin:0;padding:0;background:#0f2b24;}',
    '#yv-gate{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:2147483647;display:flex;align-items:center;justify-content:center;',
    'font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;',
    'background:#0f2b24;opacity:0;transition:opacity .55s ease;}',
    '#yv-gate.yv-in{opacity:1;}',
    '#yv-gate .yv-bg{position:absolute;inset:0;background-size:cover;background-position:center;',
    'transform:scale(1.06);filter:saturate(1.02) brightness(.94);animation:yvGateZoom 22s ease-out forwards;}',
    '@keyframes yvGateZoom{from{transform:scale(1.12);}to{transform:scale(1.0);}}',
    '#yv-gate .yv-veil{position:absolute;inset:0;background:',
    'radial-gradient(120% 90% at 22% 18%,rgba(255,214,150,.20),transparent 60%),',
    'linear-gradient(180deg,rgba(12,38,30,.55),rgba(12,38,30,.72));}',
    '#yv-gate .yv-card{position:relative;z-index:2;width:min(440px,calc(100vw - 40px));',
    'padding:44px 38px 34px;border-radius:22px;text-align:center;',
    'background:rgba(250,247,239,.88);backdrop-filter:blur(18px) saturate(1.1);-webkit-backdrop-filter:blur(18px) saturate(1.1);',
    'border:1px solid rgba(255,255,255,.55);',
    'box-shadow:0 30px 70px rgba(8,30,22,.35),0 2px 0 rgba(255,255,255,.6) inset;',
    'transform:translateY(14px);opacity:0;transition:transform .7s cubic-bezier(.2,.8,.25,1),opacity .6s ease .1s;}',
    '#yv-gate.yv-in .yv-card{transform:translateY(0);opacity:1;}',
    '#yv-gate .yv-mark{width:46px;height:46px;margin:0 auto 16px;display:block;}',
    '#yv-gate h1{margin:0 0 6px;font-family:"Noto Serif SC","Songti SC",serif;font-size:23px;letter-spacing:.16em;',
    'color:#1e4032;font-weight:600;}',
    '#yv-gate .yv-sub{margin:0 0 26px;font-size:12.5px;letter-spacing:.28em;color:#7d8f7a;}',
    '#yv-gate .yv-line{width:54px;height:1px;margin:0 auto 26px;background:linear-gradient(90deg,transparent,#c66b3d,transparent);opacity:.55;}',
    '#yv-gate label{display:block;font-size:13px;color:#43604f;letter-spacing:.06em;margin-bottom:12px;}',
    '#yv-gate input{width:100%;box-sizing:border-box;padding:15px 18px;font-size:16px;letter-spacing:.14em;',
    'color:#1e4032;background:rgba(255,255,255,.92);border:1px solid rgba(30,64,50,.16);border-radius:12px;',
    'outline:none;transition:border-color .25s,box-shadow .25s;text-align:center;}',
    '#yv-gate input:focus{border-color:rgba(198,107,61,.55);box-shadow:0 0 0 3px rgba(198,107,61,.13);}',
    '#yv-gate input::placeholder{color:#a9b8a6;letter-spacing:.1em;font-size:14px;}',
    '#yv-gate .yv-err{min-height:18px;margin:10px 0 2px;font-size:12.5px;color:#b5462f;letter-spacing:.04em;opacity:0;transition:opacity .2s;}',
    '#yv-gate .yv-err.yv-show{opacity:1;}',
    '#yv-gate button{width:100%;margin-top:14px;padding:15px 0;border:0;border-radius:12px;cursor:pointer;',
    'font-size:15px;letter-spacing:.22em;color:#fff8ee;',
    'background:linear-gradient(135deg,#c66b3d,#b25a31);',
    'box-shadow:0 12px 26px rgba(198,107,61,.32);',
    'transition:transform .2s ease,box-shadow .3s ease,filter .3s ease;}',
    '#yv-gate button:hover{transform:translateY(-1px);box-shadow:0 16px 32px rgba(198,107,61,.38);filter:brightness(1.04);}',
    '#yv-gate button:active{transform:translateY(0);}',
    '#yv-gate .yv-foot{margin:22px 0 0;font-size:11.5px;color:#8a9a86;letter-spacing:.08em;line-height:1.8;}',
    '#yv-gate .yv-shake{animation:yvShake .42s cubic-bezier(.36,.07,.19,.97);}',
    '@keyframes yvShake{10%,90%{transform:translateX(-2px);}20%,80%{transform:translateX(3px);}30%,50%,70%{transform:translateX(-5px);}40%,60%{transform:translateX(5px);}}',
    '@media (max-width:520px){#yv-gate .yv-card{padding:34px 24px 28px;border-radius:18px;}',
    '#yv-gate h1{font-size:20px;}}',
    '@media (prefers-reduced-motion:reduce){#yv-gate .yv-bg{animation:none;}}'
  ].join('');

  var styleEl = document.createElement('style');
  styleEl.id = 'yv-gate-style';
  styleEl.textContent = CSS;
  (document.head || root).appendChild(styleEl);

  /* ---- 背景图：由 gate.js 自身地址反推资源目录 ---- */
  var bgUrl = '';
  try {
    var self = document.currentScript && document.currentScript.src;
    if (self) bgUrl = new URL('../img/hero-1.jpg', self).href;
  } catch (e) {}
  if (!bgUrl) bgUrl = 'assets/img/hero-1.jpg';

  function build() {
    if (document.getElementById('yv-gate')) return;
    var gate = document.createElement('div');
    gate.id = 'yv-gate';
    gate.innerHTML =
      '<div class="yv-bg" style="background-image:url(' + bgUrl + ')"></div>' +
      '<div class="yv-veil"></div>' +
      '<div class="yv-card" role="dialog" aria-modal="true" aria-labelledby="yv-gate-title">' +
        '<svg class="yv-mark" viewBox="0 0 48 48" aria-hidden="true">' +
          '<rect width="48" height="48" rx="14" fill="#c66b3d"/>' +
          '<path d="M10 32 L18 18 L24 27 L29 21 L38 32 Z" fill="#fdf6ec"/>' +
          '<circle cx="33" cy="15" r="3.2" fill="#f7d9b8"/>' +
        '</svg>' +
        '<h1 id="yv-gate-title">云暖 · 旅居</h1>' +
        '<p class="yv-sub">在 云 南 ，住 进 日 子</p>' +
        '<div class="yv-line"></div>' +
        '<label for="yv-gate-pw">请输入邀请密码</label>' +
        '<input id="yv-gate-pw" type="password" inputmode="numeric" autocomplete="off" placeholder="邀请密码" aria-describedby="yv-gate-err">' +
        '<div class="yv-err" id="yv-gate-err" role="alert"></div>' +
        '<button type="button" id="yv-gate-go">进 入 云 暖</button>' +
        '<p class="yv-foot">此站为受邀访客开放<br>密码由云暖工作人员提供</p>' +
      '</div>';
    document.body.appendChild(gate);
    requestAnimationFrame(function () { gate.classList.add('yv-in'); });

    var input = gate.querySelector('#yv-gate-pw');
    var err = gate.querySelector('#yv-gate-err');
    var card = gate.querySelector('.yv-card');
    var btn = gate.querySelector('#yv-gate-go');

    setTimeout(function () { if (input) input.focus(); }, 700);

    function fail(msg) {
      err.textContent = msg;
      err.classList.add('yv-show');
      card.classList.remove('yv-shake');
      void card.offsetWidth;
      card.classList.add('yv-shake');
      input.value = '';
      input.focus();
    }

    function submit() {
      var v = input.value;
      if (!v) { fail('请先输入邀请密码'); return; }
      if (!check(v)) { fail('密码不正确，请核对邀请信息中的密码'); return; }
      try {
        localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), v: 1 }));
      } catch (e) {}
      err.classList.remove('yv-show');
      gate.style.transition = 'opacity .5s ease';
      gate.style.opacity = '0';
      setTimeout(function () {
        root.removeAttribute('data-yv-locked');
        window.__YV_LOCKED = false;
        gate.remove();
        try { location.reload(); } catch (e) {}
      }, 500);
    }

    btn.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      if (err.classList.contains('yv-show')) err.classList.remove('yv-show');
    });
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
