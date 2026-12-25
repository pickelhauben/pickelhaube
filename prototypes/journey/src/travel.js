/*
  One clear scroll carries you to the next place, in its own time.
  The scrollbar follows along, so the rest of the page still knows where you are.
*/
const SECONDS = [2.8, 2.8, 6, 2.8, 2.8]; // one per crossing; the third is the Pacific

/* How long the way from one progress to another should take. */
function seconds(a, b) {
  const [low, high] = a < b ? [a, b] : [b, a];
  return SECONDS.reduce((sum, s, i) => {
    const from = stopProgress(i);
    const to = stopProgress(i + 1);
    return sum + (s * Math.max(0, Math.min(high, to) - Math.max(low, from))) / (to - from);
  }, 0);
}

function createTravel(live) {
  const places = IDS.map((_, i) => stopProgress(i));
  const settled = (p) => places.some((s) => Math.abs(s - p) < 0.004);
  let trip = null;
  let put = 0; // where the trip last left the scrollbar
  let seen = 0; // progress at the reader's last scroll of their own
  let leaning = 1; // and which way it went
  let waiting = 0;

  const stop = () => {
    trip = null;
    clearTimeout(waiting);
  };

  function to(p) {
    clearTimeout(waiting);
    const from = trip ? trip.at : scrolled();
    trip = { from, to: p, at: from, done: 0, rate: 1, hurry: 1, length: Math.max(0.9, seconds(from, p)) };
    put = scrollY;
  }

  /* One push: on to the next place that way, or back the way you came. */
  function step(way) {
    if (trip && Math.sign(trip.to - trip.from) === way) {
      trip.hurry = 2.5; // pushing again arrives sooner
      return;
    }
    const p = trip ? trip.at : scrolled();
    const margin = trip ? 0 : 0.004;
    const next = way > 0 ? places.find((s) => s > p + margin) : [...places].reverse().find((s) => s < p - margin);
    if (next !== undefined) to(next);
  }

  /* Called every frame. Null when no trip is under way. */
  function advance(dt) {
    if (!trip) return null;
    trip.rate += (trip.hurry - trip.rate) * Math.min(1, dt * 5);
    trip.done = Math.min(1, trip.done + (dt * trip.rate) / trip.length);
    const u = trip.done;
    // Eases away and in, but leaves promptly, so the push is felt at once.
    const p = (trip.at = lerp(trip.from, trip.to, u + (smooth(0, 1, u) - u) * 0.6));
    go(p);
    put = scrollY;
    if (u === 1) trip = null;
    return p;
  }

  /* Left between two places, by the scrollbar say: carry on to one of them. */
  function settle() {
    if (!live() || trip) return;
    const p = scrolled();
    if (settled(p)) return;
    let i = 0;
    while (i < 4 && places[i + 1] < p) i++;
    const share = (p - places[i]) / (places[i + 1] - places[i]);
    to(places[share > (leaning > 0 ? 0.15 : 0.85) ? i + 1 : i]);
  }
  const rest = () => {
    clearTimeout(waiting);
    waiting = setTimeout(settle, 350);
  };

  addEventListener('scroll', () => {
    if (!live() || (trip && Math.abs(scrollY - put) <= 4)) return;
    trip = null; // the reader has taken over
    const p = scrolled();
    if (p !== seen) leaning = Math.sign(p - seen);
    seen = p;
    rest();
  }, { passive: true });

  // A card with more to read keeps its own scrolling.
  const inside = (target, way) => {
    const card = target.closest?.('.card');
    return !!card && (way > 0 ? card.scrollTop + card.clientHeight < card.scrollHeight - 1 : card.scrollTop > 0);
  };

  // Wheel and trackpad: one push is one trip, however long the swipe coasts.
  let pushed = 0;
  let heard = 0;
  let used = false;
  addEventListener('wheel', (e) => {
    if (!live() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    if (!d) return;
    if (e.timeStamp - heard > 220 || (Math.abs(d) > 4 && d * pushed < 0)) {
      pushed = 0;
      used = false;
    }
    heard = e.timeStamp;
    if (inside(e.target, Math.sign(d))) return void (used = true);
    e.preventDefault();
    pushed += d;
    if (used || Math.abs(pushed) < 40) return;
    used = true;
    step(Math.sign(pushed));
  }, { passive: false });

  // Touch: one swipe up or down. Two fingers, or a zoomed page, move as usual.
  let touch = null;
  addEventListener('touchstart', (e) => {
    touch = e.touches.length === 1 ? { y: e.touches[0].clientY, card: false, used: false } : null;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!touch || !live() || e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01) return;
    const dy = touch.y - e.touches[0].clientY;
    if (touch.card || (dy && inside(e.target, Math.sign(dy)))) return void (touch.card = true);
    if (e.cancelable) e.preventDefault();
    if (touch.used || Math.abs(dy) < 30) return;
    touch.used = true;
    step(Math.sign(dy));
  }, { passive: false });

  // Home and End still jump, as anywhere.
  const KEYS = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
  addEventListener('keydown', (e) => {
    let way = KEYS[e.key];
    if (!way || !live() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ') {
      if (e.target.closest?.('button, a, summary')) return; // space presses these
      if (e.shiftKey) way = -1;
    }
    if (inside(e.target, way)) return;
    e.preventDefault();
    if (!e.repeat) step(way);
  });

  return {
    to,
    step,
    advance,
    stop,
    busy: () => !!trip,
    heading: () => nearest(trip ? trip.to : scrolled()),
  };
}
