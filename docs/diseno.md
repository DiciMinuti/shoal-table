# Diseño de Catan Companion

## Objetivo

La partida sucede en el tablero. Cada persona debe poder dejar su móvil en la mesa, mirar de quién es el turno y volver a cogerlo solo cuando necesite los dados, una carta o el marcador. Para jugar sin comprar ni usar cartas bastan dos toques por turno.

## Menús

El paisaje, con el sol bajo, ocupa toda la pantalla. El título se centra sobre el sol en dos líneas de texto. **CATAN** va en rojo oscuro y **COMPANION** debajo, más pequeño y espaciado. El selector ES/EN queda arriba a la derecha. La preferencia guardada prevalece sobre la lista de idiomas del navegador.

Conservar el orden y el mismo peso visual de las cuatro acciones. Todas comparten fondo, tipografía, icono, altura y chevrón.

1. Cómo jugar
2. Crear mesa permanente
3. Crear mesa temporal
4. Unirme a una mesa

Los menús secundarios siguen una columna centrada, incluso en escritorio. **Volver** está arriba a la izquierda, dentro del panel, con flecha y texto. El idioma se mantiene fuera. A continuación van la ilustración o el QR, una descripción breve y los botones. Evitar divisores, columnas auxiliares y títulos redundantes.

- **Cómo jugar** muestra el libro y explica qué se pone en la mesa y qué hace el móvil. Los botones, en orden, son **Reglamento oficial del juego**, **Turno de prueba**, **Practicar con bots** e **Imprimir tablero y recursos**. El primer botón abre el PDF en el idioma seleccionado.
- **Invitación** muestra el QR, su código de respaldo, una explicación, **Compartir enlace** y **Exportar QR**. Se comparte la dirección para entrar. La dirección del generador sirve para recuperar la lámina. La permanente puede crearse e imprimirse sin participantes.
- **Unirme** muestra el último nombre usado en ese navegador o propone uno de doce apodos por idioma. Cambiar entre ES y EN solo cambia las sugerencias. Se respeta el nombre escrito incluso antes de entrar y después se puede editar con el lápiz en la sala. Si falta el enlace también pide el código.

## La partida

El marco de madera agrupa las personas por orden de turno. Cada nombre abre el marcador. La casa y la indicación de turno se complementan con texto para que el color nunca sea imprescindible.

El tapete separa los objetos de juego. Los dados se tocan para tirar y el mazo para comprar. La cifra del mazo corresponde a las cartas que quedan. Se evita repetir la acción de compra en otro botón. Las cartas se presentan en abanico y se amplían al tocarlas. El control de terminar turno ocupa una franja discreta debajo.

La animación de un siete muestra al ladrón, destellos y un recordatorio de la jugada física. Se puede cerrar de inmediato. Respetar la preferencia del dispositivo de reducir el movimiento. En pantallas apaisadas de poca altura, los dados y la mano comparten la misma superficie para aprovechar el espacio.

## Bahía de faros

La práctica individual usa una carta náutica con 22 islas, dos mercados y cuatro barcos. El mapa ocupa dos tercios de la pantalla en escritorio. El tercio derecho conserva el tapete con los dados, el mazo y la mano. En móvil vertical, el mapa queda arriba y el tapete debajo. El marcador y las acciones nunca requieren arrastrar piezas.

El contorno dorado señala los destinos posibles. La ficha redonda se ilumina cuando produce una isla con puerto o faro. La pista añade un marcador con la posición de destino. Cada isla abre su propia descripción y permite confirmar la acción. El color de las velas identifica al capitán y su símbolo ayuda a distinguirlo. La bitácora recuerda los recursos que recibe el jugador durante los turnos ajenos.

`art/islands.mjs` dibuja el mar y los relieves con el mismo pincel que las cartas. El borde de arena enmarca los bosques, canteras, sembrados, pastos y colinas. Los mercados tienen muelles y una torre. Ejecuta `npm run art:bay` para regenerar solo esas ilustraciones. Los barcos, puertos, faros y recursos son piezas SVG definidas en `src/bay/Tokens.tsx`. La interfaz mueve las piezas sin redibujar el terreno.

## Color y originales

El menú usa el amarillo del sol, naranja, bermellón y una sombra granate. El mar recoge el reflejo del sol. El título usa Cinzel, una tipografía libre elegida para esta aplicación independiente. Los controles usan Fraunces, los textos de lectura DM Sans y las cartas Crimson Pro. Las cuatro familias se sirven desde el propio sitio.

![Carreteras, Caballero e Invento](illustrations.webp)

Las dos fotos aportadas sirven de guía visual. Las cartas respetan la proporción [56 × 87 de la edición de cartas](https://www.rykergames.com/products/struggle-for-catan-card-sleeve-kit). La pantalla adapta el tamaño y conserva esa proporción. El marco es de papel dorado, la franja de título tiene color propio, la escena ocupa casi la mitad de la altura y el texto se centra bajo ella. Los valores de color parten de muestras de las fotos. El grano, las sombras y la pantalla afectan al resultado final.

| Familia | Franja | Escena |
| --- | --- | --- |
| Caballero | `#989fcd` | Camino bajo los robles, estandarte y escudo solar |
| Carreteras | `#9ac17f` | Sendero entre pastos |
| Invento | `#dfa657` | Molino y cosecha |
| Monopolio | `#c89566` | Muelle, barco y barriles |
| Punto de victoria | `#d48563` | Biblioteca, mercado, ayuntamiento, universidad o iglesia |

Las escenas se dibujan mediante curvas, pinceladas y luces programadas a mano. El paisaje combina formas grandes y trazos seudoaleatorios con una semilla fija. En el Caballero se pinta primero el camino con las sombras, después el estandarte, la capa y las botas. Encima van la malla, la túnica, el escudo y el casco. Una última pasada deja pequeñas variaciones en los bordes y en el pigmento. El resultado se guarda como WebP. Ningún modelo de generación de imágenes interviene en ese proceso.

### Cambiar una ilustración

1. Edita el motivo en `art/knight.mjs`, `art/town.mjs` o `art/trade.mjs`. El camino está en `art/plates.mjs`. Los árboles y los fondos comunes viven en `art/countryside.mjs`. Las herramientas de dibujo y la textura final están en `art/paint.mjs`.
2. Ejecuta `node art/plates.mjs knight` para redibujar solo el Caballero, o `npm run art` para regenerar todos los originales. Las escenas trabajan en 480 × 440 unidades y se guardan al doble de resolución.
3. Comprueba el resultado en el abanico y en la carta ampliada, en español e inglés. El texto y el título son elementos de la página, independientes de la pintura. Los efectos se mantienen en `src/game/Cards.tsx`.
4. Si cambias la plantilla común, revisa `art/stock.mjs` y `src/styles/cards.css`. La prueba `e2e/cards.spec.ts` detecta cortes de texto y solapamientos.

Las ilustraciones, el reverso, los iconos y las descripciones del proyecto son propios. Los iconos de interfaz de Lucide y las fuentes mantienen sus respectivas licencias. Antes de difundir una versión pública con la marca o textos oficiales se deben revisar los [criterios de CATAN](https://www.catan.com/guidelines-dealing-intellectual-property-catan). Los reglamentos se enlazan desde sus editores.
