// What the Archive shows, in plain words. The menu, the search, the reading panel and the list without 3D are all drawn from these rows.
// Rules: only finished or public work, only words that may be public, no private links, no scores, no names of people who did not ask for it.
/** side: -1 left of the gates, 1 right. pier + face: which stone pier the work hangs on, and which of its two inner faces */
export const DISTRICTS = [
  { id: 'creative-engine', name: 'Creative Engine', side: -1, line: 'The tools behind the pictures.', where: 'Middle ring, first bays left of the gates',
    text: 'The Creative Engine is the set of tools these worlds are made with: light, air, glass, sets, and the ship you are standing in. Its works hang on the ship’s own piers.' },
  { id: 'light-the-far-side', name: 'Light the Far Side', side: 1, line: 'A game about bringing light back.', where: 'Middle ring, first bays right of the gates',
    text: 'The sun stopped moving, and this side of the world went dark. You begin with one candle. Three moments of the game hang here.' },
  { id: 'orchestra', name: 'The Orchestra', side: -1, line: 'Fifty-two players and a conductor.', where: 'Middle ring, the open court on the left',
    text: 'A full orchestra, drawn player by player, sits in the open court of the ring. It plays only when you ask it to.' },
  { id: 'library', name: 'Reference Library', side: 1, line: 'Where the open projects are thanked.', where: 'Middle ring, the long bank on the right',
    text: 'Six bookcases stand between seven piers. The open book on the lectern names the open projects, pictures and recordings this work leans on.' }];
export const EXHIBITS = [
  { id: 'cast-ship', still: 'still-cast-ship', district: 'creative-engine', name: 'The Vessel in bronze', kind: 'Model', model: true, bay: -17.06, year: '2026',
    line: 'The whole ship, cast small.', alt: 'A bronze model of the ship, taller than a person: a crown of masts over a wide ring and a hanging city, on a round stone foot.',
    text: ['The ship is too big to see from inside it. This model is cut from the very same geometry as the ship around you, at one three-hundredth of its size.', 'Look for the three rings, the bridge between the gates, and the city that hangs below. The crown always faces the sun; the city below is called Nightside.'] },
  { id: 'dusk', district: 'creative-engine', name: 'Low sun through dust', kind: 'Still picture', img: 'dusk', ratio: 960 / 540, pier: -10.88, face: -1, year: '2026',
    line: 'Air that carries light.', alt: 'A figure in a long coat walks towards a tall bright doorway between dark stone walls, in warm dust.',
    text: ['A test of air. The walls, the figure and the lens never change here; only the dust does. It scatters the low sun towards you, and the doorway becomes the subject.', 'One stone court, one lens, and only the air to work with.'] },
  { id: 'set', district: 'creative-engine', name: 'Arranging a set', kind: 'Still picture', img: 'set', ratio: 1253 / 500, pier: -23.25, face: 1, year: '2026',
    line: 'Stones, one figure, one lens.', alt: 'A coated figure stands among great blocks and broken gates in a pale desert at dusk.',
    text: ['A stage for trying a shot before it is made. Stones and people are placed by hand, then looked at through a real lens from a real height.', 'What matters is decided here: where you stand, how tall things feel, and what is left out.'] },
  { id: 'rain', district: 'creative-engine', name: 'Rain on the pane', kind: 'Still picture', img: 'rain', ratio: 1280 / 722, pier: -15, face: -1, year: '2026',
    line: 'Water that stops being round.', alt: 'A mug on a sill in front of a dark window with raindrops; soft city lights behind.',
    text: ['Drops on real glass are not circles. They lean, join, and leave wandering tracks. Each one is a small lens that turns the room upside down.', 'Look for a few such drops on the glass of the ship’s corridor.'] },
  { id: 'candle', district: 'light-the-far-side', name: 'The candle-maker', kind: 'Still picture', img: 'title', ratio: 1020 / 684, pier: 10.88, face: 1, year: '2026',
    line: 'Where the game begins.', alt: 'A candle-maker sits at a table in a brick cellar, lit by one candle.',
    text: ['A teacher in a cellar, one candle, and a world that lost its sun. This is the first thing the game shows you.', 'The picture is taken from the public game.'], link: ['Play the game', 'https://light-the-far-side.vercel.app/'] },
  { id: 'street', district: 'light-the-far-side', name: 'The first street', kind: 'Still picture', img: 'street', ratio: 1100 / 640, pier: 23.25, face: -1, year: '2026',
    line: 'Lamps that throw real shadows.', alt: 'A street of pale houses seen from above in warm lamplight, with long shadows.',
    text: ['The first street you light. Every lamp throws its own shadow, so a relit corner feels like a place again and not only like a brighter one.', 'Light in this game is never decoration. It is what people come back to.'], link: ['Play the game', 'https://light-the-far-side.vercel.app/'] },
  { id: 'camp', district: 'light-the-far-side', name: 'The camp', kind: 'Still picture', img: 'camp', ratio: 1280 / 765, pier: 15, face: 1, year: '2026',
    line: 'People gather where it is bright.', alt: 'A camp of tents, huts and small figures round a fire, seen from above.',
    text: ['Tents, huts, a windmill, a fire. The camp grows as light returns, one small household at a time.', 'Every figure is a small model that catches the light of the lamps around it.'], link: ['Play the game', 'https://light-the-far-side.vercel.app/'] },
  { id: 'players', still: 'still-players', district: 'orchestra', name: 'The players', kind: 'Model', stage: true, year: '2026', sound: true,
    line: 'Feeling, played in the court.', alt: 'An orchestra of small lit figures on a wooden stage in front of tall bronze pipes.',
    text: ['Fifty-two players and their conductor, each with an instrument, in the seat it has in a real orchestra. They sit still; the music is a recording of the piece “Feeling”.', 'The music is original. It is built from single notes recorded by the University of Iowa, which gives them to everyone to use.'] },
  { id: 'hall', district: 'orchestra', name: 'The wooden hall', kind: 'Still picture', img: 'hall', ratio: 1100 / 466, pier: -31.5, face: -1, year: '2026',
    line: 'The same players, at home.', alt: 'An orchestra on a wide wooden stage under warm light.',
    text: ['The first home of these players: a warm wooden hall where you can stand on the podium.', 'The seats follow the plan of a real symphony orchestra, strings in front and brass at the back.'] },
  { id: 'aurora', district: 'orchestra', name: 'Symphony in the mist', kind: 'Still picture', img: 'aurora', ratio: 1100 / 550, pier: -40.5, face: 1, year: '2026',
    line: 'Conducting under the northern lights.', alt: 'The orchestra in blue mist under green northern lights; the conductor’s stroke hangs in the air as a line of light.',
    text: ['The orchestra moved outdoors, into mist. A stroke of the baton stays in the air for a moment, so you can see the beat you just gave.', 'It is a lesson as much as a scene: the picture teaches how a conductor speaks.'] },
  { id: 'catalog', still: 'still-library', district: 'library', name: 'The catalog', kind: 'Book', book: true, year: '2026',
    line: 'Thanks, by name.', alt: 'An open book on a stone lectern in front of tall bookcases.',
    text: ['Nothing here was made alone. This book lists the open projects, pictures and recordings that are part of the page you are looking at, with their makers and licences.', 'The books on the shelves are only books. The names are real.'] }];
/** the book: only what is really in this page */
export const CREDITS = [
  ['three.js', 'three.js authors', 'MIT', 'Draws everything you see here in 3D.', 'https://github.com/mrdoob/three.js'],
  ['Manrope', 'The Manrope Project Authors', 'SIL Open Font License 1.1', 'The typeface of the menus and texts.', 'https://github.com/googlefonts/manrope'],
  ['Earth, city lights, clouds and Moon', 'NASA', 'Public material, no endorsement', 'The planet and the Moon outside the windows.', 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/'],
  ['Musical Instrument Samples', 'University of Iowa Electronic Music Studios', 'Free for any use', 'Almost every note the orchestra and the ship play.', 'https://theremin.music.uiowa.edu/MIS.html'],
  ['FSD50K and its recordists', 'Fonseca, Favory, Pons, Font, Serra', 'CC BY 4.0; the recordings used are CC0', 'Fire, steps, air and glass in the ship’s sound. All names are in the full credits.', 'https://zenodo.org/records/4060432'],
  ['Storm “St Jude”', 'Peter Cusack', 'Public Domain Mark 1.0', 'The wind outside the hull.', 'https://archive.org/details/aporee_20195_23507']];
/** short texts for the places of the ship itself */
export const PLACES = {
  ship: 'The crown always faces the sun; the city below it is called Nightside. Drag to turn, scroll or pinch to move nearer.',
  core: 'The core floats in its field and lights the whole ship.' };
