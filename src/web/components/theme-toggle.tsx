import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const KEY = "faka_theme";

/** 读取用户上次选的模式（没选过返回 null，交给后台主题设置决定） */
export function readPref(): "dark" | "light" | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

/** 应用并记住用户选择的模式 */
export function writePref(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
}

/** 日间 / 夜间切换按钮（仿 DD 云验证右上角那个圆按钮） */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const label = dark ? "切换到日间模式" : "切换到夜间模式";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        const next = !document.documentElement.classList.contains("dark");
        writePref(next);
        setDark(next);
      }}
      className={cn(
        "border-border/80 text-muted-foreground hover:text-foreground hover:border-primary/60 inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors",
        className,
      )}
    >
      {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
    </button>
  );
}
