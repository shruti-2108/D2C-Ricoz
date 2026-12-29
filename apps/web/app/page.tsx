import Link from "next/link";
import MilkHero from "@/components/cinematic/MilkHero";
import Collection from "@/components/cinematic/Collection";
import PackSelector from "@/components/PackSelector";
import PlaceholderNotice from "@/components/PlaceholderNotice";
import Reveal from "@/components/Reveal";
import { getProduct, getProducts } from "@/lib/api";
import { FAQ } from "@/lib/catalog";

export default async function Home() {
  const [{ product, source }, { products }] = await Promise.all([getProduct("ricoz-box"), getProducts()]);
  const TRUST = ["Ingredient information", "Nutrition information", "Quality documentation", "Batch information", "Storage guidance", "Product FAQs"];
  return (
    <div className="theme-dark bg-paper text-ink">
      <MilkHero />
      <section id="brand-reveal" className="section"><Reveal><p className="text-xs font-semibold uppercase tracking-[.18em] text-ink/60">The brand</p>
        <h2 className="mt-4 max-w-3xl text-5xl md:text-8xl">Nutrition, reimagined.</h2>
        <p className="ml-auto mt-8 max-w-md text-lg text-ink/70">RICOZ is a concept for calmer, clearer family nutrition: simple products, honest information and a lab report you can look up for every batch.</p></Reveal></section>

      <Collection products={products} />

      <section id="how" className="section"><Reveal><h2 className="text-4xl md:text-5xl">How it works</h2></Reveal>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">{["Open a sachet", "Stir into cooked food off the heat", "Serve as usual"].map((s, i) => (<li key={s} className="card p-6"><span className="font-serif text-3xl text-sage">0{i + 1}</span><p className="mt-3">{s}</p></li>))}</ol></section>

      <section className="bg-cream"><div className="section"><h2 className="text-4xl md:text-5xl">Choose your pack</h2>
        <div className="mt-8 max-w-2xl">{source === "placeholder" && <PlaceholderNotice />}<PackSelector variants={product?.variants ?? []} productTitle={product?.title ?? "RICOZ"} slug={product?.slug} art={product?.art} /></div></div></section>

      <section className="section"><Reveal><p className="text-xs font-semibold uppercase tracking-[.18em] text-ink/60">Parent Trust Centre</p><h2 className="mt-3 max-w-2xl text-4xl md:text-5xl">Everything a parent may want to check, in one place.</h2></Reveal>
        <div className="mt-8 grid border-t border-sand md:grid-cols-2">{TRUST.map((t) => <div key={t} className="flex items-center justify-between gap-3 border-b border-sand py-5 pr-6"><span>{t}</span><span className="rounded-full bg-butter px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#3a3520]">Pending verification</span></div>)}</div>
        <p className="mt-4 text-xs text-ink/50">Only verified information will be shown here. Items stay marked pending until documents are supplied.</p>
        <Link href="/quality" className="btn btn-primary mt-6">Verify a batch</Link></section>

      <section className="section pt-0"><h2 className="text-4xl md:text-5xl">Questions</h2>
        <div className="mt-6 divide-y divide-sand border-y border-sand">{FAQ.map((f) => (<details key={f.q} className="group py-4"><summary className="cursor-pointer list-none font-medium">{f.q}</summary><p className="mt-2 text-ink/70">{f.a}</p></details>))}</div></section>

      <section className="bg-forest text-center text-paper"><div className="section"><p className="font-serif text-[22vw] leading-[.9] md:text-[14rem]">RICOZ</p>
        <p className="mx-auto mt-6 max-w-lg text-xl text-paper/85">Make everyday nourishment a little more thoughtful.</p><Link href="/shop" className="btn mt-8 bg-paper text-forest hover:opacity-90">Explore All Products</Link></div></section>
    </div>
  );
}
