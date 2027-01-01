# Music

Tracks supplied by the producer. The files are kept exactly as delivered. `MUSIC` in `index.js` holds their loop points and levels.

| File | Title | Heard in | Loops between |
| --- | --- | --- | --- |
| `main-menu.mp3` | Golden Sunrise | Title screen | 6.60 s and 71.46 s |
| `daytime.mp3` | Sunlit Drift | The field and the barn, day and night | 8.20 s and 206.82 s |
| `rain.mp3` | Rainy Dub | Outdoor rain | 14.72 s and 142.72 s |
| `frost.mp3` | Frosty Dub | Outdoor frost, and the snow that falls with it | 34.06 s and 140.73 s |
| `in-game-menus.mp3` | Genome Sequence | Strain selection, strain collection, Genetics Lab, Farm Store and Harvest Market | 39.96 s and 231.96 s |

No track stands in for another. If one cannot be loaded or decoded, the music before it fades out and the ambience and sounds carry on, with the quiet field on the title and strain screens. The game asks for the file again every minute while it is wanted.

`menu.mp3` and `gameplay.mp3`, in the game's main folder, are the old soundtrack. The game no longer uses them and they are not in the offline pack.

## Adding or replacing a track

1. Put the MP3 here and set its `file`, `loop` and `gain` in `MUSIC`.
2. Pick loop points on matching bar lines, at least 0.08 seconds from the start, before any closing fade. The game blends the join.
3. Run `node tools/build-pack.mjs`, so that it is kept offline.
