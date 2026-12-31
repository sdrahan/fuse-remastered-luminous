# Milestone 1 · Playable slice

- TypeScript and Vite. The pure turn engine in src/engine.ts takes a seeded game and an aim. It returns landing cells, simultaneous merge waves and the settled game. src/main.ts saves that game before animating, so a reload mid-turn cannot double-score. The save includes the seed, unlocked tier, pair orientation, best and sound preference under fuse.luminous.v1.
- src/view.ts uses CSS, inline SVG and Web Animations for resolution-independent pieces. The generated twilight illustration is compressed as public/dusk.webp. Outfit is bundled locally under the SIL OFL. Web Audio provides short effects and loops the self-hosted soundtrack. No external runtime services.
- The reference is src/gamefield.js in the original Fuse checkout. Search starts bottom row first, left to right. Flood fill can reach two overflow rows. All groups resolve before gravity. Check defeat only after the last cascade.
- A black match takes the whole board, scores each constituent tier, leaves one black at the anchor and resets the generation ceiling to one. The queued pair survives. Saving the ceiling explicitly avoids the original reload bug that treated the leftover black as a tier-ten unlock.
- ScoreCalculator increments the one-based wave depth a second time. The opening six reds award 120, verified on Coolmath Games. Floating gains show the actual award here. Multipliers continue linearly beyond 10 instead of returning NaN when the original lookup runs out.
- The optional comparison ran 200 deterministic games (5,430 turns), comparing visible board, depth, score, loss and unlocks. It feeds identical pairs to both implementations. Separate fixtures cover weight boundaries, rotation, black and overflow.
- Browser checks included keyboard and mouse play, reload, overflow, restart, phone-sized buttons, portrait and landscape layouts. Gesture interpretation is unit tested. Next playtest on physical iOS and Android devices, especially swipe thresholds, safe areas and audio interruptions. Native packaging remains future work.

## Milestone 2 · Stillwater and Eclipse

- Stillwater is an original Sound instrumental trimmed to a 92.5-second loop. The MP3 loads on interaction. Music and effects have separate gains, pause in hidden tabs and inherit the old sound choice when migrating a save.
- Each fusion plays a tier-specific glass tone. Discoveries and cascades light nearby cells. A black clear dims the landscape, gathers the board into one spark and restores the scene. Reduced motion skips the extended sequence.
- Select the color chain to see base values and play a four-wave eclipse demonstration. The fixture in src/eclipse.ts resolves through the ordinary engine. Only the view receives its temporary board. Test by rotating before playback, watching the preview, and reloading to confirm the same orientation and score.

## Milestone 3 · Personal records

- src/records.ts tracks best drop, fusion and eclipse counts, highest tier reached, and one replay per browser origin. Earlier saves supply best score and known colors. Counters start with this update.
- A chain is ranked by wave count, then total points. Simultaneous groups count separately as fusions. Only live drops advance records. The replay stores a single pre-drop game and aim and runs the same engine as live play. Rule changes in future versions may require replay migration.
- Verified reload, rotation restoration, game over, replay and restart in an isolated browser save. A two-wave replay awarded 60 and 300 in sequence, restored the run and left counters unchanged.

## Milestone 4 · Offline play

- After Vite, scripts/offline.mjs generates dist/sw.js with a content revision and integrity checks for each bundled asset. One batch installs the game, icons, fonts, landscape and music. Activation removes only older Fuse caches. Saves stay in localStorage. Milestone 11 supersedes the original network-first navigation policy.
- Home-screen icon source is scripts/icon.svg. The checked-in PNGs were rendered at 180, 192 and 512 px with resvg. No new runtime or build dependency.
- Browser check on an isolated preview port: wait for Ready offline, score a fusion and rotate. Stop the server, reload, replay, drop again, close and reopen. Repeat after changing the build and reconnecting. Verified on desktop and checked the Help layout at 320 × 568. Physical home-screen installation and standalone phone audio still need device testing.

## Milestone 5 · Living landscape

- src/landscape.ts anchors light to three paintings. The portrait and square WebPs were generated to match the wide scene. Keep the shoreline, moon and bank coordinates in sync when replacing artwork. The canvas limits resolution and frame rate, stops in hidden tabs and honors reduced motion. The optional switch uses fuse.luminous.motion.
- Discoveries and cascades tint the sky and reflections using the highest resulting tier in each wave. Eclipse returns in cool green. The scenery has its own randomness. Watching the lake makes the board inert and leaves the run untouched.
- Browser checks covered the opening fusion, eclipse preview, wide, square and phone layouts, the motion preference after reload and keyboard return. Check power use and smoothness on physical phones.
- Keep web play local and tracking-free. Defer monetization and native work. Once we agree the web game is complete, prepare an iOS agent handoff covering engine parity fixtures, saves, touch, audio lifecycle, accessibility and device tests.

## Milestone 6 · Run recap

- Game over now highlights the longest chain of this run, with points breaking ties. The strip shows the highest resulting color in each of the last five waves. Replay plays the whole turn. The separate lifetime highlight survives Play again.
- The optional run field in fuse.luminous.v1 stores the starting best and run statistics before animations. Legacy saves with points show known color progress in place of incomplete fusion totals. Their replay can only cover drops made since the update.
- Browser check on an isolated save reached 1,330 points, 10 fusions and a two-wave +390 replay. Verified reload, lake, records, returning from replay, Play again and 320 × 568 layout.

## Milestone 7 · Shareable cascades

- src/cascade.ts encodes #cascade=1. followed by 49 hex digits and two check digits. The fields are active pair, queued pair, unlocked tier, column, rotation and 42 cells from bottom left in row order. No seed, identifiers, score history or preferences. The check catches copying errors. Anyone can construct a move, so shared results never count toward records.
- Decode validates length, syntax, placement, gravity and a settled board. The ordinary engine calculates all waves and points from a zero baseline. Keep the fixed Eclipse link in test/cascade.test.ts playable across changes. Version the fragment if the rules or format change.
- The viewer disables live inputs and saving. Open game removes the fragment and reloads the latest local save. In-browser checks covered two different two-wave links from records and game over, a concurrent change to the live pair, an incomplete link, 320 × 568 layouts and the production Eclipse invitation. Physical-device clipboard behavior remains to be checked.

## Milestone 8 · First encounter

- A new save starts with a brief, interruptible entrance and guidance in the upper three empty rows. All 22 legal openings on the original board fuse four or six coral blocks. The diagram reflects the actual group and suggests rotation only if the player has yet to try it. Rotation or a second drop clears the hints.
- The optional intro field advances before animations. A restart skips the lessons and leaves the first live cascade celebration pending. The second wave shows its 3× multiplier once. Existing saves without intro, previews and shared links stay outside onboarding.
- For a fresh playtest use a new preview port or browser profile. Leave existing saves intact. Verified a rotated 80-point drop, a 120-point opening, replay and reload between moves, and a first cascade reaching 440 points at 320 × 568. Touch wording is unit tested. Physical-device touch and reduced-motion checks remain.

## Milestone 9 · Color discoveries

- Only live drops compare merge results against the pre-turn records.highest. Each new tier gets one leading tile, even for simultaneous matches. Save the new record before animating. Existing records, restarts and the Eclipse reset preserve the lifetime high. No new save field.
- Discoveries scale the board ripple, glass arpeggio, sky and lake response by tier. The first Pink-to-Black fusion gathers light around one tile and dips the soundtrack through a separate gain stage. Three matching Blacks still trigger the distinct Eclipse sequence. Reduced motion skips the extended visuals. Personal records lets players select discovered colors to inspect the points and sample the tone.
- Browser checks included Orange across reload and restart, staged Violet and Black, a replay of Black, and keyboard and small-screen collection checks. To recreate the rare board in an isolated test build, use columns [3,1,6], [1,2,4,5], [2,5,t], [4,3,t], [1,4,2,7], [6,2,3] from bottom to top, pair [t,1], next [2,4], unlocked t and center aim. Use t=7 for Violet or t=9 for Black. The temporary preview is separate from the shipped app. Check sound balance on physical devices.

## Milestone 10 · Movement and accessibility

- The engine is unchanged. The view animates turns around the pair midpoint and samples visible positions before an interrupted turn or drop. Fall duration follows the square root of distance. Separate impacts sound when arrivals differ by at least 40 ms. Cascade timing accelerates through wave six.
- Touch distinguishes taps, canceled drags and deliberate downward flicks. Regression tests cover diagonal aiming, upward recoil, slide-to-drop, wall turns and uneven landings.
- Settings (S) remembers music and effects levels with existing mute flags. High contrast and reduced motion use fuse.luminous.display. System reduced motion takes priority and preserves the lake preference. B requests a full board summary. Aiming updates landing positions and clears old summaries.
- Checked keyboard controls, settings persistence, Eclipse preview and compact layouts in the browser. Follow up with physical touch, audio balance and VoiceOver testing.

## Milestone 11 · Technical hardening

- src/session.ts validates settled boards, including two overflow cells at game over and the surviving black after Eclipse. It repairs optional fields independently and recomputes highlight results. The primary key remains fuse.luminous.v1. A best-effort .backup copy follows settled turns. Missing primary data means a fresh start. An unreadable board falls back to the checkpoint or a fresh board with any readable records.
- Compare the last read value before saving and watch storage and pageshow events. Stale tabs ask to reload. This guards against normal tab switching. Local storage provides no atomic lock for simultaneous writes. Shared replays remain read-only. Cancel pointer gestures on blur, resize or visibility changes.
- Serve cached HTML and assets together. A complete replacement waits for old windows to close before activation. Help reports pending updates. Keep the same origin when upgrading.
- Verified on an isolated production preview. Reloaded mid-drop at 120, checked stale-tab protection, stopped the server, played and reopened records offline, then restarted with another build. The waiting update activated after closing the tab. Aim and score survived, the next fusion reached 280 and reloading kept 280. Tests cover damage, quota errors, blocked storage, Eclipse and 100 seeded runs round-tripped after every turn. Physical mobile suspend and installed app updates remain device checks.

## English and German

- Edit the in-game copy in src/locales/en.ts and src/locales/de.ts. Keep the keys and tier order aligned. The tips and control descriptions use trusted HTML. Fuse · Luminous and Stillwater retain their names.
- src/i18n.ts handles language selection, labels and number formatting. The separate fuse.luminous.language preference accepts auto, en or de. No change to saves, replay encoding or the engine.
- Browser checks covered live switching, persistence, the opening fusion, screen reader text, Help, records, color values and settings at 320 × 568 and 568 × 320. Recheck these layouts after playtest edits.

# Milestone 12 · Web 1.0.0

- English and German copy, Settings → Privacy, sharing artwork and metadata. Capped upward recoil after a diagonal slide so it cannot commit a drop on return.
- [iOS handoff](IOS_HANDOFF.md) and local reference gallery with nine turns, 22 rotation cases, replay links and a seeded recap. The frozen JSON is checked by tests. Regenerate only for an intentional reference change with `node --experimental-strip-types scripts/reference.mjs --export`.
- All 57 tests passed including 5,430 original-game turns. Production packaging dry run passed. Browser checks included rapid input, small dialogs, replay return, staged update and an offline mid-drop reload at +120. Audio was auditioned via an approximate offline mix after live capture timed out. Physical device installation, gestures and audio interruptions still need a hardware pass.
