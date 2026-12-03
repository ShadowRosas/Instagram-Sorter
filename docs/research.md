# Investigación técnica

El 2 de diciembre de 2026 abrimos la portada de Instagram en el navegador disponible. Mostró el formulario de inicio de sesión. No hubo una sesión autenticada disponible para inspeccionar una pestaña Reels de perfil. La jerarquía de tarjetas, las etiquetas de métricas, la virtualización y las diferencias entre cuadrícula y detalle siguen pendientes de comprobación. Los fixtures del repositorio son HTML simulado.

El adaptador usa rutas de Reel, miniaturas y etiquetas semánticas en español e inglés como hipótesis comprobables. Busca primero un área principal y acota la lectura a cada tarjeta. Una cifra sin etiqueta, una métrica oculta o un formato que no se puede desambiguar se trata como N/D. La primera validación en vivo debe centrarse en las visualizaciones. Las métricas visibles solo en el detalle manual quedan fuera de la captura de esta versión.

La extensión analiza en memoria el DOM ya cargado tras pulsar «Analizar Reels». El usuario aporta el acceso legítimo a la página y controla el desplazamiento. No se consultan API privadas, cookies ni tokens. El uso de una página autenticada debe ajustarse a la autorización de acceso y a las condiciones aplicables de Instagram.

Meta indica que el acceso o la recopilación automatizados en sus productos requieren su permiso previo. Las pruebas usaron datos simulados. La portada de Instagram fue la única página real consultada en el navegador. [Política publicada por Meta sobre recopilación automatizada](https://about.fb.com/news/2021/04/how-we-combat-scraping/)

## Validación manual del DOM

1. Con una sesión autorizada, abre la pestaña Reels de un perfil. Usa el inspector para localizar el área principal, los enlaces a Reels, las miniaturas y su ancestro común.
2. Compara las etiquetas visibles y accesibles de cada tarjeta con las métricas que muestra Instagram. Anota el idioma, los separadores, las abreviaturas, el cero y los estados ocultos. Abre un Reel manualmente para comparar qué métricas aparecen únicamente en el detalle.
3. Haz scroll manual y comprueba si las tarjetas se anexan, se reciclan o cambian de contenedor. Prueba el regreso desde un Reel y la navegación entre dos perfiles sin recargar.
4. Registra únicamente estructuras anonimizadas y resultados. Adapta los selectores a la evidencia y añade un fixture de regresión antes de declarar compatibilidad.

[Chrome Developers — Content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)

## Seguimiento en Edge · 1.0.1

La inspección de la pestaña abierta por el usuario confirmó enlaces del tipo `/usuario/reel/id/?hl=es` y un ícono accesible «Ícono de número de reproducciones» junto a la cifra. Algunos enlaces requerían ese indicador para ser reconocidos como tarjetas. El adaptador admite el indicador aunque el enlace no contenga una etiqueta de imagen HTML y usa el idioma elegido por Instagram para interpretar valores como `25,1 mil`. El fixture `profile-reels-edge.simulated.html` reproduce ese contrato con datos inventados.

Al recargar la extensión 1.0.1 en Edge y activar el análisis en el mismo perfil, el resultado fue de 14 Reels con 14 cifras de visualizaciones. Se verificó el orden descendente en pantalla. Durante esa prueba la cuadrícula ofreció 0 cifras reconocibles de likes y 0 de comentarios. La carga progresiva con este patrón sigue cubierta por la prueba simulada.

## Portadas y contadores al pasar el cursor · 1.0.2

En Edge se observó que la portada estaba en un `div` con `background-image` dentro del enlace de cada Reel. Al pasar el cursor por una tarjeta, Instagram mostró una lista de dos cifras con el ícono del corazón primero y el de comentarios después. La extensión reutiliza la URL de la portada y guarda las dos cifras cuando la lista es visible. El ordenamiento usa esos valores aunque la tarjeta deje de estar bajo el cursor.
