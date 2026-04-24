"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (data.success) setCurrentUser(data.data.username);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
    setCurrentUser(null);
    router.push("/login");
  };

  const isAdmin = currentUser === "admin";

  const navLinks = [
    { href: "/", label: "首页", icon: "🏠" },
    { href: "/score", label: "每日打分", icon: "📝" },
    { href: "/review", label: "每日复盘", icon: "🔍" },
    { href: "/history", label: "历史记录", icon: "📅" },
    { href: "/notes", label: "交易心得", icon: "💡" },
    ...(isAdmin
      ? [
          { href: "/rules", label: "纪律管理", icon: "⚙️" },
          { href: "/users", label: "用户管理", icon: "👥" },
        ]
      : []),
  ];

  if (pathname === "/login") return null;

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-slate-800 text-base tracking-tight hover:opacity-80 transition"
          >
            <span className="text-xl">📈</span>
            <span>复盘系统</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  (
                    link.href === "/"
                      ? pathname === link.href
                      : pathname === link.href ||
                        pathname.startsWith(link.href + "/")
                  )
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="w-px h-5 bg-slate-200 mx-2" />
            {currentUser && (
              <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-md">
                {currentUser}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="ml-1 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all duration-200"
            >
              退出
            </button>
          </div>

          <button
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg
              className="w-5 h-5 text-slate-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {menuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden pb-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition ${
                  (
                    link.href === "/"
                      ? pathname === link.href
                      : pathname === link.href ||
                        pathname.startsWith(link.href + "/")
                  )
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{link.icon}</span>
                {link.label}
              </Link>
            ))}
            <div className="border-t border-slate-100 mt-2 pt-2">
              {currentUser && (
                <span className="block px-3 py-1 text-xs text-slate-400">
                  当前用户：{currentUser}
                </span>
              )}
              <button
                onClick={handleLogout}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 rounded-lg transition"
              >
                退出登录
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
