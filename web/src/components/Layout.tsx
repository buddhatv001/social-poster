import { Link, useLocation } from "wouter";
import { useAuth } from "../lib/auth";
import { LayoutDashboard, Users, Megaphone, FolderOpen, Calendar, Activity, BarChart3, Settings, LogOut, Rocket } from "lucide-react";
import { clsx } from "clsx";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", icon: Users },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/content", label: "Content", icon: FolderOpen },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/logs", label: "Logs", icon: Activity },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [loc] = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100">
      <aside className="w-60 shrink-0 border-r border-zinc-900 bg-zinc-950 flex flex-col">
        <div className="px-5 py-4 flex items-center gap-2 border-b border-zinc-900">
          <Rocket className="h-5 w-5 text-indigo-400" />
          <span className="font-semibold tracking-wide">Social Poster</span>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {NAV.map((item) => {
            const active = item.href === "/" ? loc === "/" : loc.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href}>
                <a className={clsx(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm",
                  active ? "bg-indigo-600/20 text-indigo-200" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900",
                )}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </a>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-zinc-900 px-3 py-3 text-xs text-zinc-400">
          <div className="flex items-center justify-between">
            <span>{user?.username ?? "—"}</span>
            <button onClick={logout} className="hover:text-red-400 inline-flex items-center gap-1">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 min-h-screen overflow-x-hidden">
        <div className="px-8 py-6 max-w-[1400px]">{children}</div>
      </main>
    </div>
  );
}
