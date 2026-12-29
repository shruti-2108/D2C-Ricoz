import type { Metadata } from "next";
import { Manrope, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

const sans = Manrope({ subsets: ["latin"], variable: "--font-sans" });
const serif = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
export const metadata: Metadata = { title: "RICOZ — Clean-label daily nutrition", description: "Unflavoured nutrition sachets with batch-level lab transparency." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <AuthProvider><CartProvider>
          <div className="bg-forest py-2 text-center text-xs text-paper">Free shipping on orders above ₹799</div>
          <Header />
          <main>{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider></AuthProvider>
      </body>
    </html>
  );
}
