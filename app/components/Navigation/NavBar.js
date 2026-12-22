"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import UserHeader from "../UserHeader";
import MessageBadge from "./MessageBadge";
import ThemeToggle from "../ThemeToggle";
import ThemeLogo from "../ThemeLogo";

export default function NavBar({ user, unreadCount = 0 }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", requiresAuth: true },
    { href: "/search", label: "Browse Letters", requiresAuth: false },
    { href: "/myshares", label: "My Shares", requiresAuth: true },
    { href: "/watchlist", label: "My Agent Watchlist", requiresAuth: true },
    { href: "/contact", label: "Contact", requiresAuth: false }
  ];

  const visibleLinks = navLinks.filter(link => 
    !link.requiresAuth || (link.requiresAuth && user)
  );

  const isActiveLink = (href) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname?.startsWith(href);
  };

  return (
    <nav className="bg-white dark:bg-black shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Desktop Navigation */}
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-2 text-xl font-bold text-primary hover:text-primary/90">
              <ThemeLogo width={48} height={48} className="rounded" />
              <span>QueryCreek</span>
            </Link>
            <div className="hidden md:flex space-x-6">
              {visibleLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm transition-colors",
                    isActiveLink(link.href)
                      ? "text-primary font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Toggle mobile menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <nav className="flex flex-col space-y-4 mt-6">
                  {visibleLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "px-3 py-2 rounded-md text-base font-medium transition-colors",
                        isActiveLink(link.href)
                          ? "text-primary bg-primary/10"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                  
                  {/* Mobile Auth Buttons */}
                  {!user && (
                    <div className="pt-4 space-y-2">
                      <Link
                        href="/login"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button variant="default" className="w-full">
                          Login
                        </Button>
                      </Link>
                      <Link
                        href="/signup"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button variant="outline" className="w-full">
                          Sign Up
                        </Button>
                      </Link>
                    </div>
                  )}
                  
                  {/* Mobile User Section */}
                  {user && (
                    <div className="pt-4 border-t">
                      <UserHeader showWelcome={true} />
                    </div>
                  )}
                  
                  {/* Mobile Theme Toggle */}
                  <div className="pt-4 border-t flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Theme</span>
                    <ThemeToggle />
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>

          {/* Right Side - Theme Toggle, Messages and User (Desktop) */}
          <div className="hidden md:flex items-center space-x-4">
            <ThemeToggle />
            {user ? (
              <>
                <MessageBadge count={unreadCount} />
                <UserHeader showWelcome={true} />
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline">
                    Login
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button>
                    Sign Up
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
