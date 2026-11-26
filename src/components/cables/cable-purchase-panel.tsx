"use client";

import { useState } from "react";
import { Check, Heart } from "lucide-react";

import type { CableProduct } from "@/lib/catalog/types";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { useCart } from "@/lib/cart/store";
import { ExpressCheckoutBox } from "@/components/checkout/express-checkout-box";
import { useWishlist } from "@/lib/wishlist/store";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";
import { saleOf } from "@/lib/catalog/sale";
import { SaleBadge, WasPrice } from "@/components/shared/sale-price";
import { InstalmentsMessage } from "@/components/shared/instalments-message";
import { WhatsAppCta } from "@/components/shared/whatsapp-cta";
import { productMessage } from "@/lib/whatsapp";
import { CableVariantPicker } from "@/components/cables/cable-variant-picker";
import { MeterTailPicker } from "@/components/cables/meter-tail-picker";

/** Cables: trade product (ex VAT first); meter tails add the pack-size picker. */
export function CablePurchasePanel({
  product,
  siblings,
  tailOptions,
}: {
  product: CableProduct;
  siblings: CableProduct[];
  /** Install kit: longer meter tail packs that can be added on top of the included 1m tails. */
  tailOptions?: CableProduct[];
}) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [tail, setTail] = useState<CableProduct | null>(null);
  const addItem = useCart((s) => s.addItem);
  const { isWishlisted, toggle } = useWishlist();
  const wishlisted = isWishlisted(product.id);

  const total = Math.round((product.price + (tail?.price ?? 0)) * quantity * 100) / 100;
  const sale = saleOf(product.price, product.compareAtPrice);
  const saleOff = sale ? Math.round(sale.off * quantity * 100) / 100 : 0;
  const totalExVat = Math.round((total / 1.2) * 100) / 100;

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border p-5">
      <div>
        {/* Trade product: ex VAT first. */}
        <p className="text-3xl font-semibold text-foreground">
          {formatCurrency(totalExVat)}
          <span className="ml-1.5 text-sm font-normal text-muted-foreground">ex VAT</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {formatCurrency(total)} <span>inc VAT</span>
        </p>
        {sale && (
          <div className="mt-2 flex items-center gap-2">
            <WasPrice amount={Math.round(((total + saleOff) / 1.2) * 100) / 100} className="text-base" />
            <SaleBadge sale={sale} inline />
          </div>
        )}
      </div>

      {siblings.length > 1 && <CableVariantPicker product={product} siblings={siblings} />}

      {tailOptions && tailOptions.length > 0 && (
        <MeterTailPicker options={tailOptions} selected={tail} onChange={setTail} />
      )}

      <div>
        <p className="text-sm font-medium text-foreground">Quantity</p>
        <div className="mt-1.5">
          <QuantityStepper quantity={quantity} onChange={setQuantity} />
        </div>
      </div>

      <Button
        size="lg"
        variant="cta"
        className="h-12 w-full gap-1.5 text-base"
        onClick={() => {
          addItem(
            {
              id: product.id,
              category: "cables",
              name: product.name,
              brand: product.brand,
              image: product.image,
              price: product.price,
            },
            quantity,
          );
          if (tail) {
            addItem(
              {
                id: tail.id,
                category: "cables",
                name: tail.name,
                brand: tail.brand,
                image: tail.image,
                price: tail.price,
              },
              quantity,
            );
          }
          setAdded(true);
          window.setTimeout(() => setAdded(false), 2000);
        }}
      >
        {added ? (
          <>
            <Check className="size-4" />
            Added to cart
          </>
        ) : (
          "Add to Cart"
        )}
      </Button>

      <ExpressCheckoutBox
        eager
        label="Or buy now with"
        keepCart
        lines={[
          { productId: product.id, category: "cables", name: product.name, unitPrice: product.price, quantity },
          ...(tail
            ? [{ productId: tail.id, category: "cables" as const, name: tail.name, unitPrice: tail.price, quantity }]
            : []),
        ]}
      />
      <InstalmentsMessage amount={total} className="mt-1" />
      <WhatsAppCta message={productMessage(product.name)} label="Questions about this? Ask us on WhatsApp" className="mt-1" />

      <button
        type="button"
        onClick={() => toggle(product.id, "cables")}
        className="flex items-center justify-center gap-1.5 text-sm font-medium text-foreground/70 transition-colors hover:text-foreground"
      >
        <Heart className={cn("size-4", wishlisted ? "fill-accent text-accent" : "fill-none")} />
        {wishlisted ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    </div>
  );
}
