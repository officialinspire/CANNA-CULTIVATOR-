# Game sounds

Every clip here was made for this game by `make-clips.py`, from noise and sine waves. No recordings, samples or third-party sounds are used, so there is nothing to license or credit.

| Clip | Heard when |
| --- | --- |
| `rain.mp3` (loop) | Rain is falling outdoors, louder in heavier rain |
| `blizzard.mp3` (loop) | Snow is falling thickly outdoors |
| `field.mp3` (loop) | Outdoors in clear or cloudy weather: a breeze and distant birds |
| `fan.mp3` (loop) | Indoors: the barn's ventilation fan, very low |
| `songbirds.mp3` | Dawn over an outdoor field: two small birds |
| `dove.mp3` | Dawn: a mourning dove's coo |
| `grass.mp3` | Dawn: a breath of wind through the grass |
| `rooster.mp3` | Dawn, rarely: a rooster on a farm over the hill |
| `paws.mp3` | Indoors, now and then: the barn cat trots after the mouse |
| `rustle.mp3` | Indoors: the mouse comes out |
| `chirp.mp3` | Indoors: the cat notices it |
| `purr.mp3` | Indoors: the cat settles down for a nap |
| `carton.mp3` | Story: Marty pushes the half-price box across his counter, and the boxes are turned round in the warehouse |
| `vent.mp3` (loop) | Story: inside the Third Wave warehouse, a big wall fan |
| `crickets.mp3` (loop) | Story: the cow pasture at night, until the cow looks up |
| `impact.mp3` | Story: the meteor comes down past the fence |
| `gravel.mp3` | Story: Mrs. Gray's wagon rolls to a stop in the lane, and leaves it in the epilogue |
| `cardoor.mp3` | Story: its door is shut |
| `dossier.mp3` | Story: her folder lands on the table |
| `ice.mp3` | A frost begins |
| `water.mp3` | A plant is watered by hand: a soft pour, then a few drops on soil |
| `scoop.mp3` | A plant is fed N by hand: one soft scoop |
| `granules.mp3` | A plant is fed P by hand: dry granules shaken out |
| `mix.mp3` | A plant is fed K by hand: two quick turns of a liquid mix |
| `spray.mp3` | A plant is sprayed for pests: a crisp trigger, then a fine mist |
| `fill.mp3` | The barn's reservoir is refilled: water in a hollow tank, its note climbing |
| `snip.mp3` | A harvest |
| `sale.mp3` | Money comes in, from a sale or the last of a buyer's job: cha-ching, a till and its coins |
| `contract.mp3` | There is work that was not there before: a phone buzzes softly twice on a wooden table |
| `achievement.mp3` | An achievement is earned: a warm, low chime |
| `reject.mp3` | An action is refused |
| `click.mp3` | An ordinary button: a dry tap on wood |
| `tab.mp3` | A tab, page, card part or panel is turned: a light tick |
| `close.mp3` | Back, Cancel, Resume, or a message put away: a muted, falling thud |
| `confirm.mp3` | Something important went through: a latch lifts and drops home |
| `lab.mp3` | The Genetics Lab is opened, or a parent or recipe chosen there: two filtered synthesizer blips, C and E |
| `notice.mp3` | A message appears that has no sound of its own |

## Button sounds

One press makes one sound, chosen when its action is over. In order:

1. The action's own sound: `water`, `scoop`, `granules`, `mix`, `spray`, `fill`, `snip`, `sale`, `achievement`, `contract` or `reject`.
2. `confirm`: a purchase, a planted seed, a new game, a saved game, or going ahead in a dialog.
3. `notice`, if the action showed a message.
4. `click`, `tab`, `close` or `lab`, by what the control means. Give it to `playButtonSFX` in the control's action.

Moving the focus or the pointer is silent. The five button sounds are quieter than the action sounds, `tab` most of all.

## News

`achievement` and `contract` wait for what came before them: 0.8 seconds after a payout, 1.1 after the chime, 0.3 after most others. Several at once are heard once. What is still waiting when the player leaves the page is dropped. So a sale that earns an achievement is cha-ching, then the chime.

`contract` plays when an order opens in the Harvest Market, when a buyer is met and has a job to give, and when a buyer can be asked again. The game remembers each one until the page is closed, so looking at it again is silent, and so is everything already there when a game starts or loads. Work that turns up during a scene, a dialog or a pause is heard afterwards.

## Care sounds

The three feeds, `water`, `spray` and `fill` play once, after the action has worked. A refused action plays only `reject`. Watering and feeding by the reservoir and drip feed are silent. Care comes in quick taps, so only one of them is heard at a time, a new one takes over from the last, and one within 0.7 seconds of another is 30% softer. In `CUES` they are set a little under the music.

## Dawn sounds

A sunrise has at most one of the four, and often none. The odds and rests are in `DAWN_CUES` in `index.js`. After any of them the next two sunrises are quiet, the same one is never heard twice in a row, and the rooster then rests for twelve. Snow, heavy rain and important messages keep the morning quiet. They follow the ambience volume, and turning Sounds off silences them.

## Barn sounds

The cat and the mouse are heard one sound at a time, at least five seconds apart, and never just after a button or care sound. If one of those plays, the barn sound steps back. They follow the ambience volume, turning Sounds off silences them, and they stop when the game is paused, covered or in the background. Levels are in `BARN_CUES`.

## Scene sounds

A card in `SCENES` can carry three things. `beats` lists sounds and the milliseconds after the card turns at which each is heard. `bed` names a loop that goes on for as long as the cards in a row ask for it. `hold` keeps the picture alone for that many milliseconds before the words; pressing Next meanwhile brings them up at once.

They follow the Sounds switch and volume, and sit under the score. Turning the card drops what had not been heard yet, and Skip, Close, the last card or leaving the page also stops what is sounding. Levels are in `SCENE_SOUNDS`.

## Changing a sound

1. Edit its function in `make-clips.py` and run `python3 make-clips.py`, or add names to write only those. It needs numpy and ffmpeg. Or replace the MP3 with your own, and record its source and license here.
2. Set its balance in `CUES`, `DAWN_CUES`, `BARN_CUES`, `SCENE_SOUNDS` or `LOOPS` in `index.js`.

Loops repeat 0.25 seconds of themselves at each end, because MP3 adds silence there. The game loops inside that margin. A replacement loop needs the same margin and its length in `LOOPS`.

`menu.mp3` and `gameplay.mp3`, in the game's main folder, are the old soundtrack, which the game no longer uses.
