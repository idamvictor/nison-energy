/**
 * Shown under the order confirmation when the order includes installation:
 * the virtual survey is the customer's next step — the team sends the link.
 */
export function SurveyNextStep() {
  return (
    <section className="mx-auto mt-8 w-full max-w-3xl rounded-2xl border-2 border-primary bg-card p-5 shadow-md sm:p-6">
      <p className="text-xs font-semibold tracking-[0.16em] text-accent uppercase">Next step</p>
      <h2 className="mt-1.5 font-heading text-xl font-semibold text-foreground">Complete your virtual survey</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        We&apos;ll send you a virtual survey link — a few photos and questions about where your charger is going.
        Our team reviews it before booking your installation.
      </p>
    </section>
  );
}
