# Fuse · Luminous on iOS

The owner created Fuse in 2017. Use tag `v1.0.0` for the engine fixtures. For interface text and controls, use the current web checkout and its gallery. The original screenshots predate the shorter labels and audio switches. Keep both game repositories intact and build iOS separately. Read [Creative direction](CREATIVE_DIRECTION.md) before drawing the first block.

## Play the same move on both platforms

From the web checkout with Node 22.20+ installed, run

```sh
npm ci
FUSE_SOURCE=../fuse npm test
npm run reference
```

If the original checkout is absent, use `npm test`. Open [the local gallery](http://localhost:4188/lab.html). Pick a position and press ↓ once. Reload to reset and use Back to choose another. Each position replaces the test save on port 4188. Keep that origin for testing only. The gallery runs the built web game with a seeded save. Never ship the gallery or its save injection.

Start with these 390 × 844 captures. Match the simulator viewport and compare the board edges, pair spacing, glyphs, landing guides, lake horizon and control positions. Use the live game to compare timing. The water and stars naturally vary.

| Opening | Split landing | Eclipse setup | Game over |
| --- | --- | --- | --- |
| ![Opening](reference/opening.jpg) | ![Split](reference/split.jpg) | ![Eclipse](reference/eclipse.jpg) | ![Recap](reference/recap.jpg) |

1. Decode [turns.json](reference/turns.json) as an XCTest resource. For each of nine turns, apply `aim` to `before`. Compare `result.landed`, every wave’s groups, anchor IDs, gains, settled cells, cumulative score and ceiling, then the entire final game including seed and queue. Check all 22 entries in `rotations` against the split board. These are frozen expectations. The web tests check them independently of the gallery.
2. Add a debug-only position picker in the simulator using those same inputs. Run opening (+120), split (two impacts), simultaneous (+180), cascade (+60 then +240), rescue and overflow side by side. Record both at the same frame rate and compare first contact, merge and control return.
3. Watch first-black (+1,800), eclipse (+46,740 over four waves) and black-priority (+15,660). Compare discovery, sound, score and the surviving queue. Finish with Game over, replay the highlight and return to the recap.
4. Round-trip each supplied `link` through [cascade.ts](src/cascade.ts) and its Swift equivalent. Open the same move in both languages. Malformed links must fail safely. Viewing, replaying and leaving must preserve the recipient’s board, records and discoveries.

## Build in layers

I recommend a pure Swift engine with value types, SpriteKit for timed board and lake animation, SwiftUI for accessible controls and dialogs, and AVAudioEngine for sound. Keep logic independent of the scene and physics. The first deliverable should be a tested engine and the opening move running on a phone-sized simulator. Use the original assets and paths in this checkout.

### Rules that are easy to miss

- [engine.ts](src/engine.ts) uses six columns from left to right and seven rows from the bottom, indexed from zero. Overflow rows 7 and 8 participate in gravity. The first run starts with four Coral blocks and a scripted queue. Restarts begin empty.
- Preserve pair identity through rotation. IDs start at serial and serial + 1. Horizontal origins span 0…4, vertical 0…5. Rotate by adding one to x from horizontal or subtracting one clamped at zero from vertical. Each block falls independently.
- Scan visible cells bottom up, left first. Flood through matching orthogonal neighbors including overflow. Three or more fuse at the leftmost cell of the lowest occupied row of that group. Resolve every group in the wave before compacting columns. Check defeat only after the final wave.
- Sum the consumed blocks’ individual values from [10, 20, 30, 40, 50, 60, 70, 80, 300, 2500]. Multiply by the zero-based wave index plus two. A Black match overrides every other group, consumes the whole board and leaves one Black at its anchor. Reset the generation ceiling to one. Keep the queued pair.
- On survival promote the queue and draw twice. On defeat draw nothing. Use wrapping UInt32 arithmetic `seed = 1664525 &* seed &+ 1013904223` before each draw. Divide by 2³² as Double, multiply by the sum of the unlocked prefix of [65, 55, 34, 21, 13, 8, 5, 3, 2, 1] and floor the ticket.
- Commit the settled turn and records atomically before animation. Block repeat drops during resolution. Persist the actual generation ceiling and retain a recovery save. See [session.ts](src/session.ts), [records.ts](src/records.ts) and [main.ts](src/main.ts). The longest chain wins the highlight, with points breaking ties.

### Feel and presentation

- [view.ts](src/view.ts) holds the ten gradient palettes and symbol paths. [style.css](src/style.css) defines depth, glints, typography and responsive layout. Keep the preview legible over a full board. Discoveries use light and sound without floating unlock labels. Preserve the quiet lake view from the title.
- [movement.ts](src/movement.ts) defines the midpoint arc and accelerating falls. Slide for 98 ms, rotate for 155 ms. Fall for 132 ms × √cells, shortening by 4.5% per wave after the first up to 22.5%. Separate impacts when arrivals differ by at least 40 ms.
- Follow [gesture.ts](src/gesture.ts). A step is board width / 8. Tap tolerance is the smaller of 12 points and 30% of a step. Require downward travel greater than both 32 points and one step, and greater than 1.45 times horizontal travel since the last column change. Keep the buttons available.
- [landscape.ts](src/landscape.ts) switches lake crops at width/height ratios 0.68 and 1.35. Extend scenery beneath safe areas, keep play and controls inside them. Pause decorative work when hidden. Respect system Reduce Motion and the independent background switch.
- [audio.ts](src/audio.ts) supplies exact envelopes, pitches and pan. Loop the bundled Stillwater track at 0.39 times the music level. Keep effects separate. Duck music during the gathering light and preserve mute through recovery. Try a soft optional impact on landing and a restrained pulse at fusion. Avoid repeated vibration through long chains.
- Use [English](src/locales/en.ts) and [German](src/locales/de.ts) as copy references. Adapt browser-only instructions and privacy wording. Preserve the spoken board summary, accessible controls, larger symbols and local language preference. See [asset sources](README.md#asset-sources) for the font license.

## Before calling the port ready

Check small and large iPhones, landscape, safe areas, Dynamic Type and VoiceOver. Play rapidly on hardware. Check interrupted gestures, accidental second drops, audio interruptions, silent mode, haptics, and battery use during a long idle lake view. Background or kill the app mid-cascade, relaunch offline and verify the turn counted exactly once. Share a move to the web and verify the recipient can resume their own game. Keep saves local and omit accounts, telemetry and monetization for this phase.
