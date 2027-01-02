# Music

Tracks supplied by the producer. The files are kept exactly as delivered. `MUSIC` in `index.js` holds their loop points and levels.

| File | Title | Heard in | Loops between |
| --- | --- | --- | --- |
| `main-menu.mp3` | Golden Sunrise | Title screen | 6.60 s and 71.46 s |
| `daytime.mp3` | Sunlit Drift | The field and the barn, day and night | 8.20 s and 206.82 s |
| `rain.mp3` | Rainy Dub | Outdoor rain | 14.72 s and 142.72 s |
| `frost.mp3` | Frosty Dub | Outdoor frost, and the snow that falls with it | 34.06 s and 140.73 s |
| `in-game-menus.mp3` | Genome Sequence | Strain selection, strain collection, Genetics Lab, Farm Store and Harvest Market | 39.96 s and 231.96 s |

## Story scenes

These are in `story/`. Each scene has a cue id in `STORY_TALKS`, and `MUSIC` has an entry by the same name.

| File | Title | Scene | Cue | Loops between |
| --- | --- | --- | --- | --- |
| `scene-prologue.mp3` | Gentle Earth | The prologue | `score-prologue` | 2.08 s and 26.07 s |
| `scene-first-shift.mp3` | Morning Table | The first shift | `score-first-shift` | 1.24 s and 28.68 s |
| `scene-half-price.mp3` | Smokeshop Counter | Marty's half-price carton | `score-clue-carton` | 5.37 s and 30.97 s |
| `scene-nina-fridays.mp3` | Cold Storage | Nina's Friday van | `score-clue-nina` | 2.90 s and 32.42 s |
| `scene-trent-arithmetic.mp3` | Cost Deficit | Trent's arithmetic | `score-clue-trent` | 1.47 s and 21.10 s |
| `scene-third-wave.mp3` | Rival Ledger | The Third Wave warehouse | `score-warehouse` | 3.31 s and 32.11 s |
| `scene-back-at-gate.mp3` | Return To Earl's | The town comes back | `score-comeback` | 6.01 s and 27.34 s |
| `scene-meteor-night.mp3` | Night Walk | The meteor falls | `score-meteor-night` | 13.08 s and 37.07 s |
| `scene-meteor-night.mp3` | Night Walk | The purple sprout | `score-meteor-sprout` | 13.08 s and 37.07 s |
| `scene-gray-dossier.mp3` | Twilight Dossier | Mrs. Gray | `score-mrs-gray` | 1.23 s and 31.23 s |
| `scene-epilogue.mp3` | Homecoming Relief | The epilogue | `score-epilogue` | 7.88 s and 33.14 s |

There are ten tracks for eleven scenes, so the two about the meteor share one.

A score plays from its start when its scene opens, and on through every card and answer. It repeats its loop for as long as the player reads. When the scene closes, the track that was playing before it goes on from where it was. If a score cannot be loaded, or music is off, the scene keeps the ambience of the place it opened over.

## When a track is missing

No track stands in for another. If one cannot be loaded or decoded, the music before it fades out and the ambience and sounds carry on, with the quiet field on the title and strain screens. The game asks for the file again every minute while it is wanted.

`menu.mp3` and `gameplay.mp3`, in the game's main folder, are the old soundtrack. The game no longer uses them and they are not in the offline pack.

## Adding or replacing a track

1. Put the MP3 here, or in `story/` for a scene, and set its `file`, `loop` and `gain` in `MUSIC`.
2. Pick loop points on matching bar lines, at least 0.08 seconds from the start, before any closing fade. The game blends the join. Where the two sides are alike but not the same, give a `blend` in seconds, no longer than the music before the first point.
3. Run `node tools/build-pack.mjs`, so that it is kept offline.
