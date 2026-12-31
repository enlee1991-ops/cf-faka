import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/** 存进 localStorage 的主题偏好：只保留日间 / 夜间两态 */
export type ThemeMode = "light" | "dark";

/** localStorage 键名（index.html 首屏脚本里也用这个键，改的话两处一起改） */
const KEY = "faka_theme";

const LABEL: Record<ThemeMode, string> = { light: "日间", dark: "夜间" };

/** 读取用户上次选的模式（没选过返回 null，交给后台主题设置决定） */
export function readPref(): ThemeMode | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

/** 记住用户的选择并立即生效 */
export function writePref(mode: ThemeMode) {
  document.documentElement.classList.toggle("dark", mode === "dark");
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
}

/** 日间 / 夜间 两态切换按钮（仿 DD 与异次元发卡右上角那个圆按钮） */
export function ThemeToggle({ className }: { className?: string }) {
  const [mode, setMode] = useState<ThemeMode>(() => readPref() ?? "dark");

  // 页面主题可能被后台设置或 applyTheme 改写，监听 <html> 的 class 变化，保证按钮图标始终和页面一致
  useEffect(() => {
    const sync = () => setMode(readPref() ?? (document.documentElement.classList.contains("dark") ? "dark" : "light"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  const dark = mode === "dark";
  const next: ThemeMode = dark ? "light" : "dark";
  const label = `当前${LABEL[mode]}模式，点击切换到${LABEL[next]}`;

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
        "border-border bg-card/60 text-foreground hover:border-primary inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-transform duration-300 hover:rotate-[15deg]",
        className,
      )}
    >
      {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
    </button>
  );
}
