import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { cn, getRoleLabel } from "@/lib/utils";
import {
  Bell, ChevronRight, ClipboardList, FileBarChart2, HardHat, LayoutDashboard,
  LogOut, Menu, QrCode, ShieldCheck, ShieldX, Users, UserSquare2, X, Settings
} from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const KDF_LOGO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663040608424/D9HyU32rbzwGnoTxapoVoq/KDF_71e1d833.png";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/", icon: <LayoutDashboard size={18} /> },
  { label: "Pre-Registration", href: "/pre-registration", icon: <ClipboardList size={18} />, roles: ["admin", "officer"] },
  { label: "Gate Control", href: "/gate-control", icon: <ShieldCheck size={18} />, roles: ["admin", "gate_personnel"] },
  { label: "Visitor Management", href: "/visitors", icon: <UserSquare2 size={18} /> },
  { label: "Notifications", href: "/notifications", icon: <Bell size={18} /> },
  { label: "Reports & Analytics", href: "/reports", icon: <FileBarChart2 size={18} /> },
  { label: "User Management", href: "/users", icon: <Users size={18} />, roles: ["admin"] },
  { label: "Watchlist", href: "/blacklist", icon: <ShieldX size={18} />, roles: ["admin"] },
  { label: "Contractors", href: "/contractors", icon: <HardHat size={18} /> },
  { label: "QR Management", href: "/qr-management", icon: <QrCode size={18} />, roles: ["admin", "officer"] },
  { label: "System Config", href: "/config", icon: <Settings size={18} />, roles: ["admin"] },
  { label: "Profile & Settings", href: "/profile", icon: <UserSquare2 size={18} /> },
];

export default function MvmsLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: unreadCount = 0 } = trpc.notifications.unreadCount.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  // Close sidebar on navigation
  useEffect(() => { setSidebarOpen(false); }, [location]);

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [sidebarOpen]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <img src={KDF_LOGO} alt="KDF" className="w-20 h-20 object-contain animate-pulse" />
          <p className="text-muted-foreground font-military text-sm tracking-widest">LOADING SECURE SYSTEM...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = getLoginUrl();
    return null;
  }

  const filteredNav = navItems.filter(item =>
    !item.roles || (user?.role && item.roles.includes(user.role))
  );

  // Split nav: main items (all except profile) and profile at bottom
  const mainNavItems = filteredNav.filter(item => item.href !== "/profile");
  const profileItem = filteredNav.find(item => item.href === "/profile");

  const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) ?? "U";

  const pageTitle = location === "/"
    ? "Operations Dashboard"
    : location.replace(/^\//, "").split("/")[0].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  const SidebarContent = () => (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto lg:w-64",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}
      style={{ background: "var(--sidebar)" }}
    >
      {/* Top KDF Flag stripe */}
      <div className="h-1.5 w-full flex-shrink-0 flex">
        <div className="flex-1" style={{ background: "var(--kdf-crimson)" }} />
        <div className="flex-1" style={{ background: "var(--kdf-sky)" }} />
        <div className="flex-1" style={{ background: "var(--kdf-navy)" }} />
      </div>

      {/* Logo / Brand */}
      <div className="flex items-center gap-3 px-4 py-4 flex-shrink-0 border-b" style={{ borderColor: "var(--sidebar-border)" }}>
        <div
          className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-white flex items-center justify-center shadow-md"
          style={{ outline: "2px solid var(--kdf-gold)", outlineOffset: "1px" }}
        >
          <img src={KDF_LOGO} alt="Kenya Defence Forces" className="w-11 h-11 object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-military text-xs tracking-widest leading-tight" style={{ color: "var(--kdf-gold)" }}>
            KENYA DEFENCE FORCES
          </p>
          <p className="font-semibold text-xs leading-tight mt-0.5 truncate" style={{ color: "var(--sidebar-foreground)", opacity: 0.85 }}>
            Visitor Management System
          </p>
        </div>
        <button
          className="ml-auto lg:hidden flex-shrink-0 p-1.5 rounded-md hover:opacity-80 transition-opacity"
          onClick={() => setSidebarOpen(false)}
          style={{ color: "var(--sidebar-foreground)" }}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      {/* User info */}
      <div className="px-4 py-3 flex-shrink-0 border-b" style={{ borderColor: "var(--sidebar-border)" }}>
        <div className="flex items-center gap-3">
          <Avatar className="w-9 h-9 flex-shrink-0">
            <AvatarFallback className="text-xs font-semibold" style={{ background: "var(--kdf-crimson)", color: "#fff" }}>
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: "var(--sidebar-foreground)" }}>{user?.name ?? "User"}</p>
            <p className="text-xs truncate" style={{ color: "var(--kdf-gold)", opacity: 0.9 }}>{getRoleLabel(user?.role ?? "")}</p>
          </div>
        </div>
      </div>

      {/* Navigation — scrollable area takes all remaining space */}
      <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-3" style={{ WebkitOverflowScrolling: "touch" } as React.CSSProperties}>
        <div className="space-y-0.5">
          {mainNavItems.map(item => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-150 group select-none",
                  isActive ? "" : "hover:opacity-80 active:opacity-60"
                )}
                style={isActive
                  ? { background: "var(--kdf-crimson)", color: "#fff" }
                  : { color: "var(--sidebar-foreground)" }
                }
              >
                <span className={cn("flex-shrink-0", isActive ? "" : "opacity-70 group-hover:opacity-100")}>
                  {item.icon}
                </span>
                <span className="flex-1 leading-tight">{item.label}</span>
                {item.href === "/notifications" && unreadCount > 0 && (
                  <Badge
                    className="text-xs px-1.5 py-0 h-5 min-w-5 flex items-center justify-center border-0 flex-shrink-0"
                    style={{ background: "var(--kdf-gold)", color: "#000" }}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Badge>
                )}
                {isActive && <ChevronRight size={14} className="opacity-60 flex-shrink-0" />}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Bottom actions — always visible */}
      <div className="px-3 py-3 flex-shrink-0 border-t space-y-0.5" style={{ borderColor: "var(--sidebar-border)" }}>
        {profileItem && (
          <Link
            href="/profile"
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all hover:opacity-80 active:opacity-60"
            style={{ color: "var(--sidebar-foreground)" }}
          >
            <UserSquare2 size={18} className="opacity-70 flex-shrink-0" />
            <span>Profile &amp; Settings</span>
          </Link>
        )}
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all hover:opacity-80 active:opacity-60"
          style={{ color: "var(--sidebar-foreground)" }}
        >
          <LogOut size={18} className="opacity-70 flex-shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Bottom KDF flag stripe */}
      <div className="h-1.5 w-full flex-shrink-0 flex">
        <div className="flex-1" style={{ background: "var(--kdf-crimson)" }} />
        <div className="flex-1" style={{ background: "var(--kdf-sky)" }} />
        <div className="flex-1" style={{ background: "var(--kdf-navy)" }} />
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <SidebarContent />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 px-4 sm:px-6 h-14 bg-card border-b border-border shadow-sm flex-shrink-0">
          {/* Hamburger — mobile only */}
          <button
            className="lg:hidden flex-shrink-0 p-1.5 -ml-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          {/* KDF logo + breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={KDF_LOGO} alt="KDF" className="w-7 h-7 object-contain hidden sm:block flex-shrink-0" />
            <div className="hidden sm:flex flex-col leading-none flex-shrink-0">
              <span className="font-military text-xs tracking-widest" style={{ color: "var(--kdf-crimson)" }}>KDF</span>
              <span className="text-xs text-muted-foreground">VMS</span>
            </div>
            <ChevronRight size={12} className="hidden sm:block text-muted-foreground/50 flex-shrink-0" />
            <span className="text-sm font-semibold text-foreground truncate">{pageTitle}</span>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1.5 ml-auto flex-shrink-0">
            <Link
              href="/notifications"
              className="relative p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span
                  className="absolute top-1 right-1 w-2 h-2 rounded-full"
                  style={{ background: "var(--kdf-crimson)" }}
                />
              )}
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-muted transition-colors">
                  <Avatar className="w-7 h-7">
                    <AvatarFallback className="text-xs font-semibold text-white" style={{ background: "var(--kdf-crimson)" }}>
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:block text-sm font-medium">{user?.name?.split(" ")[0]}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-3 py-2">
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{getRoleLabel(user?.role ?? "")}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">Profile &amp; Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
