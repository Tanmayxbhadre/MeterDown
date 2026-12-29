# MeterDown

**Your voice. Indian streets. One confused auto driver.**

Guide Raju through Nava Nagar, a fictional town inspired by Mumbai, Navi Mumbai and Panvel. Bargain for a ride, call the turns and reach your stop before the meter or the clock catches you.

![The black and yellow auto at Station Chowk in Nava Nagar](docs/station.png)

*Station Chowk rendered from the game’s original SVG scenery and vehicle geometry. The UI is omitted.*

## Live demo

[Play MeterDown](https://meterdown-drab.vercel.app) without an account. Choose **Play by voice** and allow microphone access, or use **Start ride** for keyboard and touch controls.

[Watch the 96-second demo](https://meterdown-drab.vercel.app/MeterDown.mp4). This narrated replay uses the game engine, scripted inputs and synthesized voices.

## Sarvam products

- **Saaras v4** transcribes player speech, including code-mixed directions.
- **Sarvam-105B Conversations** interprets conversational requests and generates replies for Raju. The game validates commands and controls fares, routes and scoring locally.
- **Bulbul v3** speaks Raju’s replies in the selected or detected language.

## Play locally

Use Node.js 22.13 or later. Run the commands from the MeterDown project root.

```sh
npm ci
npm run build
npm start
```

Open [the local game](http://127.0.0.1:4173). To play entirely offline, open `dist/index.html` directly after building. The single HTML file includes the art, controls, game logic, icons and font. Rebuild after editing the client. No Docker, database or external asset server is needed.

For live voice, copy `.env.example` to `.env.local` if needed, set the server-only `SARVAM_API_KEY` and restart. The direct HTML file always stays in offline mode. Read [voice setup and safeguards](VOICE.md) before enabling a shared preview. A local developer handoff, if present, is private and excluded from Git.

## Give directions

- Pick the driver language and press **Start ride**. Each direction is relative to the auto. The yellow route shows a suggestion.
- Choose **Play by voice** and allow the microphone. Say “College”, bargain with “no” or a price, then say “let’s go”, “राजू चलो” or “ठीक आहे, चला” to accept. The auto waits at the first junction. Say “straight” and then “left” at the turn. Say “replay” at results or “stop listening” to disconnect.
- Tap **Talk to Raju** during a ride to enable hands-free or choose **Record once** for a single direction. Tap again to send or wait eight seconds. Use the keyboard icon or Enter for text. With no credentials, text is parsed locally in English, Marathi, Hindi and common mixed phrases.
- Arrow keys or WASD steer at the next crossing. Down, S or “go back” cancels queued directions. Mid-block the auto returns to the previous crossing. Ask “Which way now?” for guidance. Space brakes and clears queued turns. Say “resume”, press Up or tap **Resume ride** to move to the next junction. At a closure, say “reroute” or tap **Take detour**. Escape pauses, M opens the map and V toggles the mic.
- Give several directions at once or explicitly ask to go to a landmark. Try “Seedha jao, phir left, then right” or “सरळ, डावीकडे, उजवीकडे”. A landmark follows a shortest legal path to that junction. After a direction, the auto cruises straight until a turn is needed. Name a landmark or finish with “stop” to hold at a specific crossing.
- Named destinations help new players. Calling individual turns earns up to 1,200 extra points. Each step away from the shortest legal route adds ₹5. Exceeding the budget or running out of time ends the ride. Local high scores contain only the mission, time and points.

| Ride | Route | Time | Budget | Example |
| --- | --- | --- | --- | --- |
| College ke liye late | Station → College | 3 min | ₹100 | Agree on a fare, then left when prompted |
| Market Madness | Society → Market | 4 min | ₹150 | Offer ₹100, accept the counter, then reroute at the baraat |
| Last Local | Mall → Station | 3 min | ₹200 | Negotiate before heading out and watch for traffic |

## Code map

- `src/world` generates isometric SVG blocks, road markings, passengers, stalls, the vehicle and moving traffic. The camera transforms a reusable city layer and updates the vehicle independently.
- `src/game` owns the 64-junction road graph, breadth-first routes, command validation, movement curves, events, dialogue, time and scoring. Events are scripted for repeatable demos. Background traffic yields visually. There is no rigid-body simulation.
- `src/main.js` coordinates input, animation, voice consent, pause and results. `src/ui.js` and `src/style.css` define the responsive interface. Language selection changes driver dialogue. The menus use English.
- `src/voice` provides local parsing and microphone controls. `api/voice.js` handles the public Sarvam APIs from Node. Only allowlisted commands reach the ride logic.
- `scripts/build.js` bundles the local game with esbuild. `scripts/server.js` serves the game, its audio worklet and voice endpoint.

## Verification and release

Run `npm test` for navigation, scoring, geometry, offline parsing, recording lifecycle and mocked provider checks. For browser QA, install Chromium with `npx playwright install chromium`, start the local server, then run `npm run test:browser` in a second terminal. It tests a complete first ride at 1366, 390 and 320 pixels wide with voice disabled. Review the images in `test-results` and test real device performance, touch, microphone permission, interrupted speech and audio playback separately.

The [roadmap](ROADMAP.md) tracks the remaining demo and submission work. For a private Vercel preview choose this repository as root, Node 22.x or newer, build with `npm run build` and serve `dist`. The Vercel handler is `api/voice.js`. Configure the server secret in the intended environment only. Protect the preview and add a shared spending or request limit before opening it to the public. Do not publish local configuration, personal data or the private brief.

## Credits

All streets, buildings, vehicles and characters are generated by project code. [DM Sans](DM-Sans-LICENSE) and [Lucide](Lucide-LICENSE) are bundled with their licenses. The concept draws on the small-scale city views of [Townscaper](https://oskarstalberg.com/Townscaper/), the driveable interface of [Bruno Simon’s site](https://bruno-simon.com/) and the procedural journeys of [Slow Roads](https://slowroads.io/).
