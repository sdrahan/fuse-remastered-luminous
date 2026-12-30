# Fuse · Luminous

An untimed, endless puzzle game. Drop pairs, connect at least three matching blocks along their sides, and use gravity to build chains. The first run uses the 2017 tutorial board. Restarts begin empty.

| Input | Move | Rotate | Drop |
| --- | --- | --- | --- |
| Mouse | Aim over the board | Right-click | Click |
| Keyboard | ← → | ↑ | ↓ or Space |
| Touch | Slide sideways | Tap | Swipe down |

The buttons below the board work with any pointer. Dashed outlines show where the pair will land. An outline on the active block warns of overflow. A fusion may still save the turn.

## Local development

Use Node 22.20+ and npm. Run `npm ci`, then `npm run dev`. For the production preview, run `npm run build` then `npx vite preview`. Saves are local to the browser and port.

Run `npm test` for the standalone suite. With the trusted original checkout alongside this project, run `FUSE_SOURCE=../fuse npm test` to include a direct comparison with its board and scoring code.

See [project notes](NOTES.md) for rule details and verification.

Select the color chain to see scoring and watch an eclipse without affecting your run. The note toggles *Stillwater*, the original soundtrack. The speaker toggles game effects.

Open **Best** to see personal records and replay your longest chain. The replay shows each wave’s points, then returns to your board. Records stay on this browser across restarts.
