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

1. Conectá el dominio definitivo a Vercel, verificá HTTPS y redirigí los dominios alternativos al principal.
2. En las variables de **Production** configurá `SITE_URL` con el origen completo (por ejemplo, `https://www.ejemplo.com`), sin rutas ni parámetros. Volvé a desplegar. Dejá la variable sin definir mientras dure la demo. Las vistas previas de Vercel y las configuraciones con un dominio vercel.app quedan fuera de la indexación.
3. Comprobá que `/robots.txt` permita el acceso y anuncie `/sitemap.xml`. Revisá que el mapa incluya los servicios, el catálogo y una URL por modelo, y que los talles compartan la misma URL canónica. El panel y el pedido deben conservar `noindex`.
4. Verificá la propiedad en Google Search Console y enviá `/sitemap.xml`.

## EXEMAC IA

El asistente se abre desde **Consultar a EXEMAC IA** en la portada, el botón flotante o el enlace `/#exemac-ia`. Se oculta en administración y en Mi pedido. Consulta el estado del servicio al abrir el diálogo. Sin clave, ofrece la búsqueda del catálogo sin enviar mensajes a Google.

### Configuración

1. Generá una clave en [Google AI Studio](https://aistudio.google.com/apikey). Revisá las cuotas y la facturación del proyecto.
2. En desarrollo, guardá la clave en `GEMINI_API_KEY` dentro de `.env.local` y reiniciá el servidor. Abrí [EXEMAC IA en local](http://127.0.0.1:3000/#exemac-ia).
3. En el proyecto de Vercel, en **Settings → Environment Variables**, guardá `GEMINI_API_KEY` como **Secret** para **Production**. Preferí una clave exclusiva para producción. No subas el archivo local ni uses el prefijo `NEXT_PUBLIC_`. Creá un despliegue de producción después de cualquier cambio de la variable.
4. Comprobá que `GET /api/exemac-ia` devuelva `{"configured":true}`. Eso solo confirma la presencia de la clave. Probá «Busco botines en talle 42» y verificá el campo `mode` de la respuesta. El valor `gemini` en esta consulta indica que se obtuvo un plan del proveedor. Para desactivar Gemini, quitá la variable y volvé a desplegar.

El servidor consulta productos activos con SELECT sin campos de precios. En modo Gemini envía la pregunta, hasta cuatro intercambios previos, referencias de las fichas consultadas y un índice de marcas, rubros y palabras del catálogo. Gemini interpreta la tarea y devuelve filtros. La aplicación construye las respuestas y las tarjetas a partir de los resultados verificados. Las consultas de importes se derivan a cotización por WhatsApp sin publicar valores. Los talles publicados no confirman stock. La evaluación del riesgo y la validación de protección y certificaciones corresponden al equipo técnico.

Omití datos personales o confidenciales. Google puede usar las entradas y respuestas de la [cuota gratuita](https://ai.google.dev/gemini-api/terms#unpaid-services) para mejorar sus productos. Si Gemini falla o agota su cuota, EXEMAC IA busca directamente en el catálogo. El desplegable de privacidad explica qué procesa el proveedor. Al elegir talle y cantidad, el navegador agrega la variante a Mi pedido sin pasar los datos del pedido a Gemini.

El endpoint exige JSON del mismo origen por HTTPS (también HTTP en loopback), hasta 24 000 bytes y mensajes de hasta 500 caracteres. Cada instancia acepta hasta 60 solicitudes por minuto y 10 llamadas a Gemini. En Vercel hay además límites por IP de 12 solicitudes y 6 llamadas a Gemini por minuto. Fuera de Vercel se comparte el límite por IP. Los contadores se reinician al reciclar la instancia y son independientes del [cupo de Google](https://ai.google.dev/gemini-api/docs/rate-limits). No constituyen un tope global de gasto.

Pruebas sin clave ni conexión a la base con `node --experimental-default-type=module --test tests/catalog-advisor.test.mjs tests/assistant-http.test.mjs`.
