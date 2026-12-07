# Fotos demo (generadas con IA)

Estas fotos son para la tienda de demostración. **No van dentro del tema**: `theme/` no las usa ni las carga. En Shopify se suben a *Contenido > Archivos* y se eligen desde el editor de temas en cada selector de imagen.

El preview local (`npm run preview`) ya las usa en producto, colección, lista de colecciones, blog y carrito. El hero, el muro del catálogo y el resto de la home siguen con las fotos antiguas de `preview-images/`, que no se tocaron. Los cambios están en `scripts/_render.mjs` y `scripts/preview.mjs` (solo herramientas de desarrollo, no el tema).

## Dónde va cada foto

| Archivo | Tamaño | Selector del editor | Texto alternativo sugerido | Estado |
|---|---|---|---|---|
| `scenes/escena-por-defecto-bolsa-y-granos.jpg` | 1584×672 | Ajustes del tema > Scene > Default scene photo | (vacío, es decorativa) | Lista |
| `scenes/escena-tostadora.jpg` | 1408×768 | Override "Background photo" en Blog o Páginas | (vacío) | Lista |
| `scenes/escena-barista-espresso.jpg` | 1408×768 | Override "Background photo" en Contacto | (vacío) | Lista |
| `products/producto-a-frente.jpg` | 918×1142 | Producto, foto principal (se ve en tarjetas) | Bolsa de café negra mate, vista frontal | Lista, ver nota 3 |
| `products/producto-b-abierta-granos.jpg` | 918×1142 | Producto, segunda foto (hover) | Bolsa abierta con granos cayendo | Lista, ver nota 3 |
| `products/producto-c-trasera.jpg` | 918×1142 | Producto, galería | Parte trasera de la bolsa | Lista, ver nota 3 |
| `products/producto-d-preparacion-horizontal.jpg` | 914×706 | Producto, primera de la galería (sale en horizontal 16:10) | Café de filtro preparado junto a la bolsa | Lista, ver nota 3 |
| `collections/coleccion-cuchara-cobre-granos.jpg` | 928×1152 | Panel de Shopify: Productos > Colecciones > la colección > Imagen (se ve en la lista de colecciones, 4:5) | Granos tostados en una cuchara de cobre | Lista |
| `collections/coleccion-molino-manual.jpg` | 928×1152 | Panel de Shopify: Productos > Colecciones > la colección > Imagen (se ve en la lista de colecciones, 4:5) | Manos moliendo café en un molino manual | Lista |
| `social/imagen-compartir-1200x630.jpg` | 1200×630 | Ajustes del tema > Social media > Sharing image | (no aplica) | Lista |
| `hero/hero-1-plantacion-bolsa-cerrada.jpg` | 1408×768 | Hero > Image 1 | Bolsa de café sobre una roca en una plantación al amanecer | Lista solo en la rama `claude/m5-hero-fotos` (ver nota 1) |
| `hero/hero-2-bolsa-abierta-granos.jpg` | 1408×768 | Hero > Image 2 | Bolsa abierta con granos tostados | Lista solo en la rama `claude/m5-hero-fotos` (ver nota 1) |
| `_pendientes/muro-catalogo-NO-ENCAJA.jpg` | 1408×768 | Catálogo > Wall photo | | **No usar, ver nota 2** |

La foto de escena que se repetía en todas las páginas ahora tiene 3 variantes. Una es la general y las otras se asignan por página.

## Notas importantes

**1. El zoom del hero está calibrado con las fotos demo antiguas.** En `src/scenes/hero-scene.js` (constantes `FAR` y `OPEN`) están medidas a mano la posición y el ancho de la bolsa en cada foto, y la boca de la bolsa abierta. El zoom y el fundido entre las dos fotos dependen de eso. Con estas fotos nuevas la bolsa no coincidiría entre una imagen y otra y se vería un salto. La rama `claude/m5-hero-fotos` ya trae esas constantes recalibradas para estas dos fotos (medidas a mano y comprobadas superponiendo ambas capas en 1280, 1440, 1920 y móvil). Si se usan otras fotos hay que repetir la medición. Esto también afecta a cualquier comprador que suba sus propias fotos: hoy no hay ajustes en el editor para esos valores, solo `focus_x` y `focus_y`.

**2. El muro del catálogo no encaja.** El código (`CX` en `src/scenes/catalog-scene.js` y `--cx` en las secciones) espera 4 nichos de un 20 % de ancho cada uno, con centros en 10,2 / 36,8 / 63,2 / 89,8 % del ancho de la foto, entre el 29 % y el 60 % de la altura. En la foto generada los nichos miden un 10 % de ancho y sus centros están en 15,4 / 38,5 / 61,5 / 84,5 %. Los textos y la luz de cada nicho quedarían desalineados. Opciones: volver a generarla con el prompt de abajo, o adaptar las constantes del código a esta foto.

Prompt corregido:

```
Cinematic specialty-coffee photography, moody and warm, no text, no logos. Front-on, perfectly flat architectural photo of a wide dark concrete wall, 16:9. Exactly four identical rectangular recessed niches in one horizontal row, each niche 20% of the image width and 30% of the image height, top edge at 29% of the image height and bottom edge at 60%. Left and right edges as % of image width: niche 1 from 0% to 20%, niche 2 from 26.7% to 46.8%, niche 3 from 53.2% to 73.3%, niche 4 from 79.8% to 100%. Each niche has a warm light strip at its top and holds one matte black coffee bag with a blank label, centered on the niche floor. Plain concrete above and below, no perspective distortion.
```

**3. Las fotos de producto son de calidad demo.** Salieron de un collage de 4 paneles (459×571 px cada uno), así que se escalaron al doble. Se ven bien en tarjetas y pantallas normales, pero blandas en pantallas de alta densidad. Para la tienda final conviene volver a generarlas una por una en 4:5, a 1000×1250 px o más. Se borraron las letras A-D del collage y el texto inventado de las etiquetas (la IA lo escribía mal).

**4. Resolución.** Las fotos de hero y escena miden 1408 px de ancho. En pantallas de más de 1400 px se estiran y se ven algo blandas. Un reescalador (Upscayl, por ejemplo) a 2400 px lo soluciona.

**5. Foto repetida.** `escena-por-defecto` y la imagen para compartir salen de la misma fotografía; el archivo original estaba duplicado y se guardó una sola copia.
