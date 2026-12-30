import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import {
  ArrowLeftRight, BellRing, Boxes, CreditCard, Handshake, Paintbrush, Palette, FolderTree, KeyRound, LayoutDashboard, LogOut, Menu, Package, Receipt, Settings, ShoppingBag, Ticket, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, getAdminToken, setAdminToken } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "仪表盘", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "订单管理", icon: Receipt },
  { to: "/admin/categories", label: "商品分类", icon: FolderTree },
  { to: "/admin/products", label: "商品管理", icon: Package },
  { to: "/admin/cards", label: "卡密管理", icon: KeyRound },
  { to: "/admin/upstream", label: "货源管理", icon: Boxes },
  { to: "/admin/coupons", label: "优惠券", icon: Ticket },
  { to: "/admin/channels", label: "支付通道", icon: CreditCard },
  { to: "/admin/supply", label: "供货管理", icon: Handshake },
  { to: "/admin/notify", label: "推送管理", icon: BellRing },
  { to: "/admin/design", label: "商城装修", icon: Paintbrush },
  { to: "/admin/themes", label: "主题", icon: Palette },
  { to: "/admin/migrate", label: "数据迁移", icon: ArrowLeftRight },
  { to: "/admin/settings", label: "系统设置", icon: Settings },
];

// 手机底部导航（借异次元发卡 Admin/Mobile/BottomNav：常用 4 页 + 「全部」打开抽屉）
const TABS = [
  { to: "/admin", label: "仪表盘", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "订单", icon: Receipt },
  { to: "/admin/products", label: "商品", icon: Package },
  { to: "/admin/cards", label: "卡密", icon: KeyRound },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const [me, setMe] = useState<{ username: string } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate("/admin/login", { replace: true });
      return;
    }
    api("/api/admin/me").then(setMe).catch(() => {});
  }, [navigate]);

  // 后台专属 PWA：进入后台时把 manifest 换成 /admin.webmanifest（桌面图标直接打开后台），离开时还原前台的
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const prevManifest = link?.getAttribute("href") || "/manifest.webmanifest";
    const prevTheme = themeMeta?.getAttribute("content") || "#0d0d1a";
    link?.setAttribute("href", "/admin.webmanifest");
    themeMeta?.setAttribute("content", "#ffffff");
    document.title = "玄武盒子 · 后台";
    return () => {
      link?.setAttribute("href", prevManifest);
      themeMeta?.setAttribute("content", prevTheme);
    };
  }, []);

  const sidebar = (
    <nav className="grid gap-1 p-3">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )
          }
        >
          <n.icon className="size-4" />
          {n.label}
        </NavLink>
      ))}
    </nav>
  );

  const tabCls = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition-colors",
      isActive ? "text-primary font-medium" : "text-muted-foreground",
    );

  return (
    <div className="bg-muted/30 flex min-h-svh">
      <aside className="bg-background hidden w-56 shrink-0 border-r md:block">
        <Link to="/admin" className="flex h-14 items-center gap-2 border-b px-5 font-semibold">
          <ShoppingBag className="size-5" />
          管理后台
        </Link>
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <aside className="bg-background absolute inset-y-0 left-0 w-60 overflow-y-auto pb-16" onClick={(e) => e.stopPropagation()}>
            <div className="flex h-14 items-center justify-between border-b px-5 font-semibold">
              管理后台
              <Button size="icon" variant="ghost" onClick={() => setOpen(false)}>
                <X />
              </Button>
            </div>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background sticky top-0 z-20 flex h-14 items-center justify-between border-b px-4">
          <Button size="icon" variant="ghost" className="md:hidden" onClick={() => setOpen(true)}>
            <Menu />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-3 text-sm">
            <a href="/" target="_blank" className="text-muted-foreground hover:text-foreground">
              访问前台
            </a>
            <span className="text-muted-foreground hidden sm:inline">{me?.username}</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAdminToken("");
                navigate("/admin/login");
              }}
            >
              <LogOut />
              退出
            </Button>
          </div>
        </header>
        {/* 手机端底部留出导航条高度 */}
        <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6">
          <Outlet />
        </main>
      </div>

      {/* 手机底部导航（md 以上隐藏） */}
      <nav className="bg-background/95 fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={tabCls}>
            <t.icon className="size-5" />
            {t.label}
          </NavLink>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="text-muted-foreground flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition-colors">
          <Menu className="size-5" />
          全部
        </button>
      </nav>
    </div>
  );
}
