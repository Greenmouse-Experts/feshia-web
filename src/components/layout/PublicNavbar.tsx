import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { getDashboardRouteForRole } from "@/api/authApi";

type DropdownKey = "discover" | "resources" | "about" | null;

const FESHIA_LOGO = "/logo.png";

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const openChat = useUiStore((s) => s.openChat);
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const toggleMenu = (key: Exclude<DropdownKey, null>) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 text-white transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-[#111115]/90 backdrop-blur-md shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div
        ref={navRef}
        className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8"
      >
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src={FESHIA_LOGO}
            alt="FESHIA"
            className="h-11 w-auto object-contain drop-shadow-xs"
            draggable={false}
          />
        </Link>

        {/* Uncongested Desktop Navigation inside translucent pill */}
        <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-black/45 px-2 py-1.5 backdrop-blur-md lg:flex">
          <Link
            to="/"
            activeOptions={{ exact: true }}
            activeProps={{ className: "text-[#ED268F] bg-white/10" }}
            className="rounded-full px-4 py-1.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 hover:text-[#ED268F]"
          >
            Home
          </Link>

          {/* Discover Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("discover")}
              className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 hover:text-[#ED268F] cursor-pointer"
            >
              Discover
              <ChevronDown
                className={`h-4 w-4 transition-transform ${openMenu === "discover" ? "rotate-180 text-[#ED268F]" : ""}`}
              />
            </button>
            {openMenu === "discover" && (
              <div className="absolute top-full left-0 mt-3 w-60 rounded-xl border border-border bg-white p-1.5 text-foreground shadow-xl">
                <Link
                  to="/universities"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  <p className="font-semibold text-foreground">
                    Institution Directory
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Search global cached institutions
                  </p>
                </Link>
                <Link
                  to="/destinations"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  <p className="font-semibold text-foreground">
                    Study Destinations
                  </p>
                  <p className="text-xs text-muted-foreground">
                    UK, USA, Canada, Germany & more
                  </p>
                </Link>
                <Link
                  to="/ai-search"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-accent">
                    <Sparkles className="h-3.5 w-3.5" /> AI Deep Search
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Natural-language admission research
                  </p>
                </Link>
              </div>
            )}
          </div>

          {/* Resources Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("resources")}
              className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 hover:text-[#ED268F] cursor-pointer"
            >
              Resources
              <ChevronDown
                className={`h-4 w-4 transition-transform ${openMenu === "resources" ? "rotate-180 text-[#ED268F]" : ""}`}
              />
            </button>
            {openMenu === "resources" && (
              <div className="absolute top-full left-0 mt-3 w-56 rounded-xl border border-border bg-white p-1.5 text-foreground shadow-xl">
                <Link
                  to="/blogs"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  <p className="font-semibold text-foreground">
                    Blogs & Student Stories
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Guides & lived experiences
                  </p>
                </Link>
                <Link
                  to="/events"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  <p className="font-semibold text-foreground">
                    Events & Webinars
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Upcoming fairs & clinics
                  </p>
                </Link>
                <Link
                  to="/faqs"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  <p className="font-semibold text-foreground">FAQs</p>
                  <p className="text-xs text-muted-foreground">
                    Admissions, visas & platform
                  </p>
                </Link>
              </div>
            )}
          </div>

          {/* About Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("about")}
              className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 hover:text-[#ED268F] cursor-pointer"
            >
              About
              <ChevronDown
                className={`h-4 w-4 transition-transform ${openMenu === "about" ? "rotate-180 text-[#ED268F]" : ""}`}
              />
            </button>
            {openMenu === "about" && (
              <div className="absolute top-full left-0 mt-3 w-52 rounded-xl border border-border bg-white p-1.5 text-foreground shadow-xl">
                <Link
                  to="/about"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  About FESHIA
                </Link>
                <Link
                  to="/talk-to-consultant"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Consultancy Services
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Contact Us
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Concise Right Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full border-white/25 bg-black/40 text-white backdrop-blur-md hover:bg-white/15 hover:text-white"
              >
                <Link to={getDashboardRouteForRole(user.role)}>Dashboard</Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="rounded-full bg-black/35 text-zinc-100 backdrop-blur-md hover:bg-white/15 hover:text-white"
              >
                Sign Out
              </Button>
            </>
          ) : (
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-full border border-white/15 bg-black/40 px-4 text-zinc-100 backdrop-blur-md hover:bg-white/15 hover:text-white"
            >
              <Link to="/auth/login">Sign In</Link>
            </Button>
          )}
          <Button
            variant="accent"
            size="sm"
            className="rounded-full px-5 shadow-md"
            onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
          >
            Talk to a Consultant
          </Button>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          className="rounded-lg bg-black/40 p-2 text-white backdrop-blur-md hover:bg-white/15 lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#111115]/95 px-4 py-5 text-white backdrop-blur-md lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {[
              { to: "/", label: "Home" },
              { to: "/universities", label: "Universities" },
              { to: "/destinations", label: "Destinations" },
              { to: "/ai-search", label: "AI Deep Search" },
              { to: "/blogs", label: "Blogs" },
              { to: "/events", label: "Events" },
              { to: "/faqs", label: "FAQs" },
              { to: "/about", label: "About Us" },
              { to: "/talk-to-consultant", label: "Consultancy" },
              { to: "/contact", label: "Contact" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10 hover:text-[#ED268F]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
            <Button
              variant="outline"
              className="border-white/25 bg-white/5 text-white hover:bg-white/15"
              onClick={() => {
                setMobileOpen(false);
                openChat();
              }}
            >
              <Sparkles className="h-4 w-4 text-[#ED268F]" />
              Ask AI Assistant
            </Button>
            <Button
              variant="accent"
              onClick={() => {
                setMobileOpen(false);
                openEnquiryModal({ source: "TALK_TO_CONSULTANT" });
              }}
            >
              Talk to a Consultant
            </Button>
            {user ? (
              <Button
                asChild
                variant="outline"
                className="border-white/25 bg-white/5 text-white hover:bg-white/15"
                onClick={() => setMobileOpen(false)}
              >
                <Link to={getDashboardRouteForRole(user.role)}>
                  Go to Dashboard
                </Link>
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                className="border-white/25 bg-white/5 text-white hover:bg-white/15"
                onClick={() => setMobileOpen(false)}
              >
                <Link to="/auth/login">Sign In</Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
