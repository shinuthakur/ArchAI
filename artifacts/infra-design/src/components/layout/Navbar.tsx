import { Link, useLocation } from "wouter";
import { Home, ShoppingCart, LogIn, LogOut, User, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useState } from "react";

export function Navbar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { totalItems, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-white/20 px-6 py-4 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-3 group focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform duration-300">
            <img
              src={`${import.meta.env.BASE_URL}images/logo-mark.png`}
              alt="ArchAI Logo"
              className="w-6 h-6 invert brightness-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = "none";
                (e.target as HTMLElement).nextElementSibling?.classList.remove("hidden");
              }}
            />
            <Home className="w-5 h-5 text-white hidden" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-foreground">
            Arch<span className="text-primary">AI</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link
            href="/"
            className={cn(
              "text-sm font-medium transition-colors hover:text-primary",
              location === "/" ? "text-primary" : "text-muted-foreground"
            )}
          >
            Overview
          </Link>
          <a
            href="/#pricing"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Pricing
          </a>
          <Link
            href="/marketplace"
            className={cn(
              "text-sm font-medium transition-colors hover:text-primary",
              location === "/marketplace" ? "text-primary" : "text-muted-foreground"
            )}
          >
            Marketplace
          </Link>
          <Link
            href="/upload"
            className={cn(
              "text-sm font-medium transition-colors hover:text-primary",
              location === "/upload" ? "text-primary" : "text-muted-foreground"
            )}
          >
            Start Designing
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={openCart}
            className="relative p-2.5 rounded-xl hover:bg-muted transition-colors"
            aria-label="Cart"
          >
            <ShoppingCart className="w-5 h-5 text-foreground" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                {totalItems > 9 ? "9+" : totalItems}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-muted rounded-xl">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center">
                  <User className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="text-sm font-medium text-foreground truncate max-w-24">
                  {user.name ?? user.phone.slice(-10)}
                </span>
              </div>
              <button
                onClick={logout}
                className="p-2.5 rounded-xl hover:bg-red-50 hover:text-red-500 transition-colors text-muted-foreground"
                title="Sign out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm bg-foreground text-background shadow-md hover:bg-primary hover:text-white hover:shadow-primary/25 transition-all duration-300 active:scale-95"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          )}

          <Link
            href="/upload"
            className="hidden md:flex px-5 py-2.5 rounded-full font-semibold text-sm bg-gradient-to-r from-primary to-accent text-white shadow-md hover:shadow-primary/30 transition-all duration-300 active:scale-95"
          >
            New Project
          </Link>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-xl hover:bg-muted transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden mt-4 pt-4 border-t border-border space-y-2">
          {[
            { href: "/", label: "Overview" },
            { href: "/marketplace", label: "Marketplace" },
            { href: "/upload", label: "Start Designing" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "block px-4 py-2.5 rounded-xl text-sm font-medium transition-colors",
                location === href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
              )}
            >
              {label}
            </Link>
          ))}
          {user ? (
            <button
              onClick={() => { logout(); setMobileOpen(false); }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-medium bg-foreground text-background text-center"
            >
              Sign In
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
