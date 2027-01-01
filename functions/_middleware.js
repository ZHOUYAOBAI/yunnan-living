/**
 * 云暖・旅居 —— 全站访问密码门（服务端校验版）
 *
 * 部署在 Cloudflare Pages Functions 上：所有请求先经过这里，
 * 未通过密码校验的访客，服务器不会把页面内容发出去（绕不过）。
 *
 * 环境变量（可选，优先级高于内置值）：
 *   GATE_PASSWORD  明文密码（建议在 Cloudflare 后台配置）
 *   GATE_SECRET    Cookie 签名密钥（建议 32+ 位随机串）
 */

const SALT = 'yunnan-living-gate-v1';
const PASS_HASH = '43df14ada40fae3a32043485e4bf69e3e1122394bf6562512f82a5a653dd87dc'; /* sha256(密码 + SALT) */
const FALLBACK_SECRET = 'e184f7b24fd05a18d6dea833789d595db03dbbf4b87b0e15d38c4ce866f6e217';  /* 2027-01-01 轮换：旧 cookie 全部失效，全员重新验证 */

const COOKIE = 'yv_pass';
const TTL = 30 * 24 * 3600 * 1000;        /* 30 天免登录 */
const MAX_FAILS = 6;                       /* 10 分钟内最多 6 次错误 */
const FAIL_WINDOW = 10 * 60 * 1000;

const enc = new TextEncoder();

async function sha256hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- 失败限流（单实例内存，够挡暴力猜） ---------- */
const fails = new Map();

function failCount(ip) {
  const rec = fails.get(ip);
  if (!rec) return 0;
  if (Date.now() - rec.t > FAIL_WINDOW) { fails.delete(ip); return 0; }
  return rec.n;
}

function markFail(ip) {
  const rec = fails.get(ip);
  if (!rec || Date.now() - rec.t > FAIL_WINDOW) fails.set(ip, { t: Date.now(), n: 1 });
  else { rec.n += 1; rec.t = Date.now(); }
}

function clearFail(ip) { fails.delete(ip); }

/* ---------- Cookie 校验 ---------- */
function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  const parts = raw.split(';');
  for (const p of parts) {
    const [k, ...rest] = p.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

async function isAuthed(request, secret) {
  const v = readCookie(request, COOKIE);
  if (!v || !v.includes('.')) return false;
  const [expStr, sig] = v.split('.');
  const exp = Number(expStr);
  if (!exp || exp < Date.now()) return false;
  const want = await hmacHex(secret, 'v1:' + exp);
  return sig === want;
}

function safeNext(v) {
  const s = String(v || '/');
  if (!s.startsWith('/') || s.startsWith('//') || s.includes('\\')) return '/';
  return s;
}

/* ---------- 密码页 ---------- */
function gatePage(opts) {
  const error = opts.error || '';
  const next = safeNext(opts.next);
  const errorBox = error
    ? '<p class="err show">' + error.replace(/</g, '&lt;') + '</p>'
    : '<p class="err"></p>';
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>云暖・旅居 · 受邀访问</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="https://miaoda.feishu.cn/fonts/css2?family=Noto+Serif+SC:wght@400;600&family=Noto+Sans+SC:wght@300;400;500&display=swap">
<style>
*{box-sizing:border-box;}
html,body{height:100%;}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px;
  font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
  color:#1e4032;overflow:hidden;background-color:#0f2b24;
  background-image:url(/assets/img/hero-1.jpg);background-position:center center;
  background-size:cover;background-repeat:no-repeat;background-attachment:fixed;}
.veil{position:fixed;inset:0;background:
  radial-gradient(120% 90% at 22% 18%,rgba(255,214,150,.20),transparent 60%),
  linear-gradient(180deg,rgba(12,38,30,.55),rgba(12,38,30,.72));}
.card{position:relative;z-index:2;width:min(440px,calc(100vw - 40px));padding:44px 38px 34px;
  border-radius:22px;text-align:center;background:rgba(250,247,239,.88);
  backdrop-filter:blur(18px) saturate(1.1);-webkit-backdrop-filter:blur(18px) saturate(1.1);
  border:1px solid rgba(255,255,255,.55);
  box-shadow:0 30px 70px rgba(8,30,22,.35),0 2px 0 rgba(255,255,255,.6) inset;
  animation:rise .7s cubic-bezier(.2,.8,.25,1) both;}
@keyframes rise{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);}}
.mark{width:46px;height:46px;margin:0 auto 16px;display:block;}
h1{margin:0 0 6px;font-family:"Noto Serif SC","Songti SC",serif;font-size:23px;letter-spacing:.16em;
  color:#1e4032;font-weight:600;}
.sub{margin:0 0 26px;font-size:12.5px;letter-spacing:.28em;color:#7d8f7a;}
.line{width:54px;height:1px;margin:0 auto 26px;background:linear-gradient(90deg,transparent,#c66b3d,transparent);opacity:.55;}
label{display:block;font-size:13px;color:#43604f;letter-spacing:.06em;margin-bottom:12px;}
input{width:100%;padding:15px 18px;font-size:16px;letter-spacing:.14em;color:#1e4032;
  background:rgba(255,255,255,.92);border:1px solid rgba(30,64,50,.16);border-radius:12px;
  outline:none;transition:border-color .25s,box-shadow .25s;text-align:center;font-family:inherit;}
input:focus{border-color:rgba(198,107,61,.55);box-shadow:0 0 0 3px rgba(198,107,61,.13);}
input::placeholder{color:#a9b8a6;letter-spacing:.1em;font-size:14px;}
.err{min-height:18px;margin:10px 0 2px;font-size:12.5px;color:#b5462f;letter-spacing:.04em;}
.err.show{animation:shake .42s cubic-bezier(.36,.07,.19,.97);}
@keyframes shake{10%,90%{transform:translateX(-2px);}20%,80%{transform:translateX(3px);}30%,50%,70%{transform:translateX(-5px);}40%,60%{transform:translateX(5px);}}
button{width:100%;margin-top:14px;padding:15px 0;border:0;border-radius:12px;cursor:pointer;
  font-size:15px;letter-spacing:.22em;color:#fff8ee;font-family:inherit;
  background:linear-gradient(135deg,#c66b3d,#b25a31);box-shadow:0 12px 26px rgba(198,107,61,.32);
  transition:transform .2s,box-shadow .3s,filter .3s;}
button:hover{transform:translateY(-1px);box-shadow:0 16px 32px rgba(198,107,61,.38);filter:brightness(1.04);}
button:active{transform:translateY(0);}
.foot{margin:22px 0 0;font-size:11.5px;color:#8a9a86;letter-spacing:.08em;line-height:1.8;}
@media (max-width:520px){.card{padding:34px 24px 28px;border-radius:18px;}h1{font-size:20px;}}
@media (prefers-reduced-motion:reduce){.card{animation:none;}}
</style>
</head>
<body>
<div class="veil"></div>
<div class="card">
  <svg class="mark" viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="14" fill="#c66b3d"/>
    <path d="M10 32 L18 18 L24 27 L29 21 L38 32 Z" fill="#fdf6ec"/>
    <circle cx="33" cy="15" r="3.2" fill="#f7d9b8"/>
  </svg>
  <h1>云暖 · 旅居</h1>
  <p class="sub">在 云 南 ，住 进 日 子</p>
  <div class="line"></div>
  <form method="post" action="/__gate">
    <label for="pw">请输入邀请密码</label>
    <input id="pw" name="pw" type="password" inputmode="text" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="邀请密码" autofocus required>
    <input type="hidden" name="next" value="${next.replace(/"/g, '&quot;')}">
    ${errorBox}
    <button type="submit">进 入 云 暖</button>
  </form>
  <p class="foot">此站为受邀访客开放<br>密码由云暖工作人员提供</p>
</div>
</body>
</html>`;
  return new Response(html, {
    status: opts.status || 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}

/* ---------- 主入口 ---------- */
export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  const secret = env.GATE_SECRET || FALLBACK_SECRET;
  const passHash = env.GATE_PASSWORD ? await sha256hex(String(env.GATE_PASSWORD) + SALT) : PASS_HASH;

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';

  /* 1) 提交密码 */
  if (request.method === 'POST' && url.pathname === '/__gate') {
    const nextPath = safeNext((await (async () => {
      try { return (await request.clone().formData()).get('next'); } catch (e) { return '/'; }
    })()));

    if (failCount(ip) >= MAX_FAILS) {
      return gatePage({ error: '尝试次数过多，请 10 分钟后再试', next: nextPath, status: 429 });
    }

    let pw = '';
    try {
      const form = await request.formData();
      pw = String(form.get('pw') || '').trim();
    } catch (e) {
      return gatePage({ error: '请先输入邀请密码', next: nextPath, status: 400 });
    }

    if (!pw) return gatePage({ error: '请先输入邀请密码', next: nextPath, status: 400 });

    if (await sha256hex(pw + SALT) === passHash) {
      clearFail(ip);
      const exp = Date.now() + TTL;
      const sig = await hmacHex(secret, 'v1:' + exp);
      return new Response(null, {
        status: 303,
        headers: {
          Location: nextPath,
          'Set-Cookie': `${COOKIE}=${exp}.${sig}; Path=/; Max-Age=${Math.floor(TTL / 1000)}; HttpOnly; Secure; SameSite=Lax`,
          'Cache-Control': 'no-store',
        },
      });
    }

    markFail(ip);
    return gatePage({ error: '密码不正确，请核对邀请信息中的密码', next: nextPath, status: 401 });
  }

  /* 2) 已通过校验 → 正常放行 */
  if (await isAuthed(request, secret)) {
    return next();
  }

  /* 3) 未通过：只挡 HTML 页面，静态资源照常（密码页自己要加载图/字体） */
  const resp = await next();
  const ct = resp.headers.get('content-type') || '';
  if (!ct.includes('text/html')) return resp;

  return gatePage({ next: url.pathname + url.search, status: 200 });
}
