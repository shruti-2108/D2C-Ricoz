"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { perServingPaise, rupees, savingsVsBaseline } from "@ricoz/shared";
import type { Art, Variant } from "@/lib/catalog";
import { useCart } from "@/lib/cart";

export default function PackSelector({ variants: vs, productTitle, slug, art }: { variants: Variant[]; productTitle: string; slug?: string; art?: Art }) {
  const [sel, setSel] = useState(vs[vs.length - 1]?.id ?? "");
  const { add } = useCart();
  const v = vs.find((x) => x.id === sel);
  if (!v) return <p className="text-sm text-ink/60">No packs are available right now.</p>;
  const sachetPacks = vs.filter((x) => x.sachets > 1), base = sachetPacks[0];
  const save = v.sachets > 1 && base ? savingsVsBaseline(v.pricePaise, v.sachets, base.pricePaise, base.sachets) : { paise: 0, percent: 0 };
  return (
    <div>
      {vs.length > 1 && (
        <div role="radiogroup" aria-label="Pack size" className="grid gap-3 sm:grid-cols-3">
          {vs.map((x) => (
            <button key={x.id} role="radio" aria-checked={x.id === sel} onClick={() => setSel(x.id)}
              className={`card p-4 text-left transition ${x.id === sel ? "border-forest ring-1 ring-forest" : "hover:border-sage"}`}>
              <span className="flex items-center justify-between text-sm font-medium">{x.title}{x.id === sel && <Check size={16} className="text-forest" />}</span>
              <span className="mt-2 block text-xl">{rupees(x.pricePaise)}</span>
              {x.sachets > 1 && <span className="text-xs text-ink/60">{rupees(perServingPaise(x.pricePaise, x.sachets))} per day</span>}
            </button>
          ))}
        </div>
      )}
      {vs.length === 1 && <p className="text-2xl">{rupees(v.pricePaise)} <span className="text-sm text-ink/60">· {v.title}</span></p>}
      {save.percent > 0 && <p className="mt-4 text-sm text-ink/70" aria-live="polite">{`Save ${rupees(save.paise)} (${save.percent}%) versus buying ${base.sachets}-sachet boxes.`}</p>}
      <div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-primary" onClick={() => add(v, 1, { title: productTitle, slug, art })}>Add to cart · {rupees(v.pricePaise)}</button></div>
      <p className="mt-3 text-xs text-ink/50">Final totals and stock are verified by our server at checkout.</p>
    </div>
  );
}
