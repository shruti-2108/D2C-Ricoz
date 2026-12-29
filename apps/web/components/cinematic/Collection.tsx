"use client";
// Scene 4 (shop by category) + Scene 5 (product spotlight). Data comes from the API; clicking a tile filters the showcase.
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { rupees } from "@ricoz/shared";
import type { CatalogProduct } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import ProductArt from "@/components/ProductArt";

const CATS = [
  { slug: "drinks", name: "Nutrition Drinks", c: "#E8D89C", c2: "#DCC97C" }, { slug: "mixins", name: "Unflavoured Mix-ins", c: "#C9D6BF", c2: "#B3C5A6" },
  { slug: "gut", name: "Gut Health", c: "#DCE5D3", c2: "#C6D5BA" }, { slug: "breakfast", name: "Breakfast Mixes", c: "#E7D3B0", c2: "#D9BC8B" },
  { slug: "snacks", name: "Snacks", c: "#E3CDBF", c2: "#D4B5A2" }, { slug: "bundles", name: "Bundles", c: "#B9CCBE", c2: "#9FB8A6" },
];
export default function Collection({ products }: { products: CatalogProduct[] }) {
  const [cat, setCat] = useState("all"), spot = useRef<HTMLDivElement>(null), { add } = useCart();
  const shown = products.filter((p) => cat === "all" || p.category?.slug === cat);
  const pick = (slug: string) => { setCat(slug); spot.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <>
      <section className="section pt-0"><p className="text-xs font-semibold uppercase tracking-[.18em] text-ink/60">Shop by category</p><h2 className="mt-3 text-4xl md:text-6xl">Find your everyday.</h2>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-6">
          {CATS.map((c, i) => { const p = products.find((x) => x.category?.slug === c.slug);
            return (<button key={c.slug} onClick={() => pick(c.slug)} aria-label={`Shop ${c.name}`} style={{ background: c.c }} onMouseEnter={(e) => (e.currentTarget.style.background = c.c2)} onMouseLeave={(e) => (e.currentTarget.style.background = c.c)}
              className={`group relative min-h-[200px] text-[#252A25] overflow-hidden rounded-md p-5 text-left transition-colors duration-500 md:min-h-[260px] md:p-6 ${i === 0 || i === 3 ? "md:col-span-3" : "md:col-span-2"}`}>
              <h3 className="relative z-10 text-2xl transition-transform duration-500 group-hover:translate-x-1.5 md:text-3xl">{c.name}</h3>
              <ArrowRight className="absolute bottom-5 left-5 z-10 -translate-x-2 opacity-0 transition duration-500 group-hover:translate-x-0 group-hover:opacity-100" size={22} />
              {p && <ProductArt art={p.art} name={p.title} className="absolute -bottom-3 -right-1 w-[46%] transition duration-500 group-hover:-translate-y-2 group-hover:rotate-3" />}</button>); })}
        </div></section>
      <section id="collection" ref={spot} className="bg-cream"><div className="section">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-ink/60">Product spotlight</p><h2 className="mt-3 text-4xl md:text-6xl">The collection</h2>
        <p className="mt-2 text-xs text-ink/50">Demonstration products. Names, prices and packaging art are placeholders pending approval.</p>
        <div className="mt-6 flex flex-wrap gap-2">{[{ slug: "all", name: "All" }, ...CATS].map((c) => <button key={c.slug} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)} className={`rounded-full border px-4 py-2 text-xs font-semibold ${cat === c.slug ? "border-forest bg-forest text-paper" : "border-sand"}`}>{c.name}</button>)}</div>
        <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-6">
          {shown.length === 0 && <p className="text-ink/60">No products in this category yet.</p>}
          {shown.map((p) => { const v = [...p.variants].sort((a, b) => a.pricePaise - b.pricePaise)[0]; return (
            <article key={p.slug} className="w-[min(300px,78vw)] shrink-0 snap-start">
              <Link href={`/product/${p.slug}`} className="group block"><div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-md bg-[#EFEADC]"><ProductArt art={p.art} name={p.title} className="w-3/4 transition duration-500 group-hover:-translate-y-2 group-hover:scale-105" /></div></Link>
              <h3 className="mt-4 text-2xl">{p.title}</h3><p className="mt-1 text-sm text-ink/70">{p.description}</p>
              <p className="mt-2 flex justify-between text-sm"><span>{p.variants.length > 1 ? `${p.variants.length} pack sizes` : v?.title}</span><span><b>{v && rupees(v.pricePaise)}</b>{p.variants.length > 1 ? "+" : ""} <span className="text-xs text-ink/50">demo</span></span></p>
              <div className="mt-3 flex gap-2"><Link href={`/product/${p.slug}`} className="btn btn-ghost !px-4 !py-2.5 text-xs">View product</Link>
                {p.variants.length === 1 && v && <button className="btn btn-primary !px-4 !py-2.5 text-xs" onClick={() => add(v, 1, { title: p.title, slug: p.slug, art: p.art })}>Add</button>}</div></article>); })}
        </div></div></section>
    </>
  );
}
