# Rainbow Rippers

A silly 3D card game for 2 to 6 players, built for the family Game Launcher. Ask someone for a picture you are
holding. They hand over every match and you go again, or they say "Go fish!" and you draw from the pond. Four of a
picture is a set, and the most sets when the pond runs dry wins. Voice and cameras sit at every seat.

The rules are Go Fish, as in the family card game "Do You Have Any Farting Unicorns?". The name, logo, unicorn,
card names, card art and rules text here are our own. Nothing is copied from the published game.

| Published game | Here |
| --- | --- |
| 52 cards, 13 kinds, 4 of each | The same count, with 13 pictures of our own (Gassy Unicorns, Burping Volcanoes, Dinos in Diapers and so on) |
| Deal 7 for 2 or 3 players, 5 for 4 to 6 | The same |
| Youngest goes first | The host taps who goes first. Ranked games start at random |
| Hand over every match and the asker goes again | The same. The table knows the true answer, so nobody can fib |
| Go fish, and go again only on a match | The same |
| Out of cards: draw five | The same |
| Ends when the pile runs out, most sets wins | The same, or a house rule: play until all 13 sets are down |
| Ties are not covered | Tied players share the win |

| Package | What it is |
| --- | --- |
| `packages/rules` | The game as one pure TypeScript module: dealing, asking, answering, sets, the ending, three bot levels, and what each player may see. |
| `packages/server` | Node.js + [Colyseus](https://colyseus.io) 0.16: lobby, tables, bots (casual only), reconnects, watching, host controls, reports. Sends signed results to the launcher and hands out LiveKit tokens. |
| `packages/client` | Vite + three.js: lobby, waiting room and the 3D table with a camera card at every seat. Works on phones upright and sideways, and without 3D from the side panel. |
| `packages/launcher-mock` | A stand-in for the launcher for local development. See `docs/launcher-sync.md`. |

* **The server is the referee.** The order of the pile and other players' cards never leave it. The browser gets a blank for a card it may not see, so there is nothing to peek at.
* **The launcher owns players and ranks.** The game keeps only live tables and results waiting to be sent.
* **Animations trail the server.** Each update carries the events since the last one. The table acts them out in order and redraws itself from the server's picture if they ever disagree.
* `launcher-av.ts`, `launcher-bridge.ts`, `launcher-turn.ts`, `voice.ts` and `rank-badge.ts` are the same in every game. Change them everywhere or not at all.
* LiveKit's `adaptiveStream` must stay off. It freezes cameras that are drawn into the 3D table.

## Run it locally

Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and type a name. Open a private window with another name to play yourself, or press
**Quick game with 3 bots**. Voice and cameras need a LiveKit server: run `livekit-server --dev` and start the game with
`LIVEKIT_URL=ws://127.0.0.1:7880 LIVEKIT_API_KEY=devkey LIVEKIT_API_SECRET=secret`. `BOT_SPEED=0.1` makes bots quick.

```bash
npm run build   # rules first, then everything else
npm test        # full bot games, hidden cards, and tables over a real connection
```

## Deploy

One container runs the server and serves the client. The launcher builds it from `games/rainbow-rippers/compose.yml`:

```bash
docker build -f deploy/Dockerfile --build-arg VITE_BASE=/play/rainbow-rippers/ -t rainbow-rippers .
```

Settings are listed in `docs/launcher-sync.md`. Run exactly one copy, because tables live in memory.
