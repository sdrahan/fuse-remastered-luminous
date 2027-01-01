# Fuse · Luminous

An untimed, endless puzzle game. Drop pairs, connect at least three matching blocks along their sides, and use gravity to build chains. The first run uses the 2017 tutorial board. Play immediately in any column. Hints adapt to your controls and disappear by the second drop. Restarts begin empty.

| Input | Move | Rotate | Drop |
| --- | --- | --- | --- |
| Mouse | Aim over the board | Right-click | Click |
| Keyboard | ← → | ↑ | ↓ or Space |
| Touch | Slide sideways | Tap | Swipe down |

The buttons below the board work with any pointer. Dashed outlines show where the pair will land. An outline on the active block warns of overflow. A fusion may still save the turn.

Select the color chain to see scoring and watch an eclipse without affecting your run. The note toggles *Stillwater*, the original soundtrack. The speaker toggles game effects.

Select the **Fuse** title or press **L** to watch the lake. Tap anywhere or press **Esc** to return. Press **S** or select Settings to toggle music and effects separately, enlarge symbols with high contrast, reduce motion or still the lake. System reduced motion takes priority. Settings are saved locally.

Press **B** for a screen reader summary of the score, landing positions, next pair and each column from bottom to top.

At game over, replay the longest chain from that run. Higher points break ties. Starting a new game clears the recap.

Open **Best** to see personal records and replay your longest chain. The replay shows each wave’s points, then returns to your board. Records stay on this browser across restarts.

The first time you fuse a new color, the board and lake celebrate it. Select a discovered color under **Best** to hear its tone and see its base value. Discoveries stay in this browser’s local records. Replays and previews leave them untouched.

## Language

Settings → Language switches between Automatic, English and Deutsch without restarting a run. Automatic uses the first supported browser language and falls back to English. The choice stays on this device. Replay links use the viewer’s language.

## Share a cascade

Choose **Share this replay** to copy a link to the longest chain of the run at game over, or the all-time longest chain under **Best**. Anyone with the link can watch that drop and replay it. **Play game** returns them to their own save. If automatic copying is unavailable, select the displayed link and copy it manually.

The part after `#cascade=` contains the move. Keep it intact. No replay is uploaded. Links from localhost work only on the same device while the preview is available. A recipient on another device needs a reachable copy of the game at the linked address.

## Offline play

Open the production build once online. Check **How to play** for **Ready offline** and **Autosave on**. The first download includes the music and artwork. On supported browsers, choose **Install Fuse** in Help or use the browser’s home-screen option. Installation is optional.

Updates download in the background. When Help shows **Update ready on next launch**, close all Fuse tabs and app windows, then reopen the game.

Play in one tab at a time. If another tab changes your save, choose **Open latest game** to resume it. Fuse keeps a local recovery copy of the last settled turn when space permits. If autosave is unavailable, you can still play, but progress may be lost when you leave.

Return to the same address in the same browser profile. Clearing site data removes saves and records. Browser storage eviction may require reconnecting to refresh the offline copy.

## Local development

Use Node 22.20+ and npm. Run `npm ci`, then `npm run dev`. For the production preview, run `npm run build` then `npm run preview`. The worker runs only in production on localhost or HTTPS. Serve the build at the origin root. Development and preview ports have separate saves.

Run `npm test` for the standalone suite. With the trusted original checkout alongside this project, run `FUSE_SOURCE=../fuse npm test` to include a direct comparison with its board and scoring code.

See [project notes](NOTES.md) for rule details and verification.

## Deploy to [fusegame.app](https://fusegame.app/)

On a fresh checkout, run `npm ci`. Install the Cloudflare CLI with `npm install --global cf` (tested with 1.4.0) and sign in once with `cf auth login`.

- `./deploy.sh --dry-run` runs tests, builds the offline game and checks the Cloudflare package without publishing.
- `./deploy.sh` runs the same checks and publishes the local working copy, including uncommitted changes, to production.

Only the contents of `dist/` are deployed. The Worker name and custom domain are in `cloudflare.config.ts`. Cloudflare's zone redirect rule sends HTTP and www requests to the HTTPS root domain, preserving paths and queries.

## Web 1.0 and iOS reference

Run `npm run reference` and open the [local gallery](http://localhost:4188/lab.html). Each position replaces the test save on that port. The [iOS handoff](IOS_HANDOFF.md) includes screenshots, repeatable moves and engine expectations. Only the game goes into `dist/`.

Settings → Privacy explains local storage, shared moves and hosting. Fuse has no analytics, accounts, advertising or replay server. Cloudflare handles web requests for the public game.

## Asset sources

- The original Fuse game was created by the project owner in 2017. The lake illustration was generated for Luminous. Its three crops are in `public/dusk*.webp`. The tiles and symbols are drawn in `src/view.ts` and `src/style.css`. The sharing image uses the game itself, arranged by `scripts/card.html` at 1200 × 630.
- *Stillwater* is an original Sound instrumental prepared as a loop for Luminous. Effects are synthesized by `src/audio.ts`.
- Outfit is copyright 2021 The Outfit Project Authors. The web build bundles it through Fontsource with the [SIL Open Font License 1.1](public/Outfit-LICENSE.txt). Include the license when bundling the font on iOS.
