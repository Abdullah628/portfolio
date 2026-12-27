import React, { useEffect, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { usePrefersReducedMotion } from '@hooks';

// An original AI agent, connected to the parts of the systems I build.
// The log lines are things my own projects really do.
const LOG = [
  { app: 'opsroi', text: 'call answered, job booked' },
  { app: 'techomart', text: 'order placed, invoice created' },
  { app: 'zenops', text: 'payment verified, file unlocked' },
  { app: 'my-meta', text: 'reel checked, waiting for approval' },
  { app: 'speakai', text: 'speech scored, feedback sent' },
];

const NODES = [
  { label: 'AI agents', x: 92, y: 92, color: '#f57dff', path: 'M92 92 C150 120 170 160 205 190' },
  { label: 'APIs', x: 468, y: 92, color: '#57cbff', path: 'M468 92 C410 120 390 160 355 190' },
  { label: 'Queues', x: 66, y: 250, color: '#ffd37a', path: 'M66 250 C110 250 130 250 168 252' },
  { label: 'Redis', x: 494, y: 250, color: '#ff8a7a', path: 'M494 250 C450 250 430 250 392 252' },
  { label: 'Postgres', x: 86, y: 404, color: '#7aa7ff', path: 'M86 404 C140 400 160 400 196 420' },
  { label: 'Docker', x: 474, y: 404, color: '#57cbff', path: 'M474 404 C420 400 400 400 364 420' },
];

const WAVE = [10, 20, 14, 28, 16, 22, 9];

const float = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
`;
const spin = keyframes`
  to { transform: rotate(360deg); }
`;
const blink = keyframes`
  0%, 93%, 100% { transform: scaleY(1); }
  96% { transform: scaleY(0.08); }
`;
const talk = keyframes`
  0%, 100% { transform: scaleY(0.35); }
  50% { transform: scaleY(1); }
`;
const glow = keyframes`
  0%, 100% { opacity: 0.55; }
  50% { opacity: 0.95; }
`;
const enter = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
`;

const StyledAgent = styled.div`
  position: relative;
  width: 100%;

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .halo {
    animation: ${glow} 5s ease-in-out infinite;
  }
  .ring {
    transform-origin: 280px 270px;
    animation: ${spin} 60s linear infinite;
  }
  .ring.reverse {
    animation-duration: 44s;
    animation-direction: reverse;
  }
  .body {
    animation: ${float} 6s ease-in-out infinite;
  }
  .look {
    transition: transform 0.25s ease-out;
  }
  .eye {
    transform-box: fill-box;
    transform-origin: center;
    animation: ${blink} 5s infinite;
  }
  .bar {
    transform-box: fill-box;
    transform-origin: center;
    animation: ${talk} 0.9s ease-in-out infinite;
  }
  .node text {
    fill: var(--lightest-slate);
    font-family: var(--font-mono);
    font-size: 14px;
  }

  .log {
    display: flex;
    align-items: baseline;
    gap: 10px;
    width: min(400px, 94%);
    min-height: 46px;
    margin: -14px auto 0;
    padding: 12px 16px;
    border: 1px solid var(--lightest-navy);
    border-radius: 8px;
    background: var(--light-navy);
    color: var(--light-slate);
    font-family: var(--font-mono);
    font-size: var(--fz-xs);
    line-height: 1.5;
  }
  .log-line {
    animation: ${enter} 0.35s ease-out;
  }
  .log-app {
    color: var(--green);
  }
  .log-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--green);
    animation: ${glow} 2s ease-in-out infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    .log-line {
      animation: none !important;
      transition: none !important;
    }
  }
`;

const HeroAgent = () => {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [line, setLine] = useState(0);

  // The eyes follow the pointer.
  useEffect(() => {
    if (reduced) {
      return;
    }
    let frame = 0;
    const onMove = e => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!wrap.current) {
          return;
        }
        const box = wrap.current.getBoundingClientRect();
        const dx = (e.clientX - (box.left + box.width / 2)) / window.innerWidth;
        const dy = (e.clientY - (box.top + box.height / 2)) / window.innerHeight;
        const clamp = v => Math.max(-1, Math.min(1, v * 2));
        setLook({ x: clamp(dx) * 12, y: clamp(dy) * 7 });
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, [reduced]);

  useEffect(() => {
    if (reduced) {
      return;
    }
    const timer = setInterval(() => setLine(n => (n + 1) % LOG.length), 3200);
    return () => clearInterval(timer);
  }, [reduced]);

  return (
    <StyledAgent ref={wrap}>
      <svg
        viewBox="0 0 560 520"
        role="img"
        aria-label="An AI agent connected to APIs, queues, databases and containers">
        <defs>
          <radialGradient id="agent-halo">
            <stop offset="0" stopColor="#64ffda" stopOpacity="0.32" />
            <stop offset="0.55" stopColor="#57cbff" stopOpacity="0.1" />
            <stop offset="1" stopColor="#57cbff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="agent-shell" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f1f7ff" />
            <stop offset="0.55" stopColor="#b9c9ea" />
            <stop offset="1" stopColor="#6d82b3" />
          </linearGradient>
          <linearGradient id="agent-suit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2c4272" />
            <stop offset="1" stopColor="#142444" />
          </linearGradient>
          <linearGradient id="agent-visor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1d3a" />
            <stop offset="1" stopColor="#030b18" />
          </linearGradient>
          <filter id="agent-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle className="halo" cx="280" cy="270" r="270" fill="url(#agent-halo)" />
        <g fill="none" stroke="#64ffda">
          <circle
            className="ring"
            cx="280"
            cy="270"
            r="222"
            strokeOpacity="0.28"
            strokeDasharray="3 13"
            strokeWidth="2"
          />
          <circle
            className="ring reverse"
            cx="280"
            cy="270"
            r="176"
            strokeOpacity="0.22"
            strokeDasharray="70 26 8 26"
            strokeWidth="1.5"
          />
        </g>

        {NODES.map(({ label, path, color }, i) => (
          <g key={label}>
            <path d={path} fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1.5" />
            {!reduced && (
              <circle r="4" fill={color} filter="url(#agent-glow)">
                <animateMotion
                  dur={`${2.4 + i * 0.35}s`}
                  repeatCount="indefinite"
                  path={path}
                  keyPoints={i % 2 ? '1;0' : '0;1'}
                  keyTimes="0;1"
                  calcMode="linear"
                />
              </circle>
            )}
          </g>
        ))}

        <g className="body">
          {/* shoulders */}
          <path
            d="M128 492 C132 424 172 398 236 388 H324 C388 398 428 424 432 492 C340 512 220 512 128 492 Z"
            fill="url(#agent-suit)"
            stroke="#4a66a3"
            strokeWidth="2"
          />
          <path
            d="M236 388 L280 430 L324 388"
            fill="none"
            stroke="#64ffda"
            strokeOpacity="0.7"
            strokeWidth="2.5"
          />
          <path d="M246 350 H314 V392 L280 420 L246 392 Z" fill="#1b2e55" />
          {/* my logo as the badge */}
          <g fill="none" stroke="#64ffda" strokeWidth="3" strokeLinejoin="round">
            <path d="M280 438 L302 450.500 V474 L280 486 L258 474 V450.500 Z" />
            <path d="M271 474 L280 450 L289 474 M274.500 466 H285.500" strokeLinecap="round" />
          </g>

          {/* head */}
          <path
            d="M268 116 Q280 109 292 116 L372 160 Q386 168 386 184 V292 Q386 308 372 316 L296 358 Q280 366 264 358 L188 316 Q174 308 174 292 V184 Q174 168 188 160 Z"
            fill="url(#agent-shell)"
          />
          <path
            d="M280 112 V160 M188 162 L232 186 M372 162 L328 186"
            stroke="#8ea3cf"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="280" cy="140" r="6" fill="#64ffda" filter="url(#agent-glow)" />

          {/* headset */}
          <path
            d="M170 226 C160 60 400 60 390 226"
            fill="none"
            stroke="#22365f"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <rect x="152" y="212" width="32" height="76" rx="15" fill="#22365f" />
          <rect x="376" y="212" width="32" height="76" rx="15" fill="#22365f" />
          <rect x="159" y="230" width="5" height="40" rx="2.500" fill="#64ffda" />
          <rect x="396" y="230" width="5" height="40" rx="2.500" fill="#64ffda" />
          <path
            d="M168 286 C168 336 196 350 226 346"
            fill="none"
            stroke="#22365f"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <rect x="218" y="338" width="26" height="14" rx="7" fill="#64ffda" />

          {/* visor */}
          <rect
            x="198"
            y="190"
            width="164"
            height="118"
            rx="36"
            fill="url(#agent-visor)"
            stroke="#64ffda"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <path
            d="M222 204 H300"
            stroke="#ffffff"
            strokeOpacity="0.16"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <g className="look" style={{ transform: `translate(${look.x}px, ${look.y}px)` }}>
            <g fill="#64ffda" filter="url(#agent-glow)">
              <rect className="eye" x="233" y="218" width="18" height="34" rx="9" />
              <rect className="eye" x="309" y="218" width="18" height="34" rx="9" />
            </g>
            <g fill="#57cbff">
              {WAVE.map((h, i) => (
                <rect
                  key={i}
                  className="bar"
                  x={247 + i * 10}
                  y={278 - h / 2}
                  width="5"
                  height={h}
                  rx="2.500"
                  style={{ animationDelay: `${i * 0.11}s` }}
                />
              ))}
            </g>
          </g>
        </g>

        {NODES.map(({ label, x, y, color }) => {
          const w = label.length * 8.6 + 42;
          return (
            <g className="node" key={label} transform={`translate(${x - w / 2} ${y - 18})`}>
              <rect
                width={w}
                height="36"
                rx="18"
                fill="#112240"
                stroke={color}
                strokeOpacity="0.6"
              />
              <circle cx="19" cy="18" r="4.500" fill={color} />
              <text x="31" y="23">
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="log" aria-hidden="true">
        <span className="log-dot" />
        <span className="log-line" key={line}>
          <span className="log-app">{LOG[line].app}</span> {LOG[line].text}
        </span>
      </div>
    </StyledAgent>
  );
};

export default HeroAgent;
