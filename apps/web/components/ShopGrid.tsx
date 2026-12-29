"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { rupees } from "@ricoz/shared";
import type { CatalogProduct } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import ProductArt from "./ProductArt";

export default function ShopGrid({ products }: { products: CatalogProduct[] }) {
  const cats = Array.from(new Map(products.filter((p) => p.category).map((p) => [p.category!.slug, p.category!.name])).entries());
  const [cat, setCat] = useState("all"), [sort, setSort] = useState("featured"), { add } = useCart();
  const low = (p: CatalogProduct) => Math.min(...p.variants.map((v) => v.pricePaise));
  const list = products.filter((p) => cat === "all" || p.category?.slug === cat).sort((a, b) => (sort === "low" ? low(a) - low(b) : sort === "high" ? low(b) - low(a) : 0));
  return (<>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2">{[["all", "All"], ...cats].map(([s, n]) => <button key={s} aria-pressed={cat === s} onClick={() => setCat(s)} className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${cat === s ? "border-forest bg-forest text-paper" : "border-sand hover:bg-cream"}`}>{n}</button>)}</div>
      <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="input !w-auto !py-2 text-xs"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div>
    <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => { const one = p.variants.length === 1 ? p.variants[0] : null; return (
      <article key={p.slug} className="group">
        <Link href={`/product/${p.slug}`} className="relative block overflow-hidden rounded-3xl bg-cream"><div className="grid aspect-[4/5] place-items-center"><ProductArt art={p.art} name={p.title} className="w-3/4 transition duration-500 group-hover:-translate-y-2 group-hover:scale-105" /></div>
          {p.category && <span className="absolute left-4 top-4 rounded-full bg-milk/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider">{p.category.name}</span>}</Link>
        <div className="mt-4 flex items-start justify-between gap-3"><div><h2 className="text-xl leading-tight">{p.title}</h2><p className="mt-1 text-sm text-ink/65">{p.variants.length > 1 ? `From ${rupees(low(p))}` : `${rupees(low(p))} · ${p.variants[0].title}`}</p></div>
          {one ? <button aria-label={`Add ${p.title} to cart`} onClick={() => add(one, 1, { title: p.title, slug: p.slug, art: p.art })} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-paper transition hover:scale-110"><Plus size={18} /></button>
            : <Link href={`/product/${p.slug}`} className="btn btn-ghost !px-4 !py-2 text-xs">Choose</Link>}</div></article>); })}</div>
    {list.length === 0 && <p className="mt-10 text-ink/60">No products in this category yet.</p>}</>);
}
