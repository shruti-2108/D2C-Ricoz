import PlaceholderNotice from "@/components/PlaceholderNotice";
import ShopGrid from "@/components/ShopGrid";
import { getProducts } from "@/lib/api";
export const metadata = { title: "Shop — RICOZ" };
export default async function Shop() {
  const { products, source } = await getProducts();
  return (<div><div className="band"><div className="mx-auto max-w-6xl px-5 py-12"><p className="eyebrow">The collection</p><h1 className="mt-2 text-4xl md:text-6xl">Everyday nourishment.</h1>
    <p className="mt-3 max-w-xl text-ink/65">Demonstration catalogue. Names, prices and packaging art are placeholders pending approval.</p></div></div>
    <div className="mx-auto max-w-6xl px-5 py-10">{source === "placeholder" && <PlaceholderNotice />}<ShopGrid products={products} /></div></div>);
}
