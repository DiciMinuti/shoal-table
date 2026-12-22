# Arquitectura y pruebas

## Aplicación

React 19, TypeScript y Vite. La compilación normal genera una aplicación estática. Se separan el menú, la mesa y la prueba de turno para descargar el código de partida cuando hace falta. Los menús, las cartas y los cuadros de diálogo usan HTML y CSS. Los dados se proyectan sobre Canvas a partir de dos cuerpos tridimensionales. El fondo del menú usa SVG. El proyecto no necesita cuenta de usuario ni base de datos.

| Dónde | Responsabilidad |
| --- | --- |
| `src/App.tsx` y `src/components/` | Navegación, menús, reglamento, invitaciones y sala de espera |
| `src/locale.tsx` | Preferencia de idioma, detección del navegador y textos ES/EN |
| `src/game/rooms.ts` | Códigos, identidad local y recuperación de asiento |
| `src/table.ts` | Mazo, turnos, validación de jugadas, premios y vistas privadas |
| `src/session.ts` | Sesión del anfitrión, envío de jugadas, guardado y reconexión |
| `src/game/transport.ts` y `server/lan.ts` | Canales entre navegadores |
| `src/game/Game.tsx` y `src/game/Scores.tsx` | Mesa, avisos, cartas, marcador y cierre |
| `src/game/Practice.tsx` | Partida de prueba aislada con dos participantes simulados |
| `src/bay/map.ts` y `src/bay/engine.ts` | Geometría, producción, comercio, cartas y puntuación de Bahía de faros |
| `src/bay/bot.ts` y `src/bay/save.ts` | Decisiones de los capitanes y recuperación de la práctica |
| `src/bay/Bay.tsx`, `Board.tsx`, `Dialogs.tsx` y `Tokens.tsx` | Turnos locales, mapa, paneles y fichas de práctica |
| `art/` y `src/styles/` | Ilustraciones reproducibles y presentación |

## Identidad de la mesa

Una invitación permanente consta de ocho caracteres aleatorios. La dirección `#qr/ABCDEFGH` permite conservar la lámina para volver a exportarla. El QR contiene `#mesa/ABCDEFGH`, que abre la entrada. Generarlo no crea una sesión, reparte cartas ni guarda un jugador. Al entrar, si no hay una sesión visible, el primer participante abre la sala. Si dos dispositivos lo intentan a la vez, uno conserva el código y el otro se une. La dirección funciona mientras el sitio siga disponible en ese origen con la misma ruta.

Los códigos temporales tienen seis caracteres. El anfitrión reserva un asiento y abre la sesión al crearlos. Un invitado que usa un código temporal caducado nunca se convierte en anfitrión. Las dos modalidades comparten el mismo generador de QR, que deja un margen de cuatro módulos alrededor del código. El emblema central es un original de la aplicación.

Cada sesión tiene una identidad aleatoria y una versión creciente. Las credenciales personales no forman parte del enlace. El navegador guarda la clave de su asiento, el código y el nombre. El del anfitrión guarda además el estado completo. Cerrar la mesa elimina el guardado de las personas conectadas. Un invitado desconectado que conserve el registro de una mesa anterior puede abrir otra partida de forma explícita una vez terminada aquella.

El nombre para futuras partidas se guarda aparte en `cc2.nickname`. Una entrada aceptada o un cambio de nombre confirmado actualiza esa preferencia. Volver a una partida anterior conserva la identidad de ese asiento. El turno de prueba, las invitaciones sin abrir y las entradas rechazadas no guardan un nombre. Al migrar desde `cc2.name` se conservan los nombres anteriores salvo los antiguos valores predeterminados «Host» y «Anfitrión».

## Conexión y privacidad

- `npm run dev` usa el servidor local de Vite y un canal WebSocket en el mismo origen.
- `npm run lan` compila en `dist-lan/` y activa ese mismo canal en la vista previa. Se usa solo con personas y una red de confianza. Inicia el sitio en la dirección local de red del ordenador, accesible desde todos los móviles. Al cambiar la IP o el puerto cambia la dirección del QR. En HTTP algunas funciones de compartir requieren copiar el enlace a mano.
- `npm run build` genera `dist/`. Una publicación estática en la raíz de un sitio HTTPS utiliza PeerJS y canales de datos WebRTC entre el anfitrión y cada invitado. El servicio de señalización conecta a los dispositivos. Algunas redes bloquean este tipo de conexión. El modo de red local es independiente y debe elegirse antes de empezar.

Al recibir una jugada, el anfitrión comprueba el asiento del canal, el identificador de partida, la versión y los requisitos de la acción. Solo el anfitrión cambia el estado. Dos mensajes repetidos con la misma versión no pueden comprar dos cartas. La función `view` elige los campos compartidos. Cada conexión recibe los datos públicos, su propia mano y sus puntos privados. Los puntos de los demás solo se muestran al confirmar la victoria.

El modelo presupone un anfitrión de confianza. Quien controle su navegador puede inspeccionar todas las manos y el mazo guardado. Un enlace permite localizar una sala, sin acreditar quién es su dueño. No hay reserva perpetua de un código, arbitraje contra trampas ni recuperación desde la nube. El anfitrión debe mantener abierta la pestaña durante la partida. Si pierde su estado local, los invitados no pueden reconstruir el mazo. Usa apodos y comparte el código solo con el grupo.

## Reglas y animaciones

El anfitrión baraja mediante Fisher–Yates y obtiene valores aleatorios con `crypto.getRandomValues` y muestreo por rechazo. La aplicación calcula cada pareja de dados una sola vez. Los clientes representan los valores recibidos y respetan la preferencia de movimiento reducido. La tirada inicial de práctica se fija en cuatro y tres. Esa excepción se limita a `Practice.tsx`.

La partida alterna entre espera, tirada, acciones y victoria. Solo se puede comprar después de tirar. Las cartas de acción se usan desde un turno posterior a su compra, con un máximo de una por turno. Los puntos se contabilizan al recibir la carta. Cada edificio se reparte una sola vez. La ruta más larga la comprueba el grupo en el tablero y la anota el anfitrión. El ejército se calcula con los caballeros usados. La revancha de una mesa permanente conserva a las personas y crea un mazo y una partida nuevos.

## Partida individual

La ruta `#bay` carga Bahía de faros y sus ilustraciones al entrar. La partida se desarrolla en una sola pestaña. Es independiente del protocolo de salas, no usa el servidor de señalización y no toca los códigos ni las manos de las mesas físicas. La presentación de los dados se comparte con la mesa. Las cartas usan ilustraciones del proyecto, con nombres, textos y efectos específicos de la bahía.

`actions` enumera las decisiones legales. Tanto el jugador como los bots pasan por `advance`, que vuelve a validar cada decisión y devuelve un estado nuevo. El mapa, las cartas y los dados se obtienen a partir de una semilla de partida. La tirada depende de esa semilla y del turno. Abrir una ventana o jugar una carta antes de tirar no cambia los dados.

Los capitanes valoran la distancia, los recursos que faltan y el rendimiento de cada destino. Vera da más peso a conseguir puertos, Nico a los encargos y Alba a los faros. Cada decisión usa el mapa, el marcador visible de los rivales y las ofertas que estos aceptan. Los bots desconocen las próximas tiradas, el orden del mazo y las cartas de los demás. La bombilla pide una recomendación para la persona que juega, sin ejecutarla. Abrir un panel o esconder la pestaña pausa las decisiones de los bots.

El guardado `cc.bay.v1` contiene la semilla y las decisiones aceptadas. Al cargar se reproducen con las mismas validaciones. Se descartan los registros ilegibles o imposibles. Si se altera la generación del mapa, el reparto o el significado de las jugadas, hay que migrar el formato o darle una versión nueva. Los cambios de estrategia de los bots solo influyen en las decisiones que aún quedan por tomar.

`test/bay.test.ts` recorre mapas, acciones, intercambios, cartas, puntuación, desempates y partidas simuladas. `e2e/bay.spec.ts` ejecuta una partida completa con la interfaz, vuelve a abrir el resultado y comprueba la revancha en Chromium y WebKit. Para repetir solo estas dos series se puede ejecutar `node --import tsx --test test/bay.test.ts` y `npx playwright test e2e/bay.spec.ts`.

## Publicación

El proyecto `shoal-table` de Vercel está conectado a `DiciMinuti/shoal-table` en GitHub. Al subir cambios a `origin/main`, Vercel compila la aplicación con Vite y publica el resultado en [shoal-table.vercel.app](https://shoal-table.vercel.app/). Esta dirección se mantiene entre versiones para que sigan funcionando los QR impresos y los datos guardados en el navegador.

Ejecuta `npm run check` antes de subir los cambios. Las pruebas de GitHub Actions y la publicación de Vercel se ejecutan por separado. Al terminar, comprueba que la publicación de producción corresponde al mismo commit que `origin/main`. Si la compilación falla, revisa el registro de Vercel y corrige el problema en el repositorio. La web sigue sirviendo la última compilación válida.

## Verificación

Usa Node.js 24 y ejecuta estos comandos desde el repositorio.

```sh
npm ci
npx playwright install chromium webkit
npm run check
```

La última orden ejecuta las pruebas unitarias, la comprobación de tipos, la compilación y las pruebas de navegador. Las pruebas de extremo a extremo compilan la variante LAN antes de abrir un servidor aislado en el puerto 5197. Esto evita depender de servicios externos y que los archivos de diagnóstico provoquen recargas en mitad de una partida. Puedes elegir otro puerto con la variable `E2E_PORT`.

Para revisar antes de una publicación, prueba también `npm run preview` después de `npm run build`. Abre tres perfiles independientes, compra una carta, recarga un invitado, confirma que los dados coinciden y cierra la mesa. Repite con teléfonos en la red prevista antes de imprimir un QR permanente. Los perfiles de navegador simulan dispositivos, pero no verifican la cobertura Wi-Fi ni el comportamiento de la cámara de cada teléfono.

Consulta [Diseño e ilustración](diseno.md) para el proceso de dibujo y [Una partida en la mesa](partida.md) para las reglas de uso.
