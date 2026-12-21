/**
 * Site-wide constants. Edit this file to change the name, tagline or
 * social links everywhere at once.
 */
export const site = {
  name: 'Lawrence Zhang',
  // TODO(Lawrence): provide the Chinese characters to show beside the English name (v1.1).
  nameZh: '',
  title: 'Lawrence Zhang',
  description:
    'Economics and photography student at the University of Arizona. I build institutions that help people grow.',
  // From Lawrence's email signature (21 Dec 2026). University address for now;
  // swap in a personal address before graduation so the link keeps working.
  email: 'junkezhang@arizona.edu',
  // Leave a link empty ('') to hide it everywhere on the site.
  linkedin: 'https://www.linkedin.com/in/lawrence-zhang04',
  github: 'https://github.com/pickelhauben',
};

/** False while the email is still a `[[TODO]]` placeholder, so pages can skip the mailto link. */
export const hasEmail = !site.email.includes('[[');

/** Header navigation, in display order. */
export const navLinks = [
  { href: '/work', label: 'Work' },
  { href: '/writing', label: 'Writing' },
  { href: '/photography', label: 'Photography' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const;
