import { Link, useLocation } from "wouter";
import { Box, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [location] = useLocation();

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
                // Fallback icon if image fails
                (e.target as HTMLElement).style.display = 'none';
                (e.target as HTMLElement).nextElementSibling?.classList.remove('hidden');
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

        <div className="flex items-center gap-4">
          <Link 
            href="/upload"
            className="px-5 py-2.5 rounded-full font-semibold text-sm bg-foreground text-background shadow-md hover:bg-primary hover:text-white hover:shadow-primary/25 transition-all duration-300 active:scale-95"
          >
            New Project
          </Link>
        </div>
      </div>
    </nav>
  );
}
