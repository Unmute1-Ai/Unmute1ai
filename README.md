# Unmute1AI

**Making every signal accessible to all.**

We build accessibility-first AI for human communication, assistive experiences, and accountable agent actions. Our work connects accessible interfaces with model orchestration, explicit authorization, and recovery tooling.

[Portfolio](https://github.com/Unmute1-Ai/Unmute1ai#readme) · [Engineering](https://github.com/Unmute1-Ai/U1Ai#readme) · [Security evidence](https://github.com/Unmute1-Ai/glass-box#readme)

## Visual walkthrough

The app in this repository is the **Holiday Conversation** app (see [below](#holiday-conversation-app-this-repo)). These are real screenshots of it running locally.

![First screen: language bar, empty conversation with a Try a sample button, the fingerspelling strip, and the composer](docs/walkthrough/01-first-screen.png)

First screen: choose From/To languages, then type, tap the mic, or try a sample.

![An English message typed into the composer, ready to send](docs/walkthrough/02-compose-message.png)

Type a message (Enter or Send); the mic button starts voice dictation in Chrome and Edge.

![The message translated live to Spanish while the fingerspelling strip shows the handshape for Z](docs/walkthrough/03-translated-and-fingerspelled.png)

The message is translated live (English to Spanish) and fingerspelled letter by letter; each message can also be read aloud.

![Languages swapped to Spanish to English, with a Spanish message translated to English](docs/walkthrough/04-swap-to-spanish.png)

Swap the language pair with one tap so both sides of the conversation can reply.

![Translation failed: the original text stays visible with a friendly error and a Retry button](docs/walkthrough/05-translation-fallback.png)

When the translation services can't be reached (blocked in the browser for this screenshot), the original stays visible with a friendly notice and Retry.

![After Retry, the same message is translated to Spanish](docs/walkthrough/06-retry-translation.png)

With the connection back, Retry re-runs only the translation.

![Mobile layout at 390 by 844 with two Spanish messages translated to English and fingerspelling in progress](docs/walkthrough/07-mobile.png)

Mobile layout (390x844): the same conversation, read-aloud, and fingerspelling controls.

_Captured 2026-12-28 from a local production build (`npm ci && npm run build && npx next start -p 5280`) with headless Microsoft Edge via Playwright at 1280x800 (mobile at 390x844). Translations are live results from the keyless MyMemory service, so wording can vary between runs._

## Explore the work

| Project | Focus | Repository contents |
| --- | --- | --- |
| [U1AI / AEGIS-Q](https://github.com/Unmute1-Ai/U1Ai) | Edge security and embodied AI architecture | Python reference scaffold and design documentation |
| [Glass Box](https://github.com/Unmute1-Ai/glass-box) | Evidence for agent authority controls | Versioned benchmark and evaluator packages |
| [AnnealMesh](https://github.com/Unmute1-Ai/annealmesh) | Multi-model candidate generation and ranking | Python package, web interface, and speech clients |
| [Phoenyx Ignis](https://github.com/Unmute1-Ai/phoenyx-ignis) | Policy-guided system recovery | Alpine tooling, Python implementation, and tests |
| [Myelin](https://github.com/Unmute1-Ai/myelin) | Foundation for assistive applications | TypeScript API workspace and UI sandbox |
| [EMS Guardian](https://github.com/Unmute1-Ai/EMS-Guardian-) | Accessible field-assistance workflows | React application and deployment configuration |
| [SIGNAL-AV](https://github.com/Unmute1-Ai/signal-Av) | Accessible intent for vehicle interfaces | Architecture documentation |
| [Clinical Sign](https://github.com/Unmute1-Ai/Clinical-Sign) | Accessible patient-provider communication | Product documentation |
| [U1 Core](https://github.com/Unmute1-Ai/Core) | Relationships between platform components | Architecture index |
| [SAGE ASL](https://github.com/Unmute1-Ai/SAGEasl) | Edge cognition integration research | Fork of upstream SAGE with U1 integration notes |

**Additional development tracks:** OmniSign and Telehealth are access-restricted application repositories. Pocket AI and OpenNet AI are access-restricted incubators. Repository access does not indicate deployment availability.

## How the projects fit together

- **Communication:** OmniSign, SIGNAL-AV, and domain interfaces explore ways to express intent through sign, gesture, text, and speech.
- **Assistive applications:** Myelin provides a workspace for API and interface development.
- **Reasoning:** AnnealMesh generates and ranks candidate responses; SAGE integration explores edge cognition.
- **Authority and evidence:** Sentinel is the authorization design; Glass Box publishes scoped evaluation evidence.
- **Recovery:** Phoenyx Ignis implements a policy-guided recovery environment.

These are distinct repositories at different stages. The portfolio is not yet a single integrated, deployed product.

## For partners and contributors

Read the [contribution guide](CONTRIBUTING.md), then start with the project closest to your use case. Its README explains the checked-in implementation, setup path, and remaining validation work. For technical discussion, use that project's Issues tab where enabled.

Useful collaboration areas include Deaf and hard-of-hearing user research, neurodivergent interface design, assistive-technology testing, edge deployment, and independent security evaluation.

## Holiday Conversation app (this repo)

This repository also hosts the **Holiday Conversation** app — a standalone Next.js surface where you type or speak, hear messages read aloud, watch ASL fingerspelling animate letter by letter, and translate English ↔ Spanish live. Translation failures degrade gracefully: the original text stays visible, a friendly message explains what happened, and a Retry button re-runs only the translation. Fingerspelling shows letter signs — it is explicitly **not** ASL interpretation.

### Run and build

```bash
npm install
npm run dev        # local development on http://localhost:3000
npm test           # Vitest unit suite (translation chain, fingerspelling timeline)
npm run build      # production build (strict TypeScript, lint clean)
```

### Project structure

- `app/` — root layout, page, and Tailwind theme tokens
- `components/` — `Conversation` (state owner), `ChatList`, `MessageBubble`, `Composer`, `MicButton`, `LanguageBar`, `FingerspellView`, `TranslationNotice`
- `lib/` — `translate.ts` (MyMemory → LibreTranslate → cache, typed failures), `speech.ts`, `recognition.ts`, `fingerspell.ts` (letter timeline), `types.ts`
- `public/hands/` — 26 original SVG manual-alphabet handshapes (regenerate with `npm run generate:hands`)
- `test/` — Vitest unit tests
- `netlify.toml`, `netlify/functions/translate.ts` — Netlify deployment and the optional CORS escape-hatch proxy

### Netlify deployment

`netlify.toml` pins `@netlify/plugin-nextjs`; the build command is `npm run build`. No environment variables are required — translation is keyless by design. A deploy preview on a PR is the end-to-end check. If MyMemory blocks browser-origin (CORS) calls, `netlify/functions/translate.ts` is the ready-made serverless proxy; only `lib/translate.ts` would change.

### Browser support

Voice input (speech recognition) is only implemented by Chromium browsers (Chrome, Edge); there the mic button starts live dictation. In Safari and Firefox the composer shows a one-line notice instead of a dead button — typing, read-aloud, fingerspelling, and translation all still work everywhere.

## Evidence and status

Source availability, a successful build, and production validation are separate milestones. Benchmark results apply to their documented version and test conditions. Product concepts and hardware integration targets are labeled as such.

This repository is the portfolio landing page. For implementation work, start with [U1AI](https://github.com/Unmute1-Ai/U1Ai) or a project above.

---

**Accessibility first. Explicit authority. Reproducible evidence.**
