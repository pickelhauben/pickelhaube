# Journey: six chapters

The site build writes this page to `/journey`, and the homepage Journey card opens it. The older Person page stays at `/person`.

The public page leaves out the placeholders, draft questions and working labels. `node build.mjs` still writes the private page with all of them.

## What is here

| File | What it is |
| --- | --- |
| `dist/journey.html` | The private page, one self-contained file that opens from disk. Built, not committed. |
| `card.cjs` | Makes the homepage card from the walking figure |
| `content.mjs` | Every word on the page, one entry per chapter |
| `src/` | Page, styles and the WebGL renderer |
| `build.mjs` | Builds the single file |
| `stills.cjs` | Paints the pictures used when nothing moves |
| `traveller.cjs` | Cuts the walking figure into the layers that move |
| `docs/storyboard-chapters.png` | Six chapters, one panel each |
| `docs/storyboard-depth.png` | Crossings, depth layers, camera path, what scrolling does |

Rebuild:

```bash
node build.mjs && node stills.cjs && node build.mjs && node docs/storyboard.cjs
```

## What changed since the two-chapter proof

- Wuhan, Beijing, San Francisco and Tucson are built. One scroll runs through all six.
- Each crossing carries the ink in a different shape: river, level lines, wave, fog, dust.
- Landmarks are 3D shapes with fixed colours. They fade in and out as one see-through wash. The flying ink comes from the hills and the name, not from the buildings.
- The figure stands in the boat and poles, then walks for Tucson. It keeps walking in place while the page is still. Pause stops it, and the still view has no motion.
- Previous and next buttons. Text view opens at the chapter you were reading.
- Three names card at Tucson.
- Words moved into `content.mjs`, ready for a second language.

## Deeper scenery

- One sun per place lights the hills and landmarks: warm where it reaches, cool where it does not.
- Mist lies at the foot of the far ranges, and low islets mark the distance across the water.
- A near layer of willow, pine, rocks and prickly pear passes the camera, soft as a lens leaves it. It thins behind the header.
- The sun lies on the water. The traveller has a reflection, and a shadow on the road. Cacti cast long shadows.
- The near layer is painted on one sheet in code (`src/near.js`). The plants are scenery, not memories.

## One scroll, one place

- Sideways works too: swipe left, or press Arrow Right, to go on. Swipe right, or Arrow Left, to go back.
- The traveller turns to face the way they are going.
- A trackpad's swipe-back no longer leaves the page in Scroll view. The Site link and the Back button still do.
- One wheel push, swipe, arrow key or Page Down travels to the next place and stops there. Ordinary crossings take about 3 seconds and the Pacific about 6.
- The same push the other way turns back. A second push the same way arrives sooner.
- A small nudge does nothing. Home, End, chapter links two or more places away, and Text view work as before.
- Left between two places by the scrollbar, it carries on to one of them.
- Two-finger zoom and a zoomed page move as usual. A long card scrolls inside itself.
- The times are in `src/travel.js`.

## Audit and choices

- Branch `claude/journey-ink`, made from the live `main` branch. The film branches are untouched.
- Plain WebGL 1. No three.js, no GSAP, no new packages, no paid service.
- The opening film's particle method is reused (one field of points that changes shape). Its files are not imported or edited.
- No Blender or GLB files. Hills, buildings, bridges and cacti are generated in code.

## Sources

| Item | Source |
| --- | --- |
| 張郡科 lettering | Supplied by Lawrence |
| Note on 張 and the later reading | Quoted from the live Person page |
| Notes on 郡 and 科 | Wording from the Journey brief |
| Tucson question and quote | Quoted from the live Person page |
| Sentences on the name Lawrence | Quoted from the live Person page |
| Handwritten signature | Already in the repository, `review/public` |
| Pickelhaube symbol | The repository's film branch, recoloured to ink |
| Traveller | Walking figure supplied by Lawrence in chat |
| Cormorant Garamond | Already in the repository, SIL Open Font License |
| All scenery, boat, sun | Drawn by code for this prototype |
| Chinese text outside the lettering | The device's own fonts |

The framed landscape and poem were not supplied, so nothing is copied from them. No poem and no seal appear. The landmarks are simplified drawings from general knowledge, not from photographs or survey data.

## Placeholders and open points

- Questions for chapters 1 to 5 are drafts.
- Memories, the Southern California city, dates and family meaning are blank.
- When Lawrence and Pickelhaube enter the story is blank.
- Lawrence approved the Wuhan landmarks (Yellow Crane Tower, Yangtze River Bridge) and the San Francisco one (Golden Gate Bridge).
- Beijing shows the Forbidden City and the Great Wall, as Lawrence asked. It has no contemporary silhouette.
- Southern California and Tucson scenery is generic. It does not show a particular beach or mountain range.
- The boat and walker are a design choice of mine, not a memory. The traveller is the walking figure Lawrence supplied. Both legs are drawn from the one front leg, and the cloth behind the legs is filled in.
- Lawrence approved the supplied lettering, including the long curl at the lower left of 弓.

## Coordinating with the other pages

- Back link: `https://pickelhaube.vercel.app/#explore`
- Anchors: `#xiantao`, `#wuhan`, `#beijing`, `#crossing`, `#socal`, `#sf`, `#tucson`
- Vertical or sideways input, one place per push in Scroll view. Text view scrolls freely. No shared scripts or stored data.

## Checked

Run in headless Chromium in a cloud container, with software graphics.

| Check | Result |
| --- | --- |
| Mouse wheel, End, Home, Page Down, touch swipe | Travels |
| One push by wheel, swipe or key, vertical or sideways | Goes one place and stops, turns back on the opposite push |
| All six chapter links, previous and next, skip link | Work, one card up at a time |
| `#wuhan` and `#sf` links | Arrive |
| Long jump | Cuts, without sweeping across |
| Pause, Text view and back | Work |
| Reduced motion, no WebGL, lost context, no JavaScript | Still pictures and words |
| 320×640, 390×844, 844×390, 1440×900 | Cards clear of header and buttons, no sideways scroll, controls at least 44 px |
| Keyboard order | Hidden chapter cards are skipped |
| Automatic accessibility check (axe), moving and still | No violations found |
| Header text over the moving scene, 41 moments | Worst pixel 10.2:1 |
| Loading | About 2.5 s to start, from disk |
| Network | Nothing fetched. About 1.1 MB in one file. |

## Not checked

- No real phone, real graphics card, Safari or Firefox.
- Real frame rate. On software graphics at full resolution, the opening scene with the deeper scenery draws about 12% slower at 1280×800 and 23% slower at 390×844 than the version before it. Other places were not timed. That says nothing about a real device.
- No screen reader session.
- The walkthrough videos are rendered frame by frame. They show the look and the pacing, not real-time smoothness.

When frames come too slowly the page draws at lower resolution, then switches to the text view. Very slow frames stall keyboard scrolling in Chromium, on a blank test page as well. The switch was tested by forcing 250 ms frames. It has not been tried on a real slow device. It now judges the middle frame of a batch, so one slow frame no longer counts. When the test browser is slow, the switch can happen in the middle of the other checks. The last full run raised its limit in a temporary copy and tested the switch on the real page. That run failed one Page Down check, which passed when tried on its own.
