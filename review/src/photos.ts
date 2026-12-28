// What the pages need to know about the photographs in albums.ts. Both Photography and Art read them from here.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { Album, Photo } from './albums';

const publicDir = path.resolve('review/public');
/** The sizes on disk for one photograph, smallest first: photo-480.webp, photo-1280.webp ... */
export async function sizes(photo: string) {
  const dir = path.join(publicDir, path.dirname(photo));
  const name = path.basename(photo);
  const files = fs
    .readdirSync(dir)
    .filter(
      (file) => file.startsWith(name + '-') && /^\d+\.webp$/.test(file.slice(name.length + 1)),
    );
  if (!files.length) throw new Error(`No image files for ${photo} in ${dir}`);
  const found = await Promise.all(
    files.map(async (file) => {
      const { width, height } = await sharp(path.join(dir, file)).metadata();
      return { url: `../${path.dirname(photo)}/${file}`, width: width!, height: height! };
    }),
  );
  return found.sort((a, b) => a.width - b.width);
}

/** The short name under a photograph: its own title, or else its file name in words. */
export const nameOf = ({ file, title }: Photo) => {
  const words = path.basename(file).replaceAll('-', ' ');
  return title ?? words[0].toUpperCase() + words.slice(1);
};

// Display local capture dates without timezone shifts or invented precision.
export const formatPhotoDate = (date?: string) => {
  if (!date) return '';
  const [year, month, day] = date.split('-').map(Number);
  if (!month) return String(year);
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    ...(day ? { day: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day || 1)));
};
export const photoDetails = (photo: Photo) =>
  [photo.location, formatPhotoDate(photo.date), photo.time ? photo.time + ' local' : '']
    .filter(Boolean)
    .join(' · ');
export const albumDetails = (album: Album) => {
  const locations = [...new Set(album.photos.map((p) => p.location).filter(Boolean))];
  const dates = album.photos
    .map((p) => p.date)
    .filter((d): d is string => !!d)
    .sort();
  const parts = [];
  if (locations.length) parts.push('Documented locations: ' + locations.join('; '));
  if (dates.length) {
    const first = formatPhotoDate(dates[0]),
      last = formatPhotoDate(dates.at(-1));
    parts.push('Documented dates: ' + (first === last ? first : first + ' – ' + last));
  }
  return parts.join(' · ');
};
