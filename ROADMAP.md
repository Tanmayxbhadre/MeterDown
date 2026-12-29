# Development plan • 25–29 December 2026 • IST

1. Dec 25 — isolated repository, playable isometric streets, auto, controls, camera. Check legibility and movement on desktop and mobile.
2. Dec 26 — connect short speech turns, structured directions and driver voice. Verify with real Marathi, Hindi and English input.
3. Dec 27 — complete three timed rides, bargaining, reroutes, scoring and replay. Keep a local fallback.
4. Dec 28 — profile Android, test interruption and failure cases, audit API limits, prepare private deployment preview.
5. Dec 29 — after authorization, publish source and production build, record the 30-second demo, verify links and submit before Dec 30 00:00 IST.

See README for current functionality and outstanding checks.

## Pre-release local checkpoint (historical)

- Done — offline client, original 2.5D artwork, 64 junctions with continuous straight driving, smooth follow, three missions, bargaining, scripted closures, local scores and route recap. Playable with keyboard, touch or typed instructions.
- Done — optional Sarvam adapter and microphone consent flow. Tested with mocked upstream data. No live credits used.
- Passed — clean install, production build, Node test suite, a simulated run of the built client through all three missions, and visual review of SVG scenes at 1366×768 and 390×844.
- Pending — browser layout, real-device frame rate, physical microphone and live speech round trip. The build environment rejected listening on localhost and browser launch. Run the browser suite on a host with loopback access and Chromium. Check the speaker toggle and permissions on Android and desktop. Separate street sound effects are absent.
- Pending — shared quota for public preview, permission for publishing, official rule and deadline recheck, demo recording and submission. No remote work has been published.

## Published demo reference

The public demo and recorded replay are linked from the README. The release commit
`7724be5332bcb412057c7169716fbd1b4b1a1230` is the recorded production-build
reference; later regression tests and documentation do not change the submitted
gameplay. Keep any new release separate from the submission reference until
real-device QA is complete.

### Before changing or redeploying voice control

- Run `npm test` and `npm run build` without a real provider key.
- On a physical phone over HTTPS, test permission denied, a short direction,
  an interrupted turn, and stopping listening. Check typed controls still work.
- Confirm the production voice-status response contains no credentials;
  configured status alone is not proof that speech services are working.
- Monitor actual provider credits and shared limits before inviting players
  to a public voice demo. Do not record private conversations for QA.
