// Small tools shared by the film's parts.
import * as THREE from 'three';

export const clamp = (x) => Math.max(0, Math.min(1, x));
/** 0 before a, 1 after b, and in between while t is between them. */
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const ease = (t, a, b) => smooth(span(t, a, b));
export const lerp = (a, b, x) => a + (b - a) * x;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** A smooth curve through [time, value] keys that never overshoots. */
export function track(keys) {
  const slope = keys.slice(1).map((k, i) => (k[1] - keys[i][1]) / (k[0] - keys[i][0]));
  const m = keys.map((_, i) => {
    const a = slope[i - 1];
    const b = slope[i];
    return a !== undefined && b !== undefined && a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i];
      const [t1, v1] = keys[i + 1];
      if (t > t1) continue;
      const h = t1 - t0;
      const u = (t - t0) / h;
      const u2 = u * u;
      const u3 = u2 * u;
      return (
        (2 * u3 - 3 * u2 + 1) * v0 +
        (u3 - 2 * u2 + u) * h * m[i] +
        (-2 * u3 + 3 * u2) * v1 +
        (u3 - u2) * h * m[i + 1]
      );
    }
    return keys.at(-1)[1];
  };
}

export function texture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const flat = (map, extra) =>
  new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...extra });

/** A line of text as a flat sign, `height` world units tall. */
export function label(text, height, color = '#f4ecda') {
  const font = '500 72px FilmInter, sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const width = Math.ceil(probe.measureText(text).width) + 48;
  const map = texture(width, 112, (g) => {
    g.fillStyle = '#0d1412cc';
    g.beginPath();
    g.roundRect(0, 0, width, 112, 14);
    g.fill();
    g.font = font;
    g.fillStyle = color;
    g.textBaseline = 'middle';
    g.fillText(text, 24, 60);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((width / 112) * height, height), flat(map));
  mesh.userData.width = (width / 112) * height;
  return mesh;
}

/** A name on split-flap tiles that turn over one by one. One unit tall. */
export function board(word) {
  const group = new THREE.Group();
  const step = 0.77;
  const tiles = [...word].map((letter, i) => {
    const map = texture(120, 168, (g) => {
      g.fillStyle = '#141d1b';
      g.beginPath();
      g.roundRect(0, 0, 120, 168, 12);
      g.fill();
      g.fillStyle = '#f4ecda';
      g.font = '500 112px FilmInter, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(letter.toUpperCase(), 60, 90);
      g.fillStyle = '#000a';
      g.fillRect(0, 82, 120, 3);
    });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(120 / 168, 1),
      new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.x = (i - (word.length - 1) / 2) * step;
    group.add(mesh);
    return mesh;
  });
  /** k runs 0 to 1: the letters fall into place from left to right. */
  group.userData.flip = (k) => {
    tiles.forEach((tile, i) => {
      const own = smooth(span(k * (1 + tiles.length * 0.12), i * 0.12, i * 0.12 + 1));
      tile.rotation.x = (1 - own) * -Math.PI * 1.5;
      tile.material.opacity = span(own, 0, 0.25);
      tile.visible = own > 0;
    });
  };
  return group;
}
