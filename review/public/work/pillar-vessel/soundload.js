// Fetches the sounds, only when called. Most of them hold nothing above 10 kHz, so they are unpacked at half rate: about half the memory, the same sound.
import { FILES } from './citysound.js';
const HALF = 24000, BRIGHT = ['dust'], CTX = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
let half = null; // one for all files
const unpack = async (ac, name, bytes) => { if (CTX && !BRIGHT.includes(name)) { try { return await (half ||= new CTX(2, 1, HALF)).decodeAudioData(bytes.slice(0)); } catch { /* an older browser: full rate instead */ } } return ac.decodeAudioData(bytes); };
/** ac: the page's AudioContext. tell(0..1): progress. Gives { name: AudioBuffer }, for new CitySound(ac, buffers, ac.destination, things) */
export async function loadSounds(ac, tell = () => {}) { const kinds = document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? ['webm', 'mp3'] : ['mp3'], out = {}, todo = [...FILES]; let n = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { for (let f; (f = todo.shift());) { for (const e of kinds) { try { const q = await fetch(new URL(`audio/${f}.${e}`, import.meta.url)); if (!q.ok) continue; out[f] = await unpack(ac, f, await q.arrayBuffer()); break; } catch { /* the other format */ } } if (!out[f]) { todo.length = 0; throw Error(`sound missing: ${f}`); } tell(++n / FILES.length); } })); return out; }
