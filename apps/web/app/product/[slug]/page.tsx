import { notFound } from "next/navigation";
import PackSelector from "@/components/PackSelector";
import PlaceholderNotice from "@/components/PlaceholderNotice";
import ProductArt from "@/components/ProductArt";
import { getProduct } from "@/lib/api";

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const { product, source } = await getProduct(params.slug);
  if (!product) notFound();
  return (
    <div className="section grid gap-12 md:grid-cols-2">
      <div className="grid aspect-square place-items-center rounded-xl2 bg-sand"><ProductArt art={product.art} name={product.title} className="w-3/5" /></div>
      <div>
        {source === "placeholder" && <PlaceholderNotice />}
        <h1 className="text-3xl md:text-4xl">{product.title}</h1>
        <p className="mt-3 text-ink/70">{product.description ?? "Unflavoured, designed to be stirred into food after cooking."}</p><p className="mt-1 text-xs text-ink/50">Demonstration product. Packaging shown is conceptual artwork.</p>
        <div className="mt-8"><PackSelector variants={product.variants} productTitle={product.title} slug={product.slug} art={product.art} /></div>
        <div className="card mt-8 p-5"><h2 className="text-lg">Nutrition information</h2>
          <p className="mt-2 text-sm text-ink/70">Pending formulation approval. %RDA values will be shown here once confirmed.</p></div>
        <div className="card mt-4 p-5"><h2 className="text-lg">Mixing guide</h2>
          <p className="mt-2 text-sm text-ink/70">Stir into food after cooking and removing it from the heat. Temperature limits will be added once lab data is available.</p></div>
      </div>
    </div>
  );
}
