/* Shared maze movement for DC Rat Race and DC Stories Maze: grid turning (buffered turns, instant reverse),
   chasers that pick a direction at each corner, and pad/swipe/arrow-key steering. */
(function () {
  const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]];
  window.Maze = {
    DIRS,
    // move an entity along open tiles; choose(e,c,r) picks a direction at tile centers for chasers
    move(e, dt, open, choose, onCenter) {
      let rem = e.sp * dt, guard = 0;
      while (rem > 1e-6 && guard++ < 8) {
        if (!choose && e.next && (e.dir[0] || e.dir[1]) && e.next[0] === -e.dir[0] && e.next[1] === -e.dir[1]) e.dir = e.next;
        const tc = Math.round(e.x), tr = Math.round(e.y);
        if (Math.abs(e.x - tc) < 1e-4 && Math.abs(e.y - tr) < 1e-4) {
          e.x = tc; e.y = tr;
          if (choose) e.dir = choose(e, tc, tr);
          else { if (e.next && open(tc + e.next[0], tr + e.next[1])) e.dir = e.next; if (!open(tc + e.dir[0], tr + e.dir[1])) e.dir = [0, 0]; }
          if (onCenter) onCenter(e, tc, tr);
          if (!e.dir[0] && !e.dir[1]) return;
        }
        let d;
        if (e.dir[0]) { const t = e.dir[0] > 0 ? Math.floor(e.x + 1e-6) + 1 : Math.ceil(e.x - 1e-6) - 1; d = Math.abs(t - e.x); }
        else { const t = e.dir[1] > 0 ? Math.floor(e.y + 1e-6) + 1 : Math.ceil(e.y - 1e-6) - 1; d = Math.abs(t - e.y); }
        const s = Math.min(rem, d); e.x += e.dir[0] * s; e.y += e.dir[1] * s; rem -= s;
        if (s >= d - 1e-9) { e.x = Math.round(e.x * 1e4) / 1e4; e.y = Math.round(e.y * 1e4) / 1e4; } else break;
      }
    },
    // chaser brain: toward target, away when scared, some randomness on Easy
    chooser(open, targetFn, randomness) {
      return (e, c, r) => {
        let opts = DIRS.filter(d => open(c + d[0], r + d[1]) && !(d[0] === -e.dir[0] && d[1] === -e.dir[1]));
        if (!opts.length) opts = DIRS.filter(d => open(c + d[0], r + d[1]));
        if (!opts.length) return [0, 0];
        if (Math.random() < (e.scared ? .2 : randomness)) return opts[Math.random() * opts.length | 0];
        const [tx, ty] = targetFn(e);
        const dist = d => Math.hypot(c + d[0] - tx, r + d[1] - ty);
        return opts.slice().sort((a, b) => e.scared ? dist(b) - dist(a) : dist(a) - dist(b))[0];
      };
    },
    // thumb pad / swipe / keys -> buffered turn
    steer(e, x, y) { if (Math.hypot(x, y) < .25) return; e.next = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]; },
    key(e, k) { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (m) e.next = m; },
    // connected-ness check used by the tests
    reachable(w, h, open, sc, sr) { const seen = new Set([sc + ',' + sr]), q = [[sc, sr]];
      while (q.length) { const [c, r] = q.shift(); for (const [dx, dy] of DIRS) { const k = (c + dx) + ',' + (r + dy); if (!seen.has(k) && open(c + dx, r + dy)) { seen.add(k); q.push([c + dx, r + dy]); } } }
      return seen; }
  };
})();
