import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { usePrefersReducedMotion } from '@hooks';

// A small fault-tolerant system that visitors can try to break.
// Requests wait in a queue, three servers handle them, a database stores the result.
// Click a server and it goes down: its unfinished work returns to the queue and the
// other servers pick it up, so no request is ever lost.

// ---- Isometric drawing -------------------------------------------------------

const UNIT = 41;
const ORIGIN = { x: 196, y: 92 };

const iso = (x, y, z = 0) => [
  ORIGIN.x + (x - y) * 0.866 * UNIT,
  ORIGIN.y + (x + y) * 0.5 * UNIT - z * UNIT,
];
const points = list =>
  list
    .map(p =>
      iso(...p)
        .map(n => n.toFixed(1))
        .join(','),
    )
    .join(' ');

// The three visible faces of a box.
const box = (x, y, z, w, d, h) => ({
  top: points([
    [x, y, z + h],
    [x + w, y, z + h],
    [x + w, y + d, z + h],
    [x, y + d, z + h],
  ]),
  left: points([
    [x, y + d, z + h],
    [x + w, y + d, z + h],
    [x + w, y + d, z],
    [x, y + d, z],
  ]),
  right: points([
    [x + w, y, z + h],
    [x + w, y + d, z + h],
    [x + w, y + d, z],
    [x + w, y, z],
  ]),
});

// ---- The layout of the system ------------------------------------------------

const MID = 3; // the queue and the database sit on this line
const QUEUE_END = 2.7;
const SLOT = 0.52;
const SLOTS = 7;
const SERVER = { x: 5.3, size: 1.5, slabs: 4, slab: 0.46, gap: 0.16 };
const SERVERS = [0.3, 3, 5.7].map((y, id) => ({ id, y, name: `Server ${id + 1}` }));
const DB = { x: 10.2, r: 0.95 };

const pathIn = y => [
  [QUEUE_END, MID],
  [3.9, MID],
  [3.9, y],
  [SERVER.x + 0.3, y],
];
const pathOut = y => [
  [SERVER.x + SERVER.size - 0.1, y],
  [8, y],
  [8, MID],
  [DB.x - 0.4, MID],
];

const pathLength = path =>
  path
    .slice(1)
    .reduce((sum, [x, y], i) => sum + Math.abs(x - path[i][0]) + Math.abs(y - path[i][1]), 0);

const pointAt = (path, distance) => {
  let left = Math.max(0, distance);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const len = Math.abs(bx - ax) + Math.abs(by - ay);
    if (len > 0 && left <= len) {
      return [ax + ((bx - ax) * left) / len, ay + ((by - ay) * left) / len];
    }
    left -= len;
  }
  return path[path.length - 1];
};

// ---- Timing (seconds, and floor units per second) ----------------------------

const SPEED = 3.4;
const ARRIVE_EVERY = 0.62;
const DISPATCH_EVERY = 0.34;
const WORK_TIME = 0.7;
const PER_SERVER = 2;
const DOWN_TIME = 5;
const DEMO_EVERY = 9;
const POOL = 26;

const slotPosition = i => ({
  x: QUEUE_END - 0.3 - (i % SLOTS) * SLOT,
  z: 0.16 + Math.floor(i / SLOTS) * 0.36,
});

const createSim = () => ({
  packets: [0, 1].map(i => ({ phase: 'queue', x: slotPosition(i).x, node: 0, d: 0, t: 0 })),
  down: [0, 0, 0],
  sinceArrival: 0,
  sinceDispatch: 0,
  sinceDemo: 3,
  next: 0,
  stored: 0,
});

const failServer = (sim, id) => {
  sim.down[id] = DOWN_TIME;
  sim.packets.forEach(p => {
    if (p.node === id && (p.phase === 'in' || p.phase === 'work')) {
      p.phase = 'back';
    }
  });
};

const step = (sim, dt) => {
  sim.down = sim.down.map(t => Math.max(0, t - dt));

  // New requests arrive, and hold off while the queue is full.
  sim.sinceArrival += dt;
  const unassigned = sim.packets.filter(p => p.phase === 'queue' || p.phase === 'back').length;
  if (sim.sinceArrival > ARRIVE_EVERY && unassigned < SLOTS && sim.packets.length < POOL) {
    sim.sinceArrival = 0;
    sim.packets.push({ phase: 'queue', x: -1.7, node: 0, d: 0, t: 0 });
  }

  // The first waiting request goes to the next healthy server with room.
  sim.sinceDispatch += dt;
  const first = sim.packets.find(p => p.phase === 'queue');
  if (first && sim.sinceDispatch > DISPATCH_EVERY && first.x > QUEUE_END - 0.5) {
    for (let i = 0; i < SERVERS.length; i++) {
      const id = (sim.next + i) % SERVERS.length;
      const load = sim.packets.filter(
        p => p.node === id && (p.phase === 'in' || p.phase === 'work'),
      ).length;
      if (!sim.down[id] && load < PER_SERVER) {
        Object.assign(first, { phase: 'in', node: id, d: 0, t: 0 });
        sim.next = id + 1;
        sim.sinceDispatch = 0;
        break;
      }
    }
  }

  let slot = 0;
  const returned = [];
  sim.packets.forEach(p => {
    const { y } = SERVERS[p.node];
    if (p.phase === 'queue') {
      const target = slotPosition(slot++).x;
      const move = SPEED * dt;
      p.x += Math.max(-move, Math.min(move, target - p.x));
    } else if (p.phase === 'in') {
      p.d += SPEED * dt;
      if (p.d >= pathLength(pathIn(y))) {
        p.phase = 'work';
        p.t = 0;
      }
    } else if (p.phase === 'work') {
      p.t += dt;
      if (p.t > WORK_TIME) {
        p.phase = 'out';
        p.d = 0;
      }
    } else if (p.phase === 'back') {
      p.d -= SPEED * 1.5 * dt;
      if (p.d <= 0) {
        Object.assign(p, { phase: 'queue', x: QUEUE_END, d: 0, t: 0 });
        returned.push(p);
      }
    } else if (p.phase === 'out') {
      p.d += SPEED * dt;
      if (p.d >= pathLength(pathOut(y))) {
        p.phase = 'stored';
        sim.stored += 1;
      }
    }
  });

  // Work that came back goes to the front of the line.
  sim.packets = [...returned, ...sim.packets.filter(p => !returned.includes(p))].filter(
    p => p.phase !== 'stored',
  );
};

// ---- Styles ------------------------------------------------------------------

const StyledSystem = styled.div`
  width: 100%;

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .route {
    fill: none;
    stroke: #2f4770;
    stroke-width: 3;
    stroke-linejoin: round;
    transition: opacity 0.3s ease;
  }
  .route.off {
    opacity: 0.3;
  }

  .label {
    fill: var(--light-slate);
    font-family: var(--font-sans);
    font-size: 20px;
  }

  .top {
    fill: #5273ad;
  }
  .left {
    fill: #21396a;
  }
  .right {
    fill: #305089;
  }
  .plate {
    fill: var(--light-navy);
    stroke: var(--lightest-navy);
    stroke-width: 1.5;
    transition: stroke 0.2s ease;
  }

  .server {
    cursor: pointer;
    outline: none;
  }
  .server .hit {
    fill: transparent;
  }
  .server polygon {
    transition: fill 0.3s ease, stroke 0.2s ease;
  }
  .server .slab {
    transition: transform 0.35s cubic-bezier(0.5, 0, 0.75, 0.4);
  }
  .server .light {
    fill: var(--green);
  }
  .server:hover .plate,
  .server:focus .plate {
    stroke: var(--green);
  }
  .server:focus-visible .plate {
    stroke-width: 4;
  }
  .server.down {
    cursor: default;
  }
  .server.down .top {
    fill: #1d2c4b;
  }
  .server.down .left {
    fill: #121f3a;
  }
  .server.down .right {
    fill: #172644;
  }
  .server.down .light {
    fill: #ff8a7a;
  }
  .server.down .plate {
    stroke: #ff8a7a;
  }

  .disc-side {
    fill: #2a5590;
  }
  .disc-top {
    fill: #5b95d6;
  }

  .packet .top {
    fill: #a9ffea;
  }
  .packet .left {
    fill: #2fbf9f;
  }
  .packet .right {
    fill: var(--green);
  }

  .status {
    margin: 12px 0 0;
    max-width: none;
    min-height: 3em;
    color: var(--light-slate);
    font-size: var(--fz-lg);
    line-height: 1.5;
    text-align: center;
  }
  .status span {
    display: block;
    color: var(--slate);
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: reduce) {
    .server .slab,
    .server polygon,
    .route {
      transition: none;
    }
  }
`;

// ---- Pieces ------------------------------------------------------------------

/* eslint-disable react/prop-types */
const Box = ({ at }) => {
  const faces = box(...at);
  return (
    <>
      <polygon className="left" points={faces.left} />
      <polygon className="right" points={faces.right} />
      <polygon className="top" points={faces.top} />
    </>
  );
};

const Server = ({ server, isDown, onFail }) => {
  const { x, size, slabs, slab, gap } = SERVER;
  const y = server.y - size / 2;
  const height = slabs * (slab + gap);
  const fail = () => !isDown && onFail(server.id);
  const onKeyDown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fail();
    }
  };
  const hit = box(x, y, 0, size, size, height);

  return (
    <g
      className={`server${isDown ? ' down' : ''}`}
      role="button"
      tabIndex={0}
      aria-disabled={isDown}
      aria-label={isDown ? `${server.name} is down` : `Take ${server.name} down`}
      onClick={fail}
      onKeyDown={onKeyDown}>
      <polygon className="plate" points={box(x - 0.2, y - 0.2, 0, size + 0.4, size + 0.4, 0).top} />
      {Array.from({ length: slabs }, (_, i) => {
        const z = gap / 2 + i * (slab + gap);
        const lightZ = z + slab * 0.36;
        const light = (from, to) => box(x, y + from, lightZ, size, to - from, slab * 0.28).right;
        return (
          <g
            key={i}
            className="slab"
            style={{
              transform: `translateY(${isDown ? (gap / 2 + i * gap) * UNIT : 0}px)`,
              transitionDelay: `${i * 40}ms`,
            }}>
            <Box at={[x, y, z, size, size, slab]} />
            <polygon className="light" points={light(size - 0.42, size - 0.2)} />
            <polygon className="left" points={light(0.2, size - 0.62)} />
          </g>
        );
      })}
      <polygon className="hit" points={hit.left} />
      <polygon className="hit" points={hit.right} />
      <polygon className="hit" points={hit.top} />
    </g>
  );
};
/* eslint-enable react/prop-types */

const Database = () => {
  const rx = DB.r * 1.2247 * UNIT;
  const ry = DB.r * 0.7071 * UNIT;
  const h = 0.42 * UNIT;
  return (
    <g>
      {[0, 1, 2].map(i => {
        const [cx, cy] = iso(DB.x, MID, 0.1 + i * 0.56);
        return (
          <g key={i}>
            <path
              className="disc-side"
              d={`M${cx - rx} ${cy - h} V${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} V${cy - h} Z`}
            />
            <ellipse className="disc-top" cx={cx} cy={cy - h} rx={rx} ry={ry} />
          </g>
        );
      })}
    </g>
  );
};

const Packets = React.forwardRef((_, ref) => (
  <g ref={ref} pointerEvents="none">
    {Array.from({ length: POOL }, (_, i) => (
      <g key={i} className="packet" visibility="hidden">
        <Box at={[-0.15, -0.15, 0, 0.3, 0.3, 0.3]} />
      </g>
    ))}
  </g>
));
Packets.displayName = 'Packets';

// ---- The component -----------------------------------------------------------

const HeroSystem = () => {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef(null);
  const behind = useRef(null);
  const front = useRef(null);
  const sim = useRef(null);
  const touched = useRef(false);
  const [down, setDown] = useState([false, false, false]);
  const [stored, setStored] = useState(0);

  if (!sim.current) {
    sim.current = createSim();
  }

  const syncDown = useCallback(() => {
    const now = sim.current.down.map(Boolean);
    setDown(prev => (prev.every((v, i) => v === now[i]) ? prev : now));
  }, []);

  const draw = useCallback(() => {
    // Requests going in pass behind the servers, results come out in front.
    const used = [0, 0];
    const layers = [behind.current, front.current];
    let slot = 0;

    const put = (layer, x, y, z, opacity = 1) => {
      const el = layers[layer].children[used[layer]++];
      if (!el) {
        return;
      }
      const [px, py] = iso(x, y, z);
      el.setAttribute('transform', `translate(${px - ORIGIN.x} ${py - ORIGIN.y})`);
      el.setAttribute('opacity', opacity);
      el.setAttribute('visibility', 'visible');
    };

    const waiting = [];
    sim.current.packets.forEach(p => {
      const { y } = SERVERS[p.node];
      if (p.phase === 'queue') {
        const { z } = slotPosition(slot++);
        waiting.push([p.x, z]);
      } else if (p.phase === 'in' || p.phase === 'back') {
        put(0, ...pointAt(pathIn(y), p.d), 0.05);
      } else if (p.phase === 'out') {
        put(1, ...pointAt(pathOut(y), p.d), 0.05);
      }
    });
    waiting
      .sort((a, b) => a[1] - b[1] || a[0] - b[0])
      .forEach(([x, z]) => put(0, x, MID, z, Math.max(0, Math.min(1, (x + 1.7) * 2))));

    layers.forEach((layer, i) => {
      for (let n = used[i]; n < layer.children.length; n++) {
        layer.children[n].setAttribute('visibility', 'hidden');
      }
    });
  }, []);

  useEffect(() => {
    if (reduced) {
      draw();
      return;
    }

    let frame = 0;
    let last = 0;
    const tick = time => {
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
      last = time;
      const s = sim.current;

      // Until someone tries it, a server fails by itself now and then.
      s.sinceDemo += dt;
      if (!touched.current && s.sinceDemo > DEMO_EVERY) {
        s.sinceDemo = 0;
        failServer(s, s.next % SERVERS.length);
      }

      step(s, dt);
      draw();
      syncDown();
      setStored(s.stored);
      frame = requestAnimationFrame(tick);
    };

    // Only run while the hero is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) {
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(wrap.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced, draw, syncDown]);

  // Without the animation loop, servers still go down and restart, just without motion.
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onFail = id => {
    touched.current = true;
    failServer(sim.current, id);
    syncDown();
    if (reduced) {
      timers.current.push(
        setTimeout(() => {
          sim.current.down[id] = 0;
          syncDown();
        }, DOWN_TIME * 1000),
      );
    }
  };

  const downNames = SERVERS.filter(s => down[s.id]).map(s => s.name);
  let message = 'Click a server to take it down.';
  if (downNames.length === 1) {
    message = `${downNames[0]} is down. The others take over its work.`;
  } else if (downNames.length === 2) {
    message = 'Two servers are down. One keeps things going.';
  } else if (downNames.length === 3) {
    message = 'Everything is down. Requests wait until a server restarts.';
  }

  const route = path => points(path.map(([x, y]) => [x, y, 0]));
  const [queueX, queueY] = iso(0.6, MID + 0.45);
  const [dbX, dbY] = iso(DB.x, MID);

  return (
    <StyledSystem ref={wrap}>
      <svg
        viewBox="22 68 484 362"
        role="group"
        aria-label="A working model of a fault-tolerant system: a queue, three servers and a database">
        {SERVERS.map(({ id, y }) => (
          <g key={id} className={`route${down[id] ? ' off' : ''}`}>
            <polyline points={route(pathIn(y))} />
            <polyline points={route(pathOut(y))} />
          </g>
        ))}

        <Box at={[-1.4, MID - 0.32, 0, QUEUE_END + 1.4, 0.64, 0.14]} />
        <Packets ref={behind} />
        {SERVERS.map(server => (
          <Server key={server.id} server={server} isDown={down[server.id]} onFail={onFail} />
        ))}
        <Packets ref={front} />
        <Database />

        <text className="label" x={queueX} y={queueY + 26} textAnchor="end">
          Queue
        </text>
        <text className="label" x={dbX} y={dbY + 54} textAnchor="middle">
          Database
        </text>
      </svg>

      <p className="status">
        {message}
        {!reduced && (
          <span>
            {stored} {stored === 1 ? 'request' : 'requests'} handled, 0 lost
          </span>
        )}
      </p>
    </StyledSystem>
  );
};

export default HeroSystem;
