# Notas de licencias

Revisado el 2026-11-30. No es asesoría legal.

## Por qué no usamos Skeleton

El README del tema Skeleton de Shopify dice "MIT", pero su archivo `LICENSE.md` añade una condición: los derechos solo pueden ejercerse para desarrollar temas que se integren con Shopify y, "si aplica", distribuirlos o venderlos mediante el Shopify Theme Store; "todos los demás usos están estrictamente prohibidos".

Vamos a vender este tema fuera del Theme Store (Etsy), así que no copiamos archivos de Skeleton. El tema de esta carpeta está escrito desde cero usando solo la API pública de Liquid y la estructura de archivos que Shopify documenta (layout, sections, templates, config, locales).

Si algún día quieres partir de Skeleton o de Dawn, pregunta primero por escrito a Shopify (soporte de Partners).

## Dependencias de JavaScript

| Paquete | Licencia | Nota |
|---|---|---|
| three | MIT | Se incluye empaquetado en el tema |
| lenis | MIT | Se incluye empaquetado en el tema |
| gsap | "Standard no charge license" de GSAP | Uso comercial gratis con su licencia estándar. Confirmar por escrito con GreenSock si el comerciante final puede configurar efectos de animación desde el editor del tema Shopify (campos de ajustes de tema). |
| Bricolage Grotesque, DM Sans (autoalojadas en `theme/assets/font-*.woff2`) | SIL OFL 1.1 | Textos de licencia en `docs/LICENSE-*.txt`; incluirlos en el ZIP de venta |
| esbuild, liquidjs, @shopify/cli | MIT | Solo herramientas de desarrollo, no se distribuyen |

### Detalle de Licencia GSAP (GreenSock)

GSAP y su plugin ScrollTrigger están integrados bajo la Licencia Estándar de GSAP ("Standard 'No Charge' License").
- **Uso comercial estándar**: Gratuito en sitios web comerciales, tiendas de comercio electrónico y temas de Shopify estándar, siempre que no se cobre una tarifa de suscripción periódica a múltiples usuarios finales específicamente por acceder al software animado.
- **Configuración desde el Editor de Shopify**: Dado que el tema permite al comerciante seleccionar opciones de movimiento (`motion_level`) y efectos de profundidad (`depth_effects`) mediante controles nativos del editor de temas de Shopify, se recomienda obtener confirmación por escrito de GreenSock (licensing@greensock.com) antes de distribuir comercialmente a terceros, verificando que la exposición de dichos ajustes no se clasifique como herramienta de creación visual sujeta a la licencia comercial "Business Green".

## Activos

Cada foto, textura o modelo 3D que entre al tema debe ser propio, CC0 o tener términos comerciales claros.

| Archivo | Generador | Términos comerciales | Notas |
|---|---|---|---|
| `theme/assets/bean-spin-000.webp … bean-spin-071.webp` (72 cuadros) | IA (Google Gemini/Veo), a confirmar | Pendiente | Grano girando del hero. Es un activo de demo: el comprador debe suministrar su propia secuencia |
| `theme/assets/bean-cut.webp` | IA (Google Gemini), a confirmar | Pendiente | Grano partido (corte) del hero |
| `theme/assets/font-display.woff2`, `font-body.woff2` | Bricolage Grotesque y DM Sans (@fontsource) | SIL OFL 1.1: uso comercial y redistribución permitidos | Ver `docs/LICENSE-*.txt` |

El tema ya no incluye otras imágenes dentro de `theme/assets`. El resto de fotos del tema salen de lo que el comerciante suba en el editor (`image_picker`), y sin foto se dibujan marcadores CSS/SVG neutros.

### Referencias de términos de uso por herramienta (actualizar si cambian)

| Herramienta | Uso comercial | URL TOS (revisar en el momento de generar) |
|---|---|---|
| Google Whisk | Permitido; sin garantías de exclusividad de estilo | https://labs.google/tos |
| Google Flow | Permitido; sin garantías de exclusividad de estilo | https://labs.google/tos |
| Nano Banana (Imagen 3 / ImageFX) | Permitido; sin garantías de exclusividad de estilo | https://aitestkitchen.withgoogle.com/tools/image-fx/faq |

Pendiente: confirmar por escrito los términos de Gemini/Veo para redistribución dentro de una plantilla (ver `docs/HANDOFF.md`, sección 5).

## Código propio del grano 3D

El grano 3D del simulador (`src/bean.js`, `src/stage.js`, `src/scenes/simulator-scene.js`) es código propio, escrito desde cero sobre Three.js (MIT). Su carga es diferida: solo se descarga en modo de movimiento completo.

## Material de desarrollo que NO va en el ZIP de venta

- `design-reference/` (capturas y el prototipo `bean-lab`, solo de apoyo; ningún archivo de terceros debe quedar aquí).
- `preview-images/` (fotos de demo generadas con Google Gemini el 2026-11-16 a partir de los prompts de PROMPTS_imagenes_M2.md; `hero-cutout.png` es un recorte propio). Solo las usa `npm run preview`.
- PENDIENTE antes de vender: confirmar por escrito que los términos de Gemini permiten uso comercial y redistribución dentro de una plantilla. Mientras tanto el comprador sube las suyas.
- `scripts/`, `src/`, `node_modules/` y `docs/HANDOFF.md`: herramientas internas.
