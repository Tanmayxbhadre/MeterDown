# Voice control

## Private setup

Use Node 22.13 or later. Copy `.env.example` to `.env.local` only if the private file does not already exist. Set `SARVAM_API_KEY` there, restart the server with `npm start` and open the game on localhost. The server reads the key at runtime. On a hosted deployment set the same name as a server secret. Never prefix it with a client environment variable name. The offline HTML build works with local typed commands and does not use a microphone.

Visit `/api/voice` to check if a key is configured and see attempted calls by function. A positive status does not validate the credential or verify account credits. Confirm those in the Sarvam dashboard. Physical phones need a secure origin for microphone access.

## Interaction

Choose **Play by voice** at the station and enable the microphone once. After Raju speaks, say “Market”, offer a fare, give directions, say “pause”, “resume”, “map”, “back”, or “replay” on the results screen. Say “stop listening” or tap the active mic to disconnect. Recording stops on tab hide or after 45 seconds without a turn. Sharing still requires a tap.

Hands-free mode needs AudioWorklet support. The browser monitors level locally, retains a short lead-in and submits a turn after about 380 ms of quiet while driving or 700 ms elsewhere or eight seconds total. Background voices and loud sounds can trigger a turn. During driving, speaking interrupts playback and temporarily holds the auto while the game recognizes the instruction. A confirmed stop clears queued directions. Other commands release the temporary brake. The clock pauses during capture and transcription. A confirmed stop leaves the mission clock running. Echo cancellation works best with headphones. A new utterance cancels an unfinished request. Typing suspends speech detection. The ride picker matches code-mixed speech directly. Say College, Bazaar, Station or the corresponding number 1–3. Each ride opens with a quote. Say no repeatedly for lower quotes, offer a price, or say “go”, “ठीक आहे, चला” or “हाँ, चलो” to accept the displayed fare and start moving. Fare dialogue also supports Gujarati, Bengali and Tamil. Driving replies use English, Hindi or Marathi. All turns retain the original words. Short shared commands keep the previous language. Say “मराठीत बोल” or “हिंदी में बोलो” to switch explicitly. Replies follow Hindi, Marathi and English with English as the fallback. Test recognition in each intended language on real devices.

For a single turn during a ride, choose **Talk to Raju** and **Record once**. Choose **Enable hands-free** instead to reconnect continuous listening without losing the ride. Tap again to finish. A turn lasts up to eight seconds. Interrupting, pausing or hiding the page releases the microphone. Driver audio may require a prior user gesture. Text remains available if playback fails.

Example directions for the college ride include “Straight, left, right”, “मंदिर के बाद लेफ्ट फिर राइट” and “सरळ, डावीकडे, उजवीकडे”. At the start of the market ride try “भाई १०० में चलो” followed by “ठीक है”. Place names route to their junction. Unknown directions ask for clarification. Offline recognition is a small dictionary and cannot resolve all natural language.

## What crosses the network

- The client decodes the clip into 16 kHz mono audio. The server constructs a WAV with a bounded duration and sends it to [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) with automatic language detection, in code-mixed mode for every turn.
- For conversational turns, [Sarvam-105B Conversations](https://docs.sarvam.ai/api/token-factory/chat-completions) receives a typed instruction or transcript, language, landmark, destination, previous turn and fare. Single-token shortcuts use local parsing. The server requests a JSON reply and accepts only a short command list from the active phase. The game verifies each route and calculates all prices and scores independently.
- Driver captions sent for playback use [Bulbul v3](https://docs.sarvam.ai/api-reference/text-to-speech/convert), the shubh speaker and the selected language. The last 12 synthesized lines are cached in page memory. Player audio and transcripts are never written to disk by the app. Sarvam's own processing and retention terms apply to submitted data. Avoid personal information.

## Usage limits

Each STT, chat or TTS request counts separately. A full voice exchange can take three requests. The same-origin server accepts JSON up to 345,000 bytes, up to 8 seconds of audio, 300 characters of passenger text, 160 synthesized characters and 160 generated tokens per model call. Each upstream call has a 7.5-second timeout. Requests are not retried automatically. Provider faults return generic errors. Chat failures fall back to local commands.

The in-memory limit is 24 attempts per client in a minute and 240 attempts across one server instance per 24 hours. These are request counts. Actual billing varies with audio duration, characters and tokens. A restart or serverless cold start resets these counters, and multiple instances each have separate quotas. Before public access use shared rate limiting or a protected deployment, set a provider spending cap where available and monitor dashboard usage. Origin checks limit cross-site browser calls and do not authenticate users.

## Checks

Run `node --test tests/voice.test.js`. The tests mock all network calls and media inputs. Before the demo verify real microphone permissions, audio decoding, voice playback, language switching, interruption and account usage on each target browser with short synthetic directions.
