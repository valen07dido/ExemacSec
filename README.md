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

## EXEMAC IA en desarrollo local

El piloto funciona en la portada, en el catálogo y en las fichas con el servidor de desarrollo en loopback. Queda desactivado en el build de producción. Usá el buscador local sin clave o activá Gemini 3.5 Flash-Lite para conversar.

1. Entrá a [Google AI Studio](https://aistudio.google.com/apikey) y elegí un proyecto gratuito sin facturación. Copiá su clave o generá una nueva. Google puede solicitar una verificación.
2. Agregá `GEMINI_API_KEY=valor_de_la_clave` en `.env.local` junto a `package.json`. Conservá las demás variables. Nunca uses el prefijo `NEXT_PUBLIC_` ni compartas el archivo o la clave.
3. Iniciá el sitio con `npm run dev -- --webpack --hostname 127.0.0.1 --port 3000`. Si ya estaba iniciado y no recarga las variables automáticamente, reinicialo. Abrí [EXEMAC IA](http://127.0.0.1:3000/#exemac-ia) o elegí **Consultar a EXEMAC IA** en la portada. El encabezado indica si está configurado Gemini o la búsqueda local.
4. Probá «Trabajo en la calle bajo la lluvia» o «Busco botines en talle 42» y después «¿Y en talle 41?». El botón de reinicio borra la conversación en pantalla. Para desconectar Gemini, quitá el valor de la clave y reiniciá.

El servidor consulta productos activos con SELECT sin campos de precios. En modo Gemini envía la pregunta, hasta cuatro intercambios previos, referencias de las fichas consultadas y un índice de marcas, rubros y palabras del catálogo. Gemini interpreta la tarea y devuelve filtros. La aplicación construye las respuestas y las tarjetas a partir de los resultados verificados. Las consultas de importes se derivan a cotización por WhatsApp sin publicar valores. Si Gemini no responde, devuelve filtros inválidos o agota su cuota, el chat avisa que usa la búsqueda local. Los talles publicados no confirman stock. La evaluación del riesgo y la validación de protección y certificaciones corresponden al equipo técnico.

Usá consultas de prueba sin datos personales o confidenciales. Google puede usar las entradas y respuestas de la [cuota gratuita](https://aistudio.google.com/docs/terms#unpaid-services) para mejorar sus productos. El límite local de diez llamadas por minuto es independiente del [cupo del proyecto](https://aistudio.google.com/rate-limit) y no controla la facturación de Google. Probá la lógica con `node --experimental-default-type=module --test tests/catalog-advisor.test.mjs` sin clave ni conexión a la base.
