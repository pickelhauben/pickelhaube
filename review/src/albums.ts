/**
 * The photo albums on /photography and /photographer (Art), in the order they appear. This is their only source.
 *
 * To add a photograph:
 *   1. Export it as WebP at 480, 1280 and 2048 px on the long edge, with EXIF and GPS removed.
 *   2. Save the files as review/public/<album>/<name>-480.webp, <name>-1280.webp, <name>-2048.webp.
 *   3. Add one line below. The order of the lines is the order in the book.
 * Counts, sizes, page layouts, the books and their thickness are worked out from this file:
 * each photograph has its own physical page regardless of aspect ratio. Explicit grand
 * spreads alone cross the gutter; editorial groups share one page. Every original stays linked.
 */
export interface Photo {
  /** Path under review/public, without the size and extension. */
  file: string;
  /** What the photograph shows, for people who can't see it. */
  alt: string;
  /** Short name on the Art page. Without one the file name is used. */
  title?: string;
  /** Verified coarse capture location. */
  location?: string;
  /** Local capture date in ISO format, with only known precision. */
  date?: string;
  /** Verified local capture time, 24-hour clock (HH:mm). */
  time?: string;
  /** Factual context, when available. */
  story?: string;
  /** Optional editorial grouping; photos in the same named group share a physical page. */
  group?: string;
  /** Only if the automatic choice is wrong: 'page' keeps a landscape photograph on one page. */
  place?: 'page' | 'spread';
  /**
   * Where the fold crosses a photograph on two pages, from 0 (its left edge) to 1. The middle
   * unless set. Use it to keep a person or a building out of the fold.
   */
  fold?: number;
}
export interface Album {
  slug: string;
  title: string;
  /** Colour of the book's cloth, and of the lettering on it. */
  cloth: string;
  ink: string;
  photos: Photo[];
}

/** One key per medium, so another kind of work can sit beside photography with its own item type. */
export const collections = {
  photography: [
    {
      slug: 'desert',
      title: 'Desert',
      cloth: '#8b4727',
      ink: '#f6e3cd',
      photos: [
        {
          file: 'desert/1',
          time: '15:31',
          date: '2026-07-08',
          title: 'Ridge',
          alt: 'A lone walker crosses dark ridges beneath a vast pale sky.',
          // Proposed grand opening: this original 2:1 cover has an intentional safe fold.
          place: 'spread',
          fold: 0.42,
        },
        {
          file: 'desert/2',
          time: '15:25',
          date: '2026-07-08',
          title: 'Mountain',
          alt: 'A dark figure faces a sunlit copper mountain across the plain.',
        },
        {
          file: 'desert/3',
          group: 'Dunhuang at dusk',
          time: '20:12',
          date: '2026-07-08',
          location: 'Dunhuang region, Gansu, China',
          title: 'Gansu',
          alt: 'Golden light breaks through clouds above a rippled dune in Gansu.',
        },
        {
          file: 'desert/pavilion-dunes',
          title: 'Pavilion in the Dunes',
          alt: 'A pavilion sits against a vast expanse of rippled desert dunes.',
          date: '2026-07-09',
          location: 'Dunhuang region, Gansu, China',
          time: '19:36',
          story:
            'A pavilion is held against an immense field of sand. Rather than making the architecture monumental, the composition gives the desert the greater scale.',
        },
        {
          file: 'desert/footprints',
          group: 'Dunhuang at dusk',
          title: 'Footprints at Dusk',
          alt: 'Footprints in sand lead toward a strip of golden evening light on the horizon.',
          date: '2026-07-08',
          location: 'Dunhuang region, Gansu, China',
          time: '20:23',
          story:
            'The footprints lead the eye toward a narrow break in the clouds. A human trace becomes the foreground in a landscape otherwise defined by light and sand.',
        },
      ],
    },
    {
      slug: 'waterlines',
      title: 'Waterlines',
      cloth: '#1d4650',
      ink: '#dcebe8',
      photos: [
        {
          file: 'waterlines/gull',
          time: '10:58',
          date: '2026-07-06',
          title: 'Gull over fish',
          alt: 'A gull floats on rippling green water, with a school of fish visible below.',
        },
        {
          file: 'waterlines/lighthouse',
          time: '11:18',
          date: '2026-07-06',
          alt: 'A small red-and-white lighthouse stands at the end of a pier, across calm water under a cloudy sky.',
        },
        {
          file: 'waterlines/windmill',
          time: '18:51',
          date: '2026-07-07',
          alt: 'A red windmill stands beside still water that holds its reflection.',
        },
        {
          file: 'waterlines/lake',
          time: '16:38',
          date: '2026-07-06',
          location: 'Chaka region, Qinghai, China',
          alt: 'A still lake reflects clouds and a line of distant blue mountains.',
        },
        // A black-and-white coda on the coast.
        {
          file: 'waterlines/surf',
          group: 'A coastal coda',
          alt: 'Surf breaks white against rocks while a dark bird flies low and a gull stands on the shore.',
        },
        {
          file: 'waterlines/fisherman',
          group: 'A coastal coda',
          alt: 'A fisherman in a cap, in silhouette, bends over two rods before a quiet sea.',
        },
        {
          file: 'waterlines/surfer-pier',
          title: 'Surfer at Dusk',
          alt: 'A surfer stands in the surf beneath a pier silhouetted against a warm sunset.',
          story:
            'A surfer crosses the last reflection of the pier. The dark supports make a rhythm across the water, interrupted by one figure and the color of the fading light.',
        },
        {
          file: 'waterlines/sailboat',
          group: 'Sixteen seconds apart',
          title: 'Distant Sail',
          alt: 'A distant sailing boat crosses open water under a pale sky.',
          date: '2019-11-26',
        },
        {
          file: 'waterlines/city-reflections',
          group: 'Sixteen seconds apart',
          title: 'City in the Water',
          alt: 'Birds and reflected city buildings appear over still water.',
          date: '2019-11-26',
          story:
            'The camera records these two photographs sixteen seconds apart: one looks toward the open water, the other toward the reflected city. Both hold the shoreline as a boundary between built and natural forms.',
        },
      ],
    },
    {
      slug: 'urban-geometry',
      title: 'Urban Geometry',
      cloth: '#3a3b40',
      ink: '#ececec',
      photos: [
        {
          file: 'urban-geometry/skyline-in-fog',
          alt: 'A distant city skyline rises above layers of fog, in black and white.',
        },
        {
          file: 'urban-geometry/city-at-night',
          alt: 'A city seen from above at night, its lights bright under low cloud.',
        },
        {
          file: 'urban-geometry/temple-steps',
          alt: 'Symmetrical stone steps climb to an ornate gabled building under a streaked sky.',
        },
        {
          file: 'urban-geometry/tall-windows',
          group: 'Architectural lines',
          alt: 'An empty hall in black and white: tall slanted windows, a heavy concrete column, and blurred lettering on a brick wall.',
        },
        {
          file: 'urban-geometry/curved-facade',
          group: 'Architectural lines',
          alt: 'The curved white bands of a modern building, with two paintings visible behind its windows.',
        },
        {
          file: 'urban-geometry/pebbles',
          time: '11:50',
          date: '2021-03-27',
          alt: 'Smooth dark pebbles fill a shoreline, with one blurred figure far off.',
        },
      ],
    },
    {
      slug: 'traces',
      title: 'Traces',
      cloth: '#4a2f45',
      ink: '#efe3d6',
      photos: [
        {
          file: 'traces/tree-and-fence',
          alt: 'A gnarled tree grows against a wire fence under heavy, patterned clouds.',
        },
        {
          file: 'traces/planting-pots',
          alt: 'Rows of square planting pots seen from above, with dry leaves and a branching stem across them.',
        },
        {
          file: 'traces/still-life',
          time: '03:47',
          title: 'Objects of Time',
          alt: 'A camera, guitar, model bicycle, watch and clock arranged together in a still life.',
          date: '2020-06-06',
          story:
            'An early photograph from 2020. A camera, guitar, model bicycle, watch and clock become a portrait without a face.',
        },
      ],
    },
  ] as Album[],
};
