import Script from "next/script";

/**
 * Google reviews, via the Elfsight widget (content and styling are managed in
 * the Elfsight dashboard — no redeploy needed to change them). Sits under the
 * installation gallery, on the widget's own grey so it blends in.
 */
export function GoogleReviews() {
  return (
    // #F5F5F7 = the widget's header / review-card colour (set in Elfsight).
    // id="reviews": the trust strip's "5.0 on Google" links here (/#reviews).
    <section id="reviews" className="scroll-mt-24 bg-[#F5F5F7]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="elfsight-app-b3b3cef8-f982-4377-87ec-c239733bf938" data-elfsight-app-lazy />
      </div>
      <Script src="https://elfsightcdn.com/platform.js" strategy="lazyOnload" />
    </section>
  );
}
