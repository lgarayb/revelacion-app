"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Bot,
  Boxes,
  CalendarDays,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  PackageSearch,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    iconColor: "text-amber-400",
    exact: true,
  },
  {
    href: "/admin/live",
    label: "Torre de Control",
    icon: Map,
    iconColor: "text-emerald-400",
  },
  {
    href: "/admin/calendario",
    label: "Calendario",
    icon: CalendarDays,
    iconColor: "text-cyan-400",
  },
  {
    href: "/admin/paquetes",
    label: "Catálogo & SEO",
    icon: PackageSearch,
    iconColor: "text-purple-400",
  },
  {
    href: "/admin/inventario",
    label: "Inventario",
    icon: Boxes,
    iconColor: "text-sky-400",
  },
  {
    href: "/admin/agente-ia",
    label: "Agente IA",
    icon: Bot,
    iconColor: "text-rose-400",
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const current =
    NAV_ITEMS.find((item) => isActive(item.href, item.exact))?.label ||
    "Panel de control";

  // Cierra el menú móvil al navegar
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800">
          <Link href="/admin" className="text-lg font-black text-white tracking-wider">
            REVELACIÓN<span className="text-amber-500">.ADMIN</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl transition-colors ${
                  active
                    ? "bg-white/[0.06] border border-slate-700 text-white font-semibold"
                    : "border border-transparent hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <Icon size={19} className={item.iconColor} />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800 space-y-1.5">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm hover:bg-white/[0.04] hover:text-white transition-colors"
        >
          <ExternalLink size={18} />
          Ver sitio público
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3.5 py-3 w-full rounded-xl text-sm hover:bg-red-950/60 hover:text-red-400 transition-colors text-left"
        >
          <LogOut size={18} />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] bg-[#020617] text-slate-300 font-sans">
      {/* Sidebar escritorio */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#020617] border-r border-slate-800">
        {sidebar}
      </aside>

      {/* Sidebar móvil */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#020617] border-r border-slate-800">
            {sidebar}
          </aside>
        </div>
      )}

      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-16 lg:h-20 border-b border-slate-800 bg-[#020617]/80 backdrop-blur-xl flex items-center gap-4 px-4 sm:px-8 shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="lg:hidden text-slate-300 hover:text-white"
            aria-label="Abrir menú"
          >
            <Menu className="w-6 h-6" />
          </button>
          <h2 className="text-base lg:text-lg font-bold text-white truncate">
            {current}
          </h2>
          <div className="ml-auto w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-black text-xs font-black flex items-center justify-center">
            AD
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 sm:p-8">{children}</div>
      </main>
    </div>
  );
}