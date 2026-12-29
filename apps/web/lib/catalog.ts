export interface Variant { id: string; sachets: number; title: string; pricePaise: number }
export interface Art { type: string; color: string }
export interface CatalogProduct { id?: string; slug: string; title: string; description?: string; art?: Art; category?: { name: string; slug: string }; variants: Variant[] }

// Used ONLY when the API is unreachable, and the UI says so. Blueprint [Proposed] prices, not approved pricing.
export const PLACEHOLDER: CatalogProduct = {
  slug: "ricoz-box", title: "RICOZ Unflavoured Daily Nutrition Sachet", art: { type: "sachets", color: "#234C3A" },
  variants: [
    { id: "dev-30", sachets: 30, title: "30 sachets", pricePaise: 59900 },
    { id: "dev-60", sachets: 60, title: "60 sachets", pricePaise: 99900 },
    { id: "dev-90", sachets: 90, title: "90 sachets", pricePaise: 134900 },
  ],
};
export const FAQ = [
  { q: "How do I use RICOZ?", a: "Stir one sachet into food after it has been cooked and taken off the heat. Final temperature guidance will be published once lab retention data is available." },
  { q: "Is the nutrient breakdown final?", a: "Not yet. Formulation details are pending approval and will appear here with %RDA values once confirmed." },
  { q: "Can I check my batch?", a: "Yes. Enter the batch number from your box in the Parent Trust Centre to see the lab report for that batch, when published." },
];
