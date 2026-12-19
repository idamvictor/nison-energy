"use client";

import Link from "next/link";
import Image from "next/image";

import { SantaHat } from "@/components/christmas/santa-hat";
import { StringLights } from "@/components/christmas/string-lights";
import { CHRISTMAS } from "@/lib/christmas";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  ShoppingCart,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { SiteSearch } from "@/components/shared/site-search";
import { cn } from "@/lib/utils";
import { useCart } from "@/lib/cart/store";
import { useUnreadCount } from "@/lib/notifications/use-unread-count";
import { authClient } from "@/lib/auth/client";
import { useHydrated } from "@/lib/use-hydrated";
import { signInHref } from "@/lib/auth/redirect";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const accountLinks = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/profile", label: "Profile", icon: User },
  { href: "/account/orders", label: "Orders", icon: ShoppingBag },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/inbox", label: "Inbox", icon: Inbox },
];

type NavLink = {
  href: string;
  label: string;
  children?: { href: string; label: string }[];
  /** Promo item (Deal of the Month): gets a pulsing orange dot. */
  hot?: boolean;
};

const navLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/deals", label: "Deals", hot: true },
  { href: "/home-charging", label: "Residential Chargers" },
  { href: "/workplace-charging", label: "Commercial Chargers" },
  {
    href: "/accessories",
    label: "Accessories",
    children: [
      { href: "/accessories", label: "Cables" },
      { href: "/covers", label: "Covers" },
      { href: "/mounts-and-posts", label: "Mounts & Posts" },
    ],
  },
  {
    href: "/cables",
    label: "Trade Counter",
    children: [
      { href: "/cables?type=meter-tails", label: "Meter Tails" },
      { href: "/cables?type=ev-ultra-install-kit", label: "EV Ultra Install Kit" },
      { href: "/cables?type=cable-management", label: "Cable Management" },
      { href: "/circuit-protection", label: "Circuit Protection" },
    ],
  },
  { href: "/solar-panels", label: "Solar Panels" },
  { href: "/ozev-grants", label: "OZEV Grants" },
];

function initialsOf(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return letters.toUpperCase() || "U";
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  // Query strings (e.g. /cables?type=…) don't affect which tab is active.
  const isActive = (link: string) => {
    const href = link.split("?")[0];
    return href.startsWith("/") && (pathname === href || pathname.startsWith(`${href}/`));
  };
  // A dropdown item is active when any of its pages is.
  const isLinkActive = (link: NavLink) =>
    link.children ? link.children.some((child) => isActive(child.href)) : isActive(link.href);
  const cartCount = useCart((s) =>
    s.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const openCart = useCart((s) => s.openCart);
  const { data: sessionData } = authClient.useSession();
  // Server HTML is always signed-out; match it until hydrated (no hydration error).
  const hydrated = useHydrated();
  const session = hydrated ? sessionData : null;

  // "Get Started" returns the customer to this page after sign-in / sign-up.
  // The query + hash are read at click time (reading them during render would
  // need useSearchParams, which opts every page out of static rendering).
  const signInLink = signInHref(pathname);
  function goToSignIn(event: React.MouseEvent<HTMLAnchorElement>) {
    const { search, hash } = window.location;
    if ((!search && !hash) || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    router.push(signInHref(pathname + search + hash));
  }
  const isSignedIn = !!session;
  const displayName = session?.user.name?.trim() || session?.user.email || "";
  const initials = initialsOf(session?.user.name, session?.user.email);
  const unreadCount = useUnreadCount();

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 shadow-sm backdrop-blur-sm supports-backdrop-filter:bg-background/70">
      <div
        aria-hidden
        className="h-0.75 w-full bg-linear-to-r from-primary via-primary to-accent"
      />
      <div className="mx-auto flex h-17 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="relative flex shrink-0 items-center transition-opacity hover:opacity-80">
          {CHRISTMAS && <SantaHat className="-top-[14px] -left-[4px] z-10 w-[26px] -rotate-[18deg]" />}
          <Image
            src="/ocunio-energy-logo.png"
            alt="Ocunio Energy"
            width={676}
            height={369}
            priority
            className="h-11 w-auto"
          />
        </Link>

        {/* Seven items incl. two dropdowns: from 1360px they fit on one line beside
            the logo and actions; narrower screens use the menu button. */}
        <nav className="hidden items-center gap-3 min-[1360px]:flex min-[1440px]:gap-4">
          {navLinks.map((link) => {
            const active = isLinkActive(link);
            if (link.children) {
              // Opens on hover or keyboard focus; the menu sits right under the label.
              return (
                <div key={link.href} className="group/menu relative">
                  <button
                    type="button"
                    aria-haspopup="true"
                    className={cn(
                      "group relative flex items-center gap-1 py-1 text-sm font-medium whitespace-nowrap transition-colors hover:text-foreground",
                      active ? "text-foreground" : "text-foreground/70"
                    )}
                  >
                    {link.label}
                    <ChevronDown className="size-3.5 transition-transform group-hover/menu:rotate-180 group-focus-within/menu:rotate-180" />
                    <span
                      className={cn(
                        "absolute inset-x-0 -bottom-0.5 h-0.5 origin-left rounded-full bg-linear-to-r from-primary to-accent transition-transform duration-200 ease-out group-hover:scale-x-100",
                        active ? "scale-x-100" : "scale-x-0"
                      )}
                    />
                  </button>
                  <div className="invisible absolute top-full left-1/2 z-50 -translate-x-1/2 pt-3 opacity-0 transition-opacity duration-150 group-focus-within/menu:visible group-focus-within/menu:opacity-100 group-hover/menu:visible group-hover/menu:opacity-100">
                    <div className="flex min-w-48 flex-col rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                      {link.children.map((child) => {
                        const childActive = isActive(child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            aria-current={childActive ? "page" : undefined}
                            className={cn(
                              "rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:bg-muted hover:text-foreground",
                              childActive ? "bg-secondary text-foreground" : "text-foreground/80"
                            )}
                          >
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative py-1 text-sm font-medium whitespace-nowrap transition-colors hover:text-foreground",
                  active ? "text-foreground" : "text-foreground/70"
                )}
              >
                {link.hot && <span aria-hidden className="deal-dot-pulse mr-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-accent align-middle" />}
                {link.label}
                <span
                  className={cn(
                    "absolute inset-x-0 -bottom-0.5 h-0.5 origin-left rounded-full bg-linear-to-r from-primary to-accent transition-transform duration-200 ease-out group-hover:scale-x-100",
                    active ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <SiteSearch />

          <Button
            variant="outline"
            size="icon"
            className="relative"
            aria-label="Open cart"
            onClick={openCart}
          >
            <ShoppingCart className="size-4.5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-accent text-[0.65rem] font-semibold text-accent-foreground">
                {cartCount}
              </span>
            )}
          </Button>

          {isSignedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="secondary"
                    size="icon"
                    className="hidden rounded-full sm:inline-flex"
                    aria-label="My account"
                  />
                }
              >
                <span className="text-xs font-semibold">{initials}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Signed in as {displayName}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {accountLinks.map((link) => (
                    <DropdownMenuItem key={link.href} render={<Link href={link.href} />}>
                      <link.icon />
                      {link.label}
                      {link.href === "/account/inbox" && unreadCount > 0 && (
                        <span className="ml-auto flex size-4.5 shrink-0 items-center justify-center rounded-full bg-accent text-[0.65rem] font-semibold text-accent-foreground">
                          {unreadCount}
                        </span>
                      )}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                    <LogOut />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="cta"
              className="hidden gap-1.5 sm:inline-flex"
              size="lg"
              nativeButton={false}
              render={<Link href={signInLink} onClick={goToSignIn} />}
            >
              Get Started
              <ArrowRight className="size-4" />
            </Button>
          )}

          <Sheet>
            <SheetTrigger
              render={
                <Button variant="outline" size="icon" className="min-[1360px]:hidden" />
              }
            >
              <Menu className="size-5" />
              <span className="sr-only">Open menu</span>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 overflow-y-auto overscroll-contain">
              <SheetHeader>
                <SheetTitle>Ocunio Energy</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {navLinks.map((link) => {
                  const active = isActive(link.href);
                  if (link.children) {
                    return (
                      <div key={link.href} className="flex flex-col gap-1">
                        <p className="px-2 pt-2.5 pb-1 text-sm font-medium text-foreground">{link.label}</p>
                        {link.children.map((child) => {
                          const childActive = isActive(child.href);
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              aria-current={childActive ? "page" : undefined}
                              className={cn(
                                "ml-3 rounded-md border-l border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
                                childActive ? "bg-secondary text-foreground" : "text-foreground/70"
                              )}
                            >
                              {child.label}
                            </Link>
                          );
                        })}
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "rounded-md px-2 py-2.5 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
                        active
                          ? "bg-secondary text-foreground"
                          : "text-foreground/80"
                      )}
                    >
                      {link.hot && <span aria-hidden className="deal-dot-pulse mr-2 inline-block size-1.5 -translate-y-px rounded-full bg-accent align-middle" />}
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-auto flex flex-col gap-1 border-t border-border p-4">
                {isSignedIn ? (
                  <>
                    <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                      Signed in as {displayName}
                    </p>
                    {accountLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="flex items-center gap-2.5 rounded-md px-2 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <link.icon className="size-4" />
                        {link.label}
                        {link.href === "/account/inbox" && unreadCount > 0 && (
                          <span className="ml-auto flex size-4.5 shrink-0 items-center justify-center rounded-full bg-accent text-[0.65rem] font-semibold text-accent-foreground">
                            {unreadCount}
                          </span>
                        )}
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex items-center gap-2.5 rounded-md px-2 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <LogOut className="size-4" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <Button
                    variant="cta"
                    nativeButton={false}
                    render={<Link href={signInLink} onClick={goToSignIn} />}
                  >
                    Get Started
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      {CHRISTMAS && <StringLights className="absolute inset-x-0 top-full -mt-px" />}
    </header>
  );
}
