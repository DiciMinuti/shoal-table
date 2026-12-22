# Catan Companion

A bilingual companion for 3–4 friends around a physical island. It started with a 3D printer and a board that was missing its cards and dice. Keep resources, construction and trading on the table. Use your phone for the development deck, rolls, turns and scores.

[Open Catan Companion](https://shoal-table.vercel.app/) · [How to play](https://shoal-table.vercel.app/#guide) · [Practice with bots](https://shoal-table.vercel.app/#bay)

[Guía en español](docs/partida.md) · [Diseño e ilustración](docs/diseno.md) · [Arquitectura y pruebas](docs/arquitectura.md)

![The road through the valley, a knight carrying a banner and a windmill](docs/illustrations.webp)

## Play a turn

1. Open **How to play → Practice turn**. This private example starts with three cards. Its first roll demonstrates the robber. Leave at any time.
2. For a real game, choose **Create temporary table**. Pass the link around the table or have each guest scan the QR code in clockwise order. The host starts. Everyone uses their own phone.
3. For a QR you can leave in the box, choose **Create permanent table**. Save or print it now. Nobody joins until someone opens the invitation and enters a name. The first player to do this hosts the new session.
4. Tap the dice to roll. Collect resources on the physical board. After rolling, tap the deck to buy a random card, then confirm the physical payment. Tap a card to read it. Older action cards can also be played before rolling.
5. Tap a player to check scores. The host records points from settlements and cities, awards the longest route and confirms the win. The app counts played knights and private victory points.

**Keep the host tab open.** Use the same device, browser profile and site address to reconnect. The host stores a local save including all hands. Guests receive the public state and their own hand. Play with a host you trust.

## Practice with bots

Open **How to play → Practice with bots** to play [Beacon Bay](https://shoal-table.vercel.app/#bay), an original solo game with its own rules. You captain the red ship. Three computer opponents compete for the same islands and market orders. Each die activates its own number. A total of seven brings a storm.

Sail to a glowing neighbour, collect cargo, trade and build ports. Upgrade them to beacons or fulfil orders at the two markets. Finish the round when a captain reaches 15 points or after 15 rounds. The highest score wins. More beacons break a tie. Use the bulb for a suggestion, the book for the log, and the double arrow to speed up opponents.

![Beacon Bay on a desktop with four ships, two markets, dice and the captain’s hand](docs/beacon-bay.jpg)

Progress is saved in this browser independently of QR tables. The **?** on the map explains the rules. For the physical game, use **Official game rules** in the guide.

## Run locally

Use Node.js 24 and npm. The checked-in art is ready to use.

```sh
npm ci
npm run dev
```

For phones on one trusted Wi-Fi network, run `npm run lan`. Open the **Network** URL printed by Vite on the host device before creating the invitation. Keep that command running. A QR created at `localhost` or `127.0.0.1` points each phone back to itself. For a reusable printed QR, choose an address that will stay the same.

## Build and test

```sh
npx playwright install chromium webkit
npm run check
```

- `npm test` covers the deck, dice, scoring, privacy, session transitions and simulated games against the bots.
- `npm run test:e2e` opens isolated Chromium and WebKit contexts. It tests scanning actual QR images, joining, playing, reloading, finishing and playing again.
- `npm run build` type-checks and writes a static site to `dist/`. Serve that directory at the root of an HTTPS origin. The production build uses PeerJS signaling and WebRTC. Devices may expose network metadata to each other and to connection services. Some networks block peer connections.
- `npm run lan` creates a separate `dist-lan/` build that uses the included same-origin relay. Use it only on a trusted local network.
- `npm run art` redraws the original illustrations, icon and textures locally. The drawing sources are in [art](art/). No image service or model is involved.

There is no sign-in, persistent cloud save, matchmaking or expansion support. Only Beacon Bay tracks the map and resources. A permanent invitation is an address. The game at a QR table lives in the host browser. Keep the link private.

## Contributing

Try a change in both languages on a small phone and a desktop. Include a regression test for behavior changes. Keep the design and game notes up to date. Please contribute original assets and wording.

Vercel builds production directly from `main` on GitHub. Run `npm run check` before pushing. Use the stable site address above for printed invitations, since individual deployment URLs stay on a particular version.

Independent companion by Diego Mínguez de León. Unaffiliated with CATAN GmbH, CATAN Studio and their publishers. The project’s original code and artwork are available under the [MIT license](LICENSE). Trademarks, linked rulebooks and external 3D models belong to their respective owners. See [third-party notices](public/notices.txt) and the [publisher’s guidelines](https://www.catan.com/guidelines-dealing-intellectual-property-catan).
