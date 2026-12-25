// Every word on the page. To add 中文 later, give each string a second version here.
export const chapters = [
  {
    id: 'xiantao', zh: '仙桃', en: 'Xiantao', short: '仙桃', number: 1, kicker: 'Roots',
    question: 'Where does a name begin?', draft: true,
    memory: 'Your memory goes here.',
    alt: 'Ink painting: far hills in mist, reeds, a lone boat and a red sun, with the name 張郡科 brushed in the sky.',
    more: {
      summary: 'About the name <span lang="zh-Hant">張郡科</span>',
      body: `<dl>
          <dt lang="zh-Hant">張</dt>
          <dd>“My family name carries a bow on its left side. The <i>Shuowen Jiezi</i>, an early Chinese dictionary, explains the character as stringing a bow.”</dd>
          <dt lang="zh-Hant">郡</dt>
          <dd>Historically an administrative territory, often translated as a commandery.</dd>
          <dt lang="zh-Hant">科</dt>
          <dd>Can mean a discipline, a classification or the old examinations. It does not necessarily mean science.</dd>
        </dl>
        <h3>Lawrence’s later reading</h3>
        <p>“I like that a name can hold a tool, a job and a story about where people came from.”</p>
        <h3>What the family intended</h3>
        <p class="yours">Not recorded here. Nothing is claimed until it is confirmed.</p>`,
    },
  },
  {
    id: 'wuhan', zh: '武汉', en: 'Wuhan', short: '武汉', number: 2, kicker: 'Rivers and bridges',
    question: 'What carries you across?', draft: true,
    memory: 'Your memory goes here. Dates are still to be confirmed.',
    place: 'Yellow Crane Tower and the Yangtze River Bridge.',
    alt: 'Ink painting: Yellow Crane Tower on a low hill, the truss bridge over the Yangtze and a pale city in mist.',
  },
  {
    id: 'beijing', zh: '北京', en: 'Beijing', short: '北京', number: 3, kicker: 'The north',
    question: 'What holds a structure up?', draft: true,
    memory: 'Your memory goes here. Story details are still to be confirmed.',
    place: 'The Forbidden City, with the Great Wall in the hills.',
    alt: 'Ink painting: the Great Wall along the far ridges, and in front the red walls, corner tower and great hall of the Forbidden City.',
  },
  {
    id: 'crossing', zh: '太平洋', en: 'Crossing the Pacific', crossing: true,
    alt: 'Ink in flight over open water and wave lines, the boat crossing.',
  },
  {
    id: 'socal', zh: '', en: 'Southern California', short: 'SoCal', number: 4, kicker: 'One year',
    question: 'What changes when the shore changes?', draft: true,
    memory: 'Your memory goes here. City and milestones are still to be confirmed.',
    alt: 'Ink painting: a shore with flat-topped bluffs, slender palms, the boat arriving and a low red sun.',
  },
  {
    id: 'sf', zh: '', en: 'San Francisco', short: 'SF', number: 5, kicker: 'The bay',
    question: 'What do you keep, and what do you remake?', draft: true,
    memory: 'Your memory goes here. Dates are still to be confirmed.',
    place: 'The Golden Gate Bridge.',
    alt: 'Ink painting: the Golden Gate Bridge in vermilion crossing a foggy bay, with rounded hills behind.',
  },
  {
    id: 'tucson', zh: '', en: 'Tucson', short: 'Tucson', number: 6, kicker: 'Now, and still going',
    question: 'How do we build organizations that help people see the systems they live in?',
    quote: '“I arrived in Arizona closed off. I learned to lead by starting conversations first and joining everything I could.”',
    alt: 'Ink painting: copper mountains, saguaros, a path running on into the distance, a walker and the name 張郡科.',
    more: {
      summary: 'Three names',
      body: `<h3 lang="zh-Hant">張郡科</h3>
        <p>Chinese roots. The note on each character is at <a href="#xiantao" data-go="0">Xiantao</a>.</p>
        <h3>Lawrence</h3>
        <img class="sign" src="{{signature}}" alt="Lawrence Zhang, handwritten">
        <p>“Ryuichi Sakamoto’s score for <i>Merry Christmas, Mr. Lawrence</i> helped me choose Lawrence. Sometimes I go by Laurentius. Some friends call me Lorenzo. Lawrencio was my own invention.”</p>
        <p class="yours">When this name entered the story: to be written.</p>
        <h3>Pickelhaube</h3>
        <img class="symbol" src="{{symbol}}" alt="Pickelhaube symbol: a spiked helmet inside rings">
        <p>The artistic persona.</p>
        <p class="yours">Where it enters the story: to be written.</p>
        <p class="quote also">{{quote}}</p>`,
    },
    onward: true,
  },
];

const zh = (c) => (c.zh ? `<span lang="zh">${c.zh}</span> ` : '');

export const nav = () =>
  chapters
    .filter((c) => !c.crossing)
    .map(
      (c, i) =>
        `<li><a href="#${c.id}" data-go="${i}" aria-label="${c.zh ? `${c.zh} ` : ''}${c.en}"><span class="long">${zh(c)}${c.en}</span><span class="short">${c.short}</span></a></li>`,
    )
    .join('\n    ');

// Notes meant only for Lawrence: placeholders, and anything not yet confirmed.
const unconfirmed = (body) =>
  body
    .replace(/\s*<h3>What the family intended<\/h3>/, '')
    .replace(/\s*<p class="yours">[\s\S]*?<\/p>/g, '');

// `site` is the public page: it carries no placeholders, draft questions or working labels.
export const sections = (site = false) =>
  chapters
    .map(
      (c) => `<section class="chapter${c.crossing ? ' crossing' : ''}" id="${c.id}" tabindex="-1" aria-labelledby="${c.id}-title">
    <picture>
      <source media="(orientation: portrait)" srcset="{{still:${c.id}-tall}}">
      <img src="{{still:${c.id}-wide}}" alt="${c.alt}">
    </picture>
    <div class="card">${c.crossing ? '' : `\n      <p class="kicker">${c.number} · ${c.kicker}</p>`}
      <h2 id="${c.id}-title">${zh(c)}${c.en}</h2>${
        c.question && !(site && c.draft) ? `\n      <p class="question">${c.question}${site ? '' : c.draft ? ' <small>Draft question</small>' : ' <small>Your words, from the current site</small>'}</p>` : ''
      }${c.quote ? `\n      <p class="quote">${c.quote}</p>` : ''}${c.memory && !site ? `\n      <p class="yours">${c.memory}</p>` : ''}${
        c.place ? `\n      <p class="place">${c.place}</p>` : ''
      }${c.more ? `\n      <details>\n        <summary><span>${c.more.summary}</span></summary>\n        ${(site ? unconfirmed(c.more.body) : c.more.body).replace('{{quote}}', () => c.quote || '')}\n      </details>` : ''}${
        c.onward ? `\n      <p class="onward"><a href="${site ? '' : 'https://pickelhaube.vercel.app'}/#explore">Back to Perspectives →</a>${site ? ' &emsp;<a href="/person">Names, questions and languages →</a>' : ''}</p>` : ''
      }
    </div>
  </section>`,
    )
    .join('\n  ');
