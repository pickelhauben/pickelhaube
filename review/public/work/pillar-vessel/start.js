// Chooses between the 3D ship and the list, so that the list never loads any 3D.
import { mode } from './mode.js';
if (mode === 'list') import('./list.js').then(m => m.show()); else import('./page.js').catch(e => { console.error(e); import('./list.js').then(m => m.show('The 3D view could not start on this device. Everything the Archive holds is in this list.')); });
