import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/** 存进 localStorage 的主题偏好：日间 / 夜间 / 跟随系统 */
export type ThemeMode = "light" | "dark" | "auto";

/** localStorage 键名（index.html 首屏脚本里也用这个键，改的话两处一起改） */
const KEY = "faka_theme";

/** 点一下按钮的循环顺序（仿异次元发卡：日间 → 夜间 → 自动） */
const ORDER: ThemeMode[] = ["light", "dark", "auto"];

export const MODE_LABEL: Record<ThemeMode, string> = {
  light: "日间",
  dark: "夜间",
  auto: "跟随系统",
};

const systemDark = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

/** 读取用户上次选的模式（没选过返回 null，交给后台主题设置决定） */
export function readPref(): ThemeMode | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" || v === "auto" ? v : null;
  } catch {
    return null;
  }
}

/** 把模式换算成「现在是不是深色」；fallback 用于没选过偏好时沿用当前状态 */
export function resolveDark(mode: ThemeMode | null, fallback = false): boolean {
  if (mode === "light") return false;
  if (mode === "dark") return true;
  if (mode === "auto") return systemDark();
  return fallback;
}

/** 按模式直接改 <html class="dark">（不写入偏好） */
export function applyMode(mode: ThemeMode | null) {
  document.documentElement.classList.toggle("dark", resolveDark(mode, document.documentElement.classList.contains("dark")));
}

/** 记住用户的选择并立即生效 */
export function writePref(mode: ThemeMode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
  applyMode(mode);
}

const ICON: Record<ThemeMode, typeof Sun> = { light: Sun, dark: Moon, auto: Monitor };

/** 日间 / 夜间 / 跟随系统 三态切换按钮（仿 DD 与异次元发卡右上角那个圆按钮） */
export function ThemeToggle({ className }: { className?: string }) {
  const [mode, setMode] = useState<ThemeMode>(() => readPref() ?? "dark");

  // 页面主题可能被后台设置或 applyTheme 改写，监听 <html> 的 class 变化，保证按钮图标/文字始终和页面一致
  useEffect(() => {
    const sync = () => setMode(readPref() ?? (document.documentElement.classList.contains("dark") ? "dark" : "light"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  // 「跟随系统」时，系统切换深浅色要实时跟上
  useEffect(() => {
    if (mode !== "auto" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => document.documentElement.classList.toggle("dark", mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [mode]);

  const next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
  const label = `当前主题：${MODE_LABEL[mode]}，点击切换到${MODE_LABEL[next]}`;
  const Icon = ICON[mode];

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        writePref(next);
        setMode(next);
      }}
      className={cn(
        "border-border/80 text-muted-foreground hover:text-foreground hover:border-primary/60 inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors",
        className,
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
