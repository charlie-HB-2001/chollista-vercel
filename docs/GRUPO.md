# Grupo de Telegram

Alguien envía en el grupo un enlace de Amazon y el bot contesta con la ficha de ese producto en Chollista, que lleva a Amazon con nuestra etiqueta de afiliado. **Se publica solo, sin que nadie lo revise.** Lo decidió Carlos el 2026-12-25. Los canales de creadores no cambian: siguen pasando por la cola de revisión.

## Filtros, en orden

| Paso | Si no se cumple |
|---|---|
| El grupo está autorizado en `/admin/fuentes` | El bot calla y no se guarda nada |
| El mensaje lleva un enlace de Amazon o acortado, o contesta a una pregunta del bot | El bot calla |
| El enlace lleva a una ficha de amazon.es | Pide el enlace de Amazon España |
| Es un solo producto | Pide enviarlos de uno en uno |
| El producto no está retirado en el panel | Dice que no está disponible |
| Hay un nombre válido | Pregunta el nombre |
| No es un tema excluido (adultos, tabaco, drogas, armas, insultos) | Dice que ese tipo de producto no se publica |
| Menos de 40 productos nuevos en 24 horas | Pide probar mañana |

Las reglas de los nombres y los temas excluidos están en `src/lib/telegram/group-rules.ts`; el límite diario, en `supabase/migrations/0007_grupo.sql`.

## Qué se publica sin la API de Amazon

- **Nombre:** el que lleva la dirección de Amazon (`/Botella-de-acero/dp/…`). Muchos enlaces acortados no lo llevan: entonces el bot lo pregunta y usa la respuesta. No se lee la web de Amazon, porque su licencia excluye las herramientas de extracción de datos.
- **Categoría:** se deduce de las palabras del nombre; si no hay pistas, «Otros».
- **Sin precio, foto ni características.** La ficha lo dice y pide confirmar el modelo en Amazon.
- Sale en su ficha al momento, y en `/pedidos` y en el buscador (si alguien los visita justo durante el cambio, pueden tardar unos 15 minutos). No sale en Chollos ni en Favoritos: no es una oferta ni una recomendación.

**Lo que no se puede comprobar:** que el nombre corresponda al producto. Alguien podría escribir otro. Se ve en `/pedidos` y se corrige o se archiva en Productos.

## Retirar un producto

Archivarlo en `/admin/productos`. Desaparece de la web y el grupo no puede volver a publicarlo.

## Privacidad

No se guarda quién escribe ni el texto de los mensajes: solo el número del aviso, para no procesarlo dos veces, y el producto.

## Normas de Amazon

[Requisitos de participación](https://afiliados.amazon.es/help/operating/policies): no comprar con los enlaces propios, ni pedir, incentivar o permitir que lo hagan amigos, familiares, empleados o socios (6u); no ofrecer nada a cambio de usarlos (6g). El bot no invita a comprar y avisa de que el enlace es de afiliado.

## Ponerlo en marcha

1. Aplicar `supabase/migrations/0007_grupo.sql`. **Antes** de publicar la web: la versión nueva lee una columna que crea esta migración.
2. Publicar la web.
3. En `/admin/fuentes`, pulsar «Actualizar la conexión».
4. Añadir el bot al grupo **como administrador**. Si no lo es, Telegram solo le entrega las órdenes y las respuestas a sus mensajes.
5. En `/admin/fuentes`, abrir el grupo y ponerlo en «Autorizado».
6. Enviar un enlace de prueba. No pulsar «Ver en Amazon» para comprar: las compras propias no valen.

Para pararlo: poner el grupo en pausa en esa misma pantalla.
