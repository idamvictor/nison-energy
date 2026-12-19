import { SiteHeader } from "@/components/shared/site-header";
// Previous Figma hero — kept for reference.
// import { HeroBanner } from "@/components/home/hero-banner";
import { HomeHero } from "@/components/home/home-hero";
import { DealOfMonthStrip } from "@/components/home/deal-of-month-strip";
import { CategoryCards } from "@/components/home/category-cards";
import { TrustedInstallers } from "@/components/home/trusted-installers";
import { ProductGrid } from "@/components/home/product-grid";
import { OctopusChargers } from "@/components/home/octopus-chargers";
import { BudgetChargers } from "@/components/home/budget-chargers";
import { InstallerPicks } from "@/components/home/installer-picks";
import { LatestBlog } from "@/components/home/latest-blog";
import { InstallationGallery } from "@/components/home/installation-gallery";
import { GoogleReviews } from "@/components/home/google-reviews";
import { AccreditationBadge } from "@/components/about/accreditation-badge";
import { FaqSection } from "@/components/home/faq-section";
import { HelpSection } from "@/components/shared/help-section";
import { SiteFooter } from "@/components/shared/site-footer";
import { Snowfall } from "@/components/christmas/snowfall";
import { CHRISTMAS } from "@/lib/christmas";
import { homeFaqCategories } from "@/lib/content/faqs";

const orderingDeliveryFaq = homeFaqCategories.filter(
  (category) => category.category === "Ordering & Delivery"
);

export const revalidate = 3600;

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {CHRISTMAS && <Snowfall />}
      <SiteHeader />
      <main className="flex-1">
        {/* Previous Figma hero — kept for reference. */}
        {/* <HeroBanner /> */}
        <HomeHero />
        <DealOfMonthStrip />
        <ProductGrid
          featured
          viewAllHref="/home-charging"
          title="Our Best-Selling Chargers"
          subtitle="A curated selection of our best-selling chargers."
        />
        <OctopusChargers />
        <BudgetChargers />
        <InstallerPicks />
        <InstallationGallery />
        <GoogleReviews />
        <CategoryCards />
        <TrustedInstallers />
        <LatestBlog limit={3} />
        <FaqSection
          categories={orderingDeliveryFaq}
          title="Ordering & Delivery"
          viewAllHref="/faq"
        />
        <HelpSection />
        <AccreditationBadge />
      </main>
      <SiteFooter />
    </div>
  );
}
