import { Hono } from "hono";
import { ensureSchema } from "./db";
import type { AppEnv, Platform } from "./platform";
import { admin } from "./routes/admin";
import { shop } from "./routes/shop";
import { supplyApi } from "./routes/supply-api";
import { storefront } from "./theme/storefront";
import { gateMiddleware } from "./services/gate";

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">  <defs>    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">      <stop offset="0%" stop-color="#3a0b10"/>      <stop offset="100%" stop-color="#0d0406"/>    </linearGradient>    <linearGradient id="shell" x1="0.2" y1="0" x2="0.8" y2="1">      <stop offset="0%" stop-color="#8a7452"/>      <stop offset="45%" stop-color="#3c332a"/>      <stop offset="100%" stop-color="#100c09"/>    </linearGradient>  </defs>  <rect width="512" height="512" rx="96" fill="url(#bg)"/>  <circle cx="256" cy="256" r="196" fill="none" stroke="#ffd27a" stroke-opacity="0.18" stroke-width="6"/>  <!-- 龟甲 -->  <path d="M112 300 C 112 200 176 148 256 148 C 336 148 400 200 400 300 C 400 312 392 320 378 320 L 134 320 C 120 320 112 312 112 300 Z"        fill="url(#shell)" stroke="#0a0705" stroke-width="10"/>  <path d="M112 300 C 112 200 176 148 256 148 C 336 148 400 200 400 300"        fill="none" stroke="#ffd27a" stroke-width="6" stroke-opacity="0.45"/>  <g stroke="#ffb347" stroke-opacity="0.5" stroke-width="6" fill="none">    <path d="M180 320 L 180 196 M 256 320 L 256 152 M 332 320 L 332 196"/>    <path d="M130 250 L 382 250"/>  </g>  <!-- 蛇 -->  <path d="M404 372 C 340 360 296 330 272 276 C 250 226 268 186 320 176"        fill="none" stroke="#1a0a08" stroke-width="40" stroke-linecap="round"/>  <path d="M404 372 C 340 360 296 330 272 276 C 250 226 268 186 320 176"        fill="none" stroke="#f2561d" stroke-width="26" stroke-linecap="round"/>  <circle cx="336" cy="170" r="26" fill="#f2561d" stroke="#1a0a08" stroke-width="8"/>  <circle cx="328" cy="162" r="7" fill="#ffd07a"/>  <circle cx="348" cy="162" r="7" fill="#ffd07a"/>  <!-- 足 -->  <g fill="#2b241c" stroke="#0a0705" stroke-width="8">    <path d="M140 330 L 108 396 L 156 396 L 178 330 Z"/>    <path d="M372 330 L 404 396 L 356 396 L 334 330 Z"/>  </g></svg>`;

export function createApp(getPlatform: (c: any) => Platform, schemaKey: (c: any) => object) {
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    const platform = getPlatform(c);
    await ensureSchema(platform.db, schemaKey(c));
    c.set("platform", platform);
    const res = await gateMiddleware(c, next);
    if (res) return res;
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: err.message || "服务器错误" }, 500);
  });

  app.route("/api/admin", admin);
  app.route("/api/supply/v1", supplyApi);
  app.route("/api", shop);
  app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

  app.get("/uploads/*", async (c) => {
    const key = decodeURIComponent(c.req.path.replace(/^\/uploads\//, ""));
    if (!key || key.includes("..")) return c.notFound();
    const obj = await c.get("platform").storage.get(key);
    if (!obj) return c.notFound();
    return new Response(obj.body as BodyInit, {
      headers: { "content-type": obj.contentType, "cache-control": "public, max-age=31536000, immutable" },
    });
  });

  // PWA：manifest 与图标直接由 Worker 提供（不用在仓库里放 public 文件夹）
  app.get("/manifest.webmanifest", (c) =>
    c.body(
      JSON.stringify({
        name: "玄武盒子",
        short_name: "玄武盒子",
        description: "自动发货 · 安全快捷",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#0d0d1a",
        theme_color: "#0d0d1a",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      }),
      200,
      { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" },
    ),
  );

  // 后台专属 PWA manifest：手机上「添加到主屏幕」后，桌面图标点开直接进后台（独立窗口、无地址栏）
  app.get("/admin.webmanifest", (c) =>
    c.body(
      JSON.stringify({
        name: "玄武盒子 · 后台",
        short_name: "玄武后台",
        start_url: "/admin",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#ffffff",
        theme_color: "#ffffff",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      }),
      200,
      { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" },
    ),
  );

  app.get("/icon.svg", (c) =>
    c.body(ICON_SVG, 200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400" }),
  );
  // 自定义主题的前台页面（未启用主题或主题缺少对应模板时，交给后面的内置前台）
  app.route("/", storefront);

  return app;
}

