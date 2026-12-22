# Shoal

**[Open Shoal](https://shoal-table.vercel.app/)** · [First game and paper markers (PDF)](https://shoal-table.vercel.app/first-game.pdf) · [Official rules](https://www.catan.com/understand-catan/game-rules)

Shoal is an unofficial phone companion for playing CATAN around a physical board. It started with a 3D print and a missing deck of cards. Put the pieces on the table and let the phones handle the bookkeeping.

![Illustrated harbor, field and mountain landscape](public/shore.webp)

## Your first table

1. Set out a base-game island for 3–4 players. You need land, numbers, harbors, a robber and each color’s roads, settlements and cities. Leave the ships in the box.
2. Choose **Host a table**. Have friends scan the QR code in clockwise order, or choose **Share one phone** and enter names together. A six-character code works too.
3. Place two settlement and road pairs per player, going around once and then in reverse. The host enters the resources touching each second settlement. The in-app guide links to the beginner layout.
4. Roll on the active phone. Everyone checks the board. The roller enters all payouts, with one card per settlement and two per city. Then trade, build and end the turn. Shoal tracks spending, development cards, the robber exchange, army size and the race to ten points.
5. The host assigns the longest road after inspecting the board. Check placement, harbor discounts and robber eligibility together. The host can undo the last move, but people may already have seen a card or roll.

## Connections and privacy

No account or game database. The host runs the table and keeps a local save including all hands, the draw pile, seat keys and the previous move. Guests receive public totals and their own cards. This design assumes a trusted host. It cannot prevent cheating by someone controlling the host device.

Use nicknames, keep the code within your group and keep the host screen open. One table is saved per browser profile. Resume on the same device and browser. If a player loses their saved seat, the host can switch to one phone in the table menu. Forgetting the table removes that device’s save.

PeerJS Cloud introduces devices over the internet. WebRTC carries game messages, with network traversal services where available. Devices and service providers can see network metadata. Some networks block peer connections. Try the same Wi-Fi, then use one phone if needed. Shared-phone play works without a connection once loaded. There is no remote board, matchmaking, expansion support or recovery service.

## Develop

Use Node.js 24 and npm. Run these from the repository root.

```sh
npm ci
npm test
npm run build
npm run dev
```

Serve the generated `dist/` directory on a static HTTPS host. The QR code uses the current origin. For multi-device development, use a reachable address and a trusted network. Deploy at the root of your domain. Update the social preview URL in index.html for your own host.

- `src/table.ts` defines the deck, moves, scoring and seat-specific views.
- `src/session.ts` owns the host save, reconnection, message routing and stale action checks.
- `src/App.tsx` contains the mobile screens and game guide.
- `test/` covers the rules, private views and a full one-phone turn in a simulated document.

Contributions are welcome. For a rules change, include a test and describe the physical situation. Avoid submitting third-party game artwork or rulebook text.

## Credits

MIT licensed project by Diego Mínguez de León. Independent fan utility, unaffiliated with CATAN GmbH or its publishers. CATAN belongs to its respective owners. Original coastal illustration generated with OpenAI. The site uses DM Sans, Fraunces and Lucide. See [notices](public/notices.txt) and package licenses.
