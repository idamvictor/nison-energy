import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";

import { ProductCard } from "@/components/shared/product-card";
import { Reveal } from "@/components/shared/reveal";
import { SectionKicker } from "@/components/shared/section-kicker";
import { Button } from "@/components/ui/button";
import { getResidentialCatalog, getFeatured, dbToResidential } from "@/lib/catalog/queries";

export async function ProductGrid({
  featured = false,
  viewAllHref,
  title = "Residential Charging Units",
  subtitle = "Every charger is professionally installed and backed by our certified engineer network.",
}: {
  /** Homepage: only products marked "Featured on home page" (all of them). */
  featured?: boolean;
  viewAllHref?: string;
  title?: string;
  subtitle?: string;
}) {
  const products = featured
    ? (await getFeatured("Residential")).map(dbToResidential)
    : await getResidentialCatalog();

  return (
    <section id="chargers" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <SectionKicker center />
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
              {title}
            </h2>
            <p className="mt-3 text-muted-foreground">{subtitle}</p>
          </div>
        </Reveal>

        <div className="mt-8 flex flex-wrap justify-center gap-7">
          {products.map((product, index) => (
            <Reveal key={product.id} delay={(index % 3) * 75} className="w-full sm:w-[calc((100%-1.75rem)/2)] lg:w-[calc((100%-3.5rem)/3)]">
              <ProductCard variants={[product]} quickAdd ozevCta />
            </Reveal>
          ))}
        </div>

        {viewAllHref ? (
          <Reveal>
            <div className="mt-8 flex justify-center">
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                className="gap-2"
                render={<Link href={viewAllHref} />}
              >
                View all residential chargers
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </Reveal>
        ) : (
          <Reveal>
            <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-primary/15 bg-secondary px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <p className="font-heading text-lg font-semibold text-foreground">
                  Can&apos;t find what you&apos;re looking for?
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Our team can access a broader range including Andersen,
                  Tesla, Podpoint, Wallbox and more.
                </p>
              </div>
              <Button
                className="shrink-0 gap-2"
                nativeButton={false}
                render={<Link href="/contact-us" />}
              >
                <MessageCircle className="size-4" />
                Contact us
              </Button>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
