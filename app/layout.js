import "./globals.css";
import CatalogAssistant from "@/components/CatalogAssistant";
import { getSiteUrl } from "@/lib/site-url";
import { CartProvider } from "@/context/CartContext";

const origin = getSiteUrl();

export const metadata = {
  ...(origin ? { metadataBase: new URL(origin) } : {}),
  title: { default: "Exemac | Seguridad industrial y EPP en Santa Fe", template: "%s | Exemac" },
  description: "Elementos de protección personal, calzado y ropa de trabajo. Asesoramiento en planta en higiene y seguridad, incendios, altura y detección de gases.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body>
        <CartProvider>
          {children}
          {process.env.NODE_ENV === 'development' && <CatalogAssistant />}
        </CartProvider>
      </body>
    </html>
  );
}
