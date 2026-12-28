import { canonical } from '@/lib/site-url';

export const metadata = {
  title: 'Catálogo de equipos de protección personal y ropa de trabajo',
  description: 'Encontrá elementos de protección personal, guantes, calzado de seguridad, ropa de trabajo y protección respiratoria. Consultá por marca o categoría.',
  ...canonical('/productos'),
};

export default function CatalogLayout({ children }) {
  return children;
}
