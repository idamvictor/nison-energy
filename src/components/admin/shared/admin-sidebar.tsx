"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Cable,
  FileText,
  Inbox,
  LayoutDashboard,
  Mail,
  Newspaper,
  ShoppingBag,
  Users,
  Zap,
  Sun,
  ShieldCheck,
  Plug,
  Palette,
  SignpostBig,
  PoundSterling,
  ClipboardCheck,
  MapPin,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { can, type Permission } from "@/lib/auth/permissions";
import type { AdminBadgeCounts } from "@/lib/admin/badge-types";
import { useBadgeCounts } from "@/components/admin/shared/use-badge-counts";
import { cn } from "@/lib/utils";

const overviewLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
];

const catalogLinks = [
  { href: "/admin/chargers", label: "Chargers", icon: Zap },
  { href: "/admin/accessories", label: "Accessories", icon: Cable },
  { href: "/admin/solar-panels", label: "Solar Panels", icon: Sun },
  { href: "/admin/circuit-protection", label: "Circuit Protection", icon: ShieldCheck },
  { href: "/admin/cables", label: "Cables", icon: Plug },
  { href: "/admin/covers", label: "Covers", icon: Palette },
  { href: "/admin/mounts-and-posts", label: "Mounts & Posts", icon: SignpostBig },
  { href: "/admin/prices", label: "Price list", icon: PoundSterling, permission: "prices.manage" },
  { href: "/admin/installation-pricing", label: "Installation pricing", icon: MapPin, permission: "products.pricing" },
] as { href: string; label: string; icon: typeof Zap; permission?: Permission }[];

function navItemClass(active: boolean) {
  return cn(
    "border-l-2",
    active ? "border-primary" : "border-transparent"
  );
}

export function AdminSidebar({
  initialCounts,
  role,
}: {
  /** Unseen counts from the server; kept live by useBadgeCounts. */
  initialCounts: AdminBadgeCounts;
  /** The signed-in team member's role — hides sections they can't use. */
  role: string;
}) {
  const pathname = usePathname();
  const counts = useBadgeCounts(initialCounts);
  const newLeadCount = counts.leads;
  const pendingOrderCount = counts.orders;
  const pendingQuoteCount = counts.quotes;
  const pendingPriceReviewCount = counts.priceReviews;
  const submittedSurveyCount = counts.surveys;
  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    // Per-product edit pages still live under their original category
    // routes — treat those as part of the unified "Chargers" section too.
    if (href === "/admin/chargers") {
      return (
        pathname.startsWith("/admin/chargers") ||
        pathname.startsWith("/admin/residential") ||
        pathname.startsWith("/admin/commercial")
      );
    }
    return pathname.startsWith(href);
  };

  return (
    <Sidebar collapsible="offcanvas" className="border-sidebar-border">
      <SidebarHeader>
        <Link
          href="/admin"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 transition-opacity hover:opacity-80"
        >
          <Image
            src="/ocunio-energy-logo.png"
            alt="Ocunio Energy"
            width={676}
            height={369}
            className="h-6 w-auto"
          />
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-primary uppercase">
            Admin
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {overviewLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <SidebarMenuItem key={link.href}>
                    <SidebarMenuButton
                      isActive={active}
                      className={navItemClass(active)}
                      render={<Link href={link.href} />}
                    >
                      <link.icon />
                      <span>{link.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Catalog</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {catalogLinks
                .filter((link) => !link.permission || can(role, link.permission))
                .map((link) => {
                const active = isActive(link.href);
                return (
                  <SidebarMenuItem key={link.href}>
                    <SidebarMenuButton
                      isActive={active}
                      className={navItemClass(active)}
                      render={<Link href={link.href} />}
                    >
                      <link.icon />
                      <span>{link.label}</span>
                    </SidebarMenuButton>
                    {link.href === "/admin/prices" && pendingPriceReviewCount > 0 && (
                      <SidebarMenuBadge className="text-primary">{pendingPriceReviewCount}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isActive("/admin/blog")}
                  className={navItemClass(isActive("/admin/blog"))}
                  render={<Link href="/admin/blog" />}
                >
                  <Newspaper />
                  <span>Blog</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {can(role, "emails.view") && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={isActive("/admin/email-templates")}
                    className={navItemClass(isActive("/admin/email-templates"))}
                    render={<Link href="/admin/email-templates" />}
                  >
                    <Mail />
                    <span>Email templates</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Sales</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isActive("/admin/leads")}
                  className={navItemClass(isActive("/admin/leads"))}
                  render={<Link href="/admin/leads" />}
                >
                  <Inbox />
                  <span>Leads</span>
                </SidebarMenuButton>
                {newLeadCount > 0 && (
                  <SidebarMenuBadge className="text-primary">
                    {newLeadCount}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isActive("/admin/orders")}
                  className={navItemClass(isActive("/admin/orders"))}
                  render={<Link href="/admin/orders" />}
                >
                  <ShoppingBag />
                  <span>Orders</span>
                </SidebarMenuButton>
                {pendingOrderCount > 0 && (
                  <SidebarMenuBadge className="text-primary">
                    {pendingOrderCount}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isActive("/admin/quotes")}
                  className={navItemClass(isActive("/admin/quotes"))}
                  render={<Link href="/admin/quotes" />}
                >
                  <FileText />
                  <span>Quotes</span>
                </SidebarMenuButton>
                {pendingQuoteCount > 0 && (
                  <SidebarMenuBadge className="text-primary">
                    {pendingQuoteCount}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
              {can(role, "surveys.review") && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={isActive("/admin/surveys")}
                    className={navItemClass(isActive("/admin/surveys"))}
                    render={<Link href="/admin/surveys" />}
                  >
                    <ClipboardCheck />
                    <span>Surveys</span>
                  </SidebarMenuButton>
                  {submittedSurveyCount > 0 && (
                    <SidebarMenuBadge className="text-primary">{submittedSurveyCount}</SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>People</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isActive("/admin/users")}
                  className={navItemClass(isActive("/admin/users"))}
                  render={<Link href="/admin/users" />}
                >
                  <Users />
                  <span>Users</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/" target="_blank" />}>
              <ArrowUpRight />
              <span>View live site</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
