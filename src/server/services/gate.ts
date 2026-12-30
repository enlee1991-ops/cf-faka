import type { Context, Next } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import type { AppEnv } from "../platform";
import { timingSafeEqual } from "./auth";
import { getSettings } from "./settings";

const COOKIE = "cf_gate";

function toHex(buf: ArrayBuffer | Uint8Array) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 访问口令的签名：HMAC(code)，改口令后旧 Cookie 自动失效 */
async function gateToken(code: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`gate:${code}`));
  return toHex(sig).slice(0, 32);
}

/** 这些路径不经过门禁：后台、供货 API、支付回调、静态资源（JS/CSS/图片等） */
function isExempt(path: string) {
  return /^\/api\/admin(?:\/|$)/.test(path)
    || /^\/api\/supply(?:\/|$)/.test(path)
    || /^\/api\/pay\/notify(?:\/|$)/.test(path)
    || /^\/admin(?:\/|$)/.test(path)
    || /\.[a-z0-9]+$/i.test(path);
}

function gatePage(path: string) {
  const action = path.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return new Response(
    `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>访问受限</title><style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f4f4f5}.box{background:#fff;padding:32px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.08);width:320px;text-align:center}h2{margin:0 0 8px;font-size:20px}p{margin:0 0 16px;color:#71717a;font-size:14px}input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:15px;margin-bottom:12px}button{width:100%;padding:10px 12px;border:0;border-radius:8px;background:#18181b;color:#fff;font-size:15px;cursor:pointer}</style></head><body><div class="box"><h2>访问受限</h2><p>请输入访问口令</p><form method="get" action="${action}"><input name="key" autocomplete="off" placeholder="访问口令" autofocus><button type="submit">进入</button></form></div></body></html>`,
    { status: 403, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

function denied(c: Context, path: string) {
  if (path.startsWith("/api/") || path.startsWith("/uploads/")) {
    return c.json({ error: "访问受限", code: "gate" }, 403);
  }
  return gatePage(path);
}

/** 限时访问门禁中间件：返回 Response 表示已拦截；返回 void 表示放行 */
export async function gateMiddleware(c: Context<AppEnv>, next: Next): Promise<Response | void> {
  const path = c.req.path;
  if (isExempt(path)) return next();

  const s = await getSettings(c.get("platform").db);
  if (s.gate_enabled !== "1") return next();

  // 一键禁止浏览：紧急封禁所有人
  if (s.gate_kill === "1") return denied(c, path);

  // 有效期到期自动关闭
  const expires = parseInt(s.gate_expires_at || "0", 10);
  if (expires > 0 && Math.floor(Date.now() / 1000) > expires) return denied(c, path);

  const code = s.gate_code || "";
  if (!code) return denied(c, path);

  const key = c.req.query("key") || "";
  const token = await gateToken(code, s.jwt_secret);

  if (timingSafeEqual(key, code)) {
    setCookie(c, COOKIE, token, {
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
      maxAge: 60 * 60 * 24 * 365,
      secure: new URL(c.req.url).protocol === "https:",
    });
    return next();
  }

  if (timingSafeEqual(getCookie(c, COOKIE) || "", token)) return next();

  return denied(c, path);
}
