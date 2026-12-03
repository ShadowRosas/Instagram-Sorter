# Instagram Sorter V1

Extensión Manifest V3 para ordenar los Reels detectados en la pestaña de un perfil de Instagram y exportar un reporte PDF local.

## Instalación en Chrome

La carpeta `dist/` contiene la extensión compilada. Para reconstruirla con Node.js 22.12 o posterior:

```sh
npm install
npm run build
```

1. Escribe `chrome://extensions` en la barra de direcciones.
2. Activa **Modo desarrollador** y selecciona **Cargar descomprimida**.
3. Selecciona la carpeta `dist/`. Si ya la cargaste y vuelves a compilar, recarga la extensión y la pestaña de Instagram.

[Guía de instalación de Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)

## Uso

1. Abre la pestaña **Reels** de un perfil en Instagram.
2. Pulsa **Analizar Reels**. La barra indica cuántos detectó y cuántos tienen cada métrica disponible.
3. Elige la métrica y la dirección. Pulsa **Ordenar** para actualizar la cuadrícula de resultados de la extensión o **Restaurar** para volver al orden de detección.
4. Desplázate manualmente por la cuadrícula de Instagram para incorporar tarjetas nuevas. La extensión mantiene el orden que hayas aplicado.
5. Para ordenar por **Likes** o **Comentarios**, pasa el cursor por las tarjetas originales de Instagram, debajo de los resultados, hasta que veas el corazón y el globo. La extensión guarda esas cifras en el análisis activo. Elige la métrica y pulsa **Ordenar**.
6. Pulsa **Exportar PDF** para descargar el reporte en el mismo orden. El informe incluye cobertura, totales conocidos, enlaces clicables y paginación.

**Outlier** divide las visualizaciones de cada Reel entre los seguidores actuales del perfil. Por ejemplo, 1,000,000 de visualizaciones con 200,000 seguidores equivale a **x5**. Puedes ordenar en ambos sentidos. Si falta la cifra de seguidores o es cero, el criterio queda deshabilitado. El PDF incluye el multiplicador y la cifra de seguidores cuando exportas con ese orden.

**N/D** indica un dato desconocido. **~** indica una cifra aproximada. El análisis se limita a las tarjetas detectadas durante tu visita. Cambiar de perfil o salir de su pestaña Reels borra el análisis de esa sesión.

## Alcance y límites

La detección, las miniaturas y el orden por visualizaciones, likes y comentarios se verificaron en Instagram en Edge. La extensión reutiliza las portadas de la cuadrícula original y conserva las cifras que aparecen al pasar el cursor. Las cifras aún no visibles o disponibles únicamente en el detalle de un Reel quedan como N/D.

El procesamiento y el PDF son locales. La extensión usa los enlaces y las miniaturas de las tarjetas, y se ejecuta solo en `www.instagram.com`. La actividad de carga depende del scroll del usuario. La extensión no solicita credenciales ni permisos para descargas, y no consulta API privadas ni envía métricas a un servidor.

## Validación

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

La prueba de navegador carga `dist/` como extensión desempaquetada en un perfil temporal. Intercepta todas las solicitudes de la página de prueba y sirve HTML simulado. El reporte de prueba se descarga en `test-results/`.

- [Investigación](docs/research.md)
- [Requisitos](docs/requirements.md)
- [Diseño](docs/design.md)
- [Plan SDD](docs/tasks.md)
- [Resultados de validación](docs/validation.md)
