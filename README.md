This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Acceso al panel de administración

Configurá estas variables en `.env.local` para desarrollo y en el entorno del despliegue para producción.

- `JWT_SECRET` firma las sesiones del panel. Usá un secreto aleatorio de al menos 32 bytes distinto por entorno.
- `ADMIN_ROLE` debe coincidir con el valor de `Usuarios.Calificacion` que el responsable del sistema externo confirma como administrador. Se ignoran espacios al principio y al final. Sin un rol configurado, el panel rechaza el acceso.

El login solo consulta la tabla `Usuarios`. Los permisos de las rutas de imágenes se comprueban en Genesis Catalog y el cierre de sesión vence la cookie desde el servidor.

## Indexación del sitio

Configurá SITE_URL con el origen HTTPS real antes del build de producción. Con ese valor, /sitemap.xml lista el catálogo, los servicios y una ficha por modelo, y /robots.txt anuncia el sitemap. La demo sin SITE_URL evita que buscadores indexen el entorno. Publicá el sitemap desde Google Search Console una vez disponible el sitio.
