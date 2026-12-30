# Game sounds

Every clip here was made for this game by `make-clips.py`, from noise and sine waves. No recordings, samples or third-party sounds are used, so there is nothing to license or credit.

| Clip | Heard when |
| --- | --- |
| `rain.mp3` (loop) | Rain is falling outdoors, louder in heavier rain |
| `blizzard.mp3` (loop) | Snow is falling thickly outdoors |
| `field.mp3` (loop) | Outdoors in clear or cloudy weather: a breeze and distant birds |
| `songbirds.mp3` | Dawn over an outdoor field: two small birds |
| `dove.mp3` | Dawn: a mourning dove's coo |
| `grass.mp3` | Dawn: a breath of wind through the grass |
| `rooster.mp3` | Dawn, rarely: a rooster on a farm over the hill |
| `ice.mp3` | A frost begins |
| `water.mp3` | A plant is watered or fed |
| `spray.mp3` | A plant is sprayed for pests |
| `snip.mp3` | A harvest |
| `sale.mp3` | A sale |
| `achievement.mp3` | An achievement is earned |
| `reject.mp3` | An action is refused |
| `click.mp3` | A button is pressed and nothing else is heard for it |
| `notice.mp3` | A message appears that has no sound of its own |

## Dawn sounds

A sunrise has at most one of the four, and often none. The odds and rests are in `DAWN_CUES` in `index.js`. After any of them the next two sunrises are quiet, the same one is never heard twice in a row, and the rooster then rests for twelve. Snow, heavy rain and important messages keep the morning quiet. They follow the ambience volume, and turning Sounds off silences them.

## Changing a sound

1. Edit its function in `make-clips.py` and run `python3 make-clips.py`, or add names to write only those. It needs numpy and ffmpeg. Or replace the MP3 with your own, and record its source and license here.
2. Set its balance in `CUES`, `DAWN_CUES` or `LOOPS` in `index.js`.

Loops repeat 0.25 seconds of themselves at each end, because MP3 adds silence there. The game loops inside that margin. A replacement loop needs the same margin and its length in `LOOPS`.

`menu.mp3` and `gameplay.mp3`, in the game's main folder, are music and are not covered here.
