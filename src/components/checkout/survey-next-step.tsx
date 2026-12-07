import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Shown under the order confirmation when the order includes installation:
 * the virtual survey (/virtual-survey) is the customer's next step.
 */
export function SurveyNextStep({ reference }: { reference?: string }) {
  return (
    <section className="mx-auto mt-8 w-full max-w-3xl rounded-2xl border-2 border-primary bg-card p-5 shadow-md sm:p-6">
      <p className="text-xs font-semibold tracking-[0.16em] text-accent uppercase">Next step</p>
      <h2 className="mt-1.5 font-heading text-xl font-semibold text-foreground">Complete your virtual survey</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        About 10 minutes: a few photos and questions about where your charger is going. Our team reviews it before
        booking your installation.
      </p>
      <Button
        className="mt-4"
        nativeButton={false}
        render={<Link href={reference ? `/virtual-survey?ref=${encodeURIComponent(reference)}` : "/virtual-survey"} />}
      >
        Start your survey <ArrowRight />
      </Button>
    </section>
  );
}
