import { useEffect, useMemo, useState } from "react";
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

  // 顶部导航：页面最上方时透明铺开，向下滚动后收紧 + 毛玻璃 + 底部细线（仿 commu.fun .lq-nav / .lq-nav.s）
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // 导航项：小字、弱化色、胶囊 hover 底色（仿 .lq-nav-link）
  const nav = ({ isActive }: { isActive: boolean }) =>
    cn(
      "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors",
      isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent",
    );

  return (
    <div className="flex min-h-svh flex-col">
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 border-b transition-all duration-300",
          scrolled ? "bg-background/75 border-border backdrop-blur-xl backdrop-saturate-150" : "border-transparent bg-transparent",
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-[1100px] items-center justify-between px-5 transition-all duration-300 sm:px-8",
            scrolled ? "h-12" : "h-16",
          )}
        >
          <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            {site?.logo ? (
              <img src={site.logo} className="size-8 rounded-lg object-cover" />
            ) : (
              <ShoppingBag className="size-5" />
            )}
            <span className="max-w-[10rem] truncate">{site?.site_name || "玄武盒子"}</span>
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={nav}>
              首页
            </NavLink>
            <NavLink to="/query" className={nav}>
              <Search className="size-4" />
              <span className="hidden sm:inline">订单查询</span>
            </NavLink>
            <ThemeToggle className="ml-1.5" />
          </nav>
        </div>
      </header>

      {/* 内容区：最大宽 1100px，顶部留出固定导航高度 */}
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-5 pt-24 pb-12 sm:px-8 sm:pt-28">
        <Outlet />
      </main>

      <footer className="text-muted-foreground border-t py-10 text-center text-xs">
        {site?.site_footer ? (
          <div className="prose-content" dangerouslySetInnerHTML={{ __html: site.site_footer }} />
        ) : (
          <span>© {new Date().getFullYear()} {site?.site_name}</span>
        )}
      </footer>
    </div>
  );
}
