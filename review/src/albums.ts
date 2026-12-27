/**
 * The photo albums on /photography and /photographer (Art), in the order they appear. This is their only source.
 *
 * To add a photograph:
 *   1. Export it as WebP at 480, 1280 and 2048 px on the long edge, with EXIF and GPS removed.
 *   2. Save the files as review/public/<album>/<name>-480.webp, <name>-1280.webp, <name>-2048.webp.
 *   3. Add one line below. The order of the lines is the order in the book.
 * Counts, sizes, page layouts, the books and their thickness are worked out from this file:
 * a landscape photograph opens across both pages, an upright one has a page to itself, and two
 * upright ones in a row face each other. Photographs are never cropped. On a phone every
 * photograph has its own page.
 */
export interface Photo {
  /** Path under review/public, without the size and extension. */
  file: string;
  /** What the photograph shows, for people who can't see it. */
  alt: string;
  /** Short name on the Art page. Without one the file name is used. */
  title?: string;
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
          title: 'Ridge',
          alt: 'A lone walker crosses dark ridges beneath a vast pale sky.',
          fold: 0.42,
        },
        {
          file: 'desert/2',
          title: 'Mountain',
          alt: 'A dark figure faces a sunlit copper mountain across the plain.',
        },
        {
          file: 'desert/3',
          title: 'Gansu',
          alt: 'Golden light breaks through clouds above a rippled dune in Gansu.',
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
          title: 'Gull over fish',
          alt: 'A gull floats on rippling green water, with a school of fish visible below.',
        },
        {
          file: 'waterlines/lighthouse',
          alt: 'A small red-and-white lighthouse stands at the end of a pier, across calm water under a cloudy sky.',
        },
        {
          file: 'waterlines/windmill',
          alt: 'A red windmill stands beside still water that holds its reflection.',
        },
        {
          file: 'waterlines/lake',
          alt: 'A still lake reflects clouds and a line of distant blue mountains.',
        },
        // A black-and-white coda on the coast.
        {
          file: 'waterlines/surf',
          alt: 'Surf breaks white against rocks while a dark bird flies low and a gull stands on the shore.',
        },
        {
          file: 'waterlines/fisherman',
          alt: 'A fisherman in a cap, in silhouette, bends over two rods before a quiet sea.',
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
          alt: 'An empty hall in black and white: tall slanted windows, a heavy concrete column, and blurred lettering on a brick wall.',
        },
        {
          file: 'urban-geometry/curved-facade',
          alt: 'The curved white bands of a modern building, with two paintings visible behind its windows.',
        },
        {
          file: 'urban-geometry/pebbles',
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
      ],
    },
  ] as Album[],
};
