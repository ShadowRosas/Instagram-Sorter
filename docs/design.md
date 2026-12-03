# Diseño

El content script aislado se registra para el dominio principal de Instagram, de modo que puede detectar una entrada a Reels desde cualquier ruta SPA. La activación por ruta se comprueba con eventos de navegación y sondeo liviano de URL como respaldo. Un observador por sesión agrupa cambios del DOM. React se monta en Shadow DOM y sus cambios no son visibles al observador del documento.

La sesión solo lee tarjetas al pulsar «Analizar Reels». Se acota al contenido principal y excluye navegación, diálogos y encabezados. El adaptador conserva el ID de la URL, la miniatura ya cargada y métricas que tengan una etiqueta explícita asociada a esa tarjeta. El store conserva el orden de descubrimiento y el mejor dato visto. No mezcla perfiles.

Con un DOM real sin verificar, la cuadrícula de resultados usa los enlaces canónicos y las miniaturas de las tarjetas detectadas. Está integrada dentro de la pestaña y mantiene la cuadrícula nativa disponible para seguir haciendo scroll. En el orden original, la extensión conserva la cuadrícula de resultados disponible para auditar el mismo orden en el PDF. Esta decisión evita mover nodos administrados por React o depender de la virtualización de Instagram.

El PDF usa una instantánea del orden aplicado y se genera sin servidor. Una métrica abreviada se marca con «~». Los totales indican datos faltantes y si incorporan aproximaciones.
