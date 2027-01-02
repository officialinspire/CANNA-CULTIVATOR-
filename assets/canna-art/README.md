# CANNA-CULTIVATOR art

The paths in `manifest.json` are relative to this directory. Resolve assets relative to the game page or manifest URL so they load under the GitHub Pages project path.

- **Main menu** has a 1920 × 1080 sunrise farm backdrop with the left third reserved for interface text. `focusX` is how far across the hero plant stands: narrow windows crop around it. Keep anything important between 16% and 84% of the height, which is what very short windows show. The earlier `canna-menu-greenhouse.webp` is kept but not loaded.
- **Materials** is `ui/rustic-surface-atlas.webp`, listed as `ui`: a 2 × 2 atlas with 512 × 512 cells, without transparency. `materials` gives each cell's column and row: carved walnut, worn spruce paint, kraft paper, and dark board with brass corners. Keep carvings and corners within 88 pixels of a cell's corner and worn edges within 70 of its sides. The game uses the middle of a cell only for a faint grain over the flat colours in `UI` and `PAPER`, so those colours decide how well text reads. Panels are put together from the corners, sides and middle. Both are resized once and kept. The leaves on headers are lifted from the lower left corner of the walnut, at `CARVED`. Without the atlas the colours are flat.
- **Plant effects** has a transparent 2 × 2 atlas with 512 × 512 cells. These sprites layer over the current p5.js plant. The game uses the glint, frost and droplet sprites. Leaf veins are now drawn with the leaves. The frost sprites work best blended at low opacity.
- **Strains** has 288 × 384 card portraits and 128 × 128 badges. Match each exact strain name to its entry in the manifest. Render names, stats, unlock hints, and FROST+ state in the UI.
- **Story** has Earl Mercer's portrait, listed in the manifest as `story.earl`. The game cuts his face out of it for the small strip, so keep his head in the upper left two thirds. `backwoods-dialogue.md` is the dialogue draft. `story.warehouse` is Third Wave's warehouse, 4 × 3. The game cuts Qiao Ren and his two men out of it by position, see `loadStoryArt()`. `story.people` lists transparent sheets of buyers; their faces are cut out for cards and strips at the places in `PEOPLE_FACES`. `story.scenes` are 16 × 9 pictures, 2 × 2 to a sheet, named with their cell by the cards in `SCENES`. The farmhand's portrait comes from the last cell of the prologue. `story.menu` is the chapter menu's backdrop and `story.icons` a 2 × 3 atlas with 256 × 256 cells. Without any of them the game shows initials, icons and plain cards. Mrs. Gray has a sheet of one cell in `story.people`. `story/meteor-haze-card.webp` is the card of Meteor Haze, under `strains` in the manifest; the earlier `strains/meteor-haze-card.webp` is kept but not loaded. The kid at the gate is drawn by the game.
- **Expressions** are in `story/expressions/`, a transparent sheet for everyone who speaks, listed under `story.expressions.sheets` by their id in `CAST`. A sheet is 3 × 2 with 512 × 512 cells, in reading order: normal, excited, angry, bored, and one of their own, which `CAST` names as `fifth`. The sixth is empty. Keep the body in the same place in every cell: the game cuts the same window out of each, at the places in `FACES`, so only the face changes. `MOOD_NUDGES` puts right the few cells that were drawn a little off. Until a sheet has loaded, the portraits above are used, and then initials.
- **Visitors** is `story/deer-and-meteor-atlas.webp`, a transparent 2 × 2 atlas with 512 × 512 cells. Both does stand on the same feet, and the game bends their necks and legs itself. The fourth cell is the source of Meteor Haze's badge. The meteor itself crosses the field, and the sky of the first picture in `meteor-night-cards.webp`.
- **Scene pictures** are shown whole in upright windows. In wide ones they fill the width and lose up to 30% of their height. `PICTURE_FOCUS` in `index.js` says from which end, so keep faces and anything the words mention out of the top and bottom tenth.
- **Achievements** has a transparent 3 × 3 atlas with 400 × 400 cells. Both atlases list their frame IDs left to right, top to bottom.

## Adding strain art

The game reads `manifest.json` when it starts. For each strain, `id` is the slug of its exact `strainDatabase` name: lower case, with every run of other characters replaced by one hyphen (`Gorilla Glue #4` → `gorilla-glue-4`).

1. Put the card and badge images in `strains/`.
2. Add or edit the strain's entry in `manifest.json`.

No screen code changes. Transparent margins are cropped automatically. A strain without an entry, or whose image fails to load, shows a framed plant and an initials badge in its own colour.

## Adding achievement art

The game cuts achievement medals from the atlas by frame ID. Achievements without a `frame` in `ACHIEVEMENTS`, or with one that is not in the atlas such as `lifetime-sales`, `lifetime-yield` and `max-lights`, show a drawn medal with an icon. `canna-gold` shows its strain's badge. To add them, extend the atlas and list the new IDs, rows and columns in the manifest.
