# Notas de licencias

Revisado el 2026-12-03. No es asesoría legal.

## Por qué no usamos Skeleton

El README del tema Skeleton de Shopify dice "MIT", pero su archivo `LICENSE.md` añade una condición: los derechos solo pueden ejercerse para desarrollar temas que se integren con Shopify y, "si aplica", distribuirlos o venderlos mediante el Shopify Theme Store; "todos los demás usos están estrictamente prohibidos".

Vamos a vender este tema fuera del Theme Store (Etsy), así que no copiamos archivos de Skeleton. El tema de esta carpeta está escrito desde cero usando solo la API pública de Liquid y la estructura de archivos que Shopify documenta (layout, sections, templates, config, locales).

Si algún día quieres partir de Skeleton o de Dawn, pregunta primero por escrito a Shopify (soporte de Partners).

## Dependencias de JavaScript

| Paquete | Licencia | Nota |
|---|---|---|
| three | MIT | Se incluye empaquetado en el tema |
| lenis | MIT | Se incluye empaquetado en el tema |
| gsap (y ScrollTrigger) | "Standard 'No Charge' GSAP License" (Webflow), vigente desde 2025-04-30 | Gratis, incluido el uso comercial. No cubre explícitamente empaquetarlo en un tema vendido a terceros: ver detalle abajo. |
| Bricolage Grotesque, DM Sans (autoalojadas en `theme/assets/font-*.woff2`) | SIL OFL 1.1 | Textos de licencia en `docs/LICENSE-*.txt`; incluirlos en el ZIP de venta |
| esbuild, liquidjs, @shopify/cli | MIT | Solo herramientas de desarrollo, no se distribuyen |

### Detalle de Licencia GSAP (Webflow)

Fuente: https://gsap.com/community/standard-license/ (vigente desde 2025-04-30, última modificación 2025-05-30). Webflow compró GreenSock y hizo gratis GSAP y todos sus plugins, incluido el uso comercial.

- **Ya no aplican** la licencia "Business Green" ni la condición de cobrar suscripciones que decía la versión anterior de esta nota. No aparecen en la licencia vigente.
- **Prohibido** (requiere consentimiento escrito): usar GSAP en herramientas que dejen a los usuarios crear animaciones visuales sin código y compitan con Webflow; hacer ingeniería inversa para crear productos competidores; quitar o alterar avisos de propiedad o marca de GSAP.
- **No dice nada** sobre empaquetar GSAP dentro de un producto que se vende a terceros (nuestro caso: un tema de Shopify en Etsy). Su propia FAQ pide escribir a GSAP si hay duda sobre si un producto es un uso prohibido.
- **Nuestro caso**: `motion_level` y `depth_effects` en el editor del tema solo eligen la intensidad (completo, reducido, apagado). No permiten crear ni editar animaciones, así que no parece un "constructor visual de animaciones". Es una lectura nuestra, no una confirmación: antes de vender, escribir a GSAP describiendo el caso y guardar la respuesta por escrito.
- **Avisos**: el build debe conservar los comentarios de licencia de GSAP, three y lenis (`legalComments: 'eof'` en `scripts/build.mjs`). MIT exige conservar el aviso de copyright en las copias.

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
