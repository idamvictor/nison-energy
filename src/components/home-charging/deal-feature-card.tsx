import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { dealPrice } from "@/lib/deals/current";

export type DealFeature = { title: string; tagline: string; image: string; imageAlt: string; from: number };

/** Deal of the Month as a card in the Residential Chargers featured row (links to /deals). */
export function DealFeatureCard({ deal }: { deal: DealFeature }) {
  return (
    <Card className="group relative h-full gap-0 overflow-hidden py-0 ring-2 ring-accent/60 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
      <Link href="/deals" className="absolute inset-0 z-[5]" aria-label={`Deal of the Month: ${deal.title}`}>
        <span className="sr-only">See the Deal of the Month</span>
      </Link>
      <CardHeader className="p-0">
        <div className="relative aspect-4/3 w-full bg-white">
          <Image
            src={deal.image}
            alt={deal.imageAlt}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-6 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            <Badge className="bg-accent text-accent-foreground">Deal of the Month</Badge>
            <Badge className="bg-ink text-white">Fully Installed</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2 pt-5">
        <CardTitle className="text-lg leading-snug">{deal.title}</CardTitle>
        <p className="text-sm text-muted-foreground">{deal.tagline}</p>
        <p className="mt-auto flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-foreground">{dealPrice(deal.from)}</span>
          <span className="text-xs text-muted-foreground">inc. VAT · fully installed</span>
        </p>
      </CardContent>
      <CardFooter className="relative z-10 flex-col items-stretch gap-3 border-t-0 bg-transparent p-5 pt-3">
        <span className="inline-flex h-10 w-full items-center justify-between rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors group-hover:bg-accent-strong">
          See the deal
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </CardFooter>
    </Card>
  );
}
