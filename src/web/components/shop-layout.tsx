import { useEffect, useMemo } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { Search, ShoppingBag } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useSite } from "@/lib/site";
import { applyTheme, parseTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ShopLayout() {
  const { info } = useSite();
  const site = info?.site;
  const theme = useMemo(() => parseTheme(site?.theme), [site?.theme]);
  useEffect(() => applyTheme(theme), [theme]);
  // 导航项做成胶囊：选中项 = 主色实心 + 柔光晕（借异次元发卡 .shop-nav__item.active）
  const nav = ({ isActive }: { isActive: boolean }) =>
    cn(
      "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm transition-colors",
      isActive
        ? "bg-primary text-primary-foreground font-medium shadow-[0_4px_14px_rgba(233,69,96,0.28)]"
        : "text-muted-foreground hover:text-foreground hover:bg-primary/10",
    );
  return (
    <div className="flex min-h-svh flex-col">
      {/* 悬浮胶囊顶栏：sticky + 半透明 + 毛玻璃（借异次元发卡 .uc-topbar / .shop-nav） */}
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="bg-card/75 border-border/70 mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full border px-2 shadow-[0_10px_36px_rgba(31,45,70,0.10)] backdrop-blur-xl backdrop-saturate-150">
          <Link to="/" className="flex items-center gap-2 rounded-full py-1.5 pr-3 pl-2 font-semibold">
            {site?.logo ? <img src={site.logo} className="size-7 rounded-lg object-cover" /> : <ShoppingBag className="size-5" />}
            <span className="max-w-[9.5rem] truncate">{site?.site_name || "玄武盒子"}</span>
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={nav}>
              首页
            </NavLink>
            <NavLink to="/query" className={nav}>
              <Search className="size-4" />
              <span className="hidden sm:inline">订单查询</span>
            </NavLink>
            <ThemeToggle className="ml-1" />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="text-muted-foreground border-t py-6 text-center text-xs">
        {site?.site_footer ? (
          <div className="prose-content" dangerouslySetInnerHTML={{ __html: site.site_footer }} />
        ) : (
          <span>© {new Date().getFullYear()} {site?.site_name}</span>
        )}
      </footer>
    </div>
  );
}
