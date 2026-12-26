# CANNA-CULTIVATOR art

The paths in `manifest.json` are relative to this directory. Resolve assets relative to the game page or manifest URL so they load under the GitHub Pages project path.

- **Main menu** has a 1600 × 900 greenhouse backdrop with the left side reserved for interface text.
- **Plant effects** has a transparent 2 × 2 atlas with 512 × 512 cells. These sprites layer over the current p5.js plant. The leaf-vein and frost sprites work best blended at low opacity.
- **Strains** has 288 × 384 card portraits and 128 × 128 badges. Match each exact strain name to its entry in the manifest. Render names, stats, unlock hints, and FROST+ state in the UI.
- **Achievements** has a transparent 3 × 3 atlas with 400 × 400 cells. Both atlases list their frame IDs left to right, top to bottom.
