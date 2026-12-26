import "./globals.css";
import { CartProvider } from "@/context/CartContext";

export const metadata = {
  title: "EXEMAC | Seguridad industrial y pedidos",
  description: "Conocé EXEMAC, explorá el catálogo de seguridad industrial y armá tu pedido de cotización por WhatsApp.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body>
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
