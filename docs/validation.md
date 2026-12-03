# Validación

Ejecutada el 2 de diciembre de 2026 en Windows con Node.js 22.16.0 y npm 10.9.2. El navegador de prueba fue Chrome for Testing 159.0.8154.6, con un perfil temporal y todas las solicitudes de la página interceptadas.

| Comando | Resultado |
| --- | --- |
| `npm install` | Correcto con el archivo de dependencias bloqueado. |
| `npm audit` | Cero vulnerabilidades reportadas. |
| `npm run typecheck` | Correcto. |
| `npm test` | 35 pruebas correctas en 3 archivos. |
| `npm run build` | Correcto. Generó `dist/manifest.json` y `dist/content.js`. |
| `npx playwright install chromium` | Instaló el navegador de pruebas. |
| `npm run test:browser` | Correcto. Chromium cargó `dist/` como extensión MV3 desempaquetada. |

## Verificado con fixtures simulados

- Entrada SPA desde una ruta de perfil, variantes con query y fragmento, una sola barra antes de la cuadrícula y desmontaje al salir de Reels.
- Detección, deduplicación, enlaces canónicos y cobertura de las tres métricas. Cero, N/D, cifras abreviadas y ambigüedad se distinguen.
- Los seis órdenes, valores desconocidos al final, empates estables y restauración con tarjetas incorporadas posteriormente.
- Scroll manual simulado con entrada de rueda real en Chromium. Una mutación del fixture incorpora tarjetas y evita duplicados.
- Cambio de perfil con elementos anteriores presentes temporalmente, estados vacío y sin área principal, y navegación mediante un enlace de Reel.
- Activación con teclado, foco, exportación deshabilitada sin resultados, temas claro y oscuro, y descarga de PDF desde la extensión empaquetada.
- PDF descargado con 71 Reels simulados en 3 páginas. Se verificó que los 71 enlaces de Reels mantuvieran el orden visible y que el enlace del perfil fuera adicional. Se inspeccionaron las 3 páginas renderizadas y se extrajo su texto para comprobar acentos, encabezados repetidos, numeración, cobertura, aproximaciones y N/D. Poppler informó dos fuentes ausentes en su configuración local. El PDF usa Helvetica y Helvetica Bold, y ambas se renderizaron con legibilidad.

La carga del paquete se probó en Chrome for Testing usando Playwright. [Documentación de Playwright para extensiones](https://playwright.dev/docs/chrome-extensions)

## Validación en el perfil abierto en Edge · 1.0.1

La extensión anterior mostraba cero. Tras recompilar y recargar 1.0.1 en Edge, el mismo perfil detectó 14 Reels y leyó las 14 cifras de visualizaciones. Se comprobó el orden descendente en la cuadrícula de resultados. Likes y comentarios quedaron en N/D. La validación de esta sesión cubrió detección y ordenamiento por visualizaciones. La carga progresiva, la exportación y la navegación SPA se verificaron por separado con fixtures. Ver [investigación](research.md).

## Miniaturas y orden por likes y comentarios · 1.0.2

El 3 de diciembre de 2026 se recargó la versión 1.0.2 en Edge. Se confirmó que las portadas se renderizaban en la cuadrícula de la extensión. De 20 Reels detectados, se verificó que los tres cuyos contadores se mostraron al pasar el cursor conservaran sus cifras y quedaran al principio al ordenar de mayor a menor por cada métrica. Los otros 17 quedaron al final con N/D. Pasaron el typecheck, las 35 pruebas, la compilación y la prueba de Chromium con portadas CSS y contadores de hover simulados.

## Outlier · 1.0.3

En Edge se verificó el orden ascendente y descendente de los multiplicadores de un perfil real. La extensión leyó 325,612 seguidores de la cabecera y marcó como aproximados los multiplicadores calculados con visualizaciones abreviadas. La prueba de Chromium simuló 200,000 seguidores y 1,000,000 de visualizaciones, comprobó x5 en la interfaz y el PDF, y verificó el comportamiento con seguidores desconocidos o en cero. Pasaron el typecheck, la compilación, las 35 pruebas y la prueba de Chromium.
