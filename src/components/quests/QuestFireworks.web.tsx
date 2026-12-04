import type { CSSProperties } from 'react';

import '../ui/web-motion.css';

const bursts = [
  { x: '16%', y: '28%', delay: 80, color: '#ffcc67', radius: 125 },
  { x: '82%', y: '21%', delay: 240, color: '#ffeac0', radius: 105 },
  { x: '74%', y: '72%', delay: 490, color: '#e5945c', radius: 115 },
];

export function QuestFireworks() {
  return (
    <div className="lifequest-fireworks" aria-hidden="true">
      {bursts.map(({ x, y, delay, color, radius }) => (
        <div
          className="lifequest-burst"
          key={x}
          style={{ left: x, top: y, color, '--burst-delay': delay + 'ms' } as CSSProperties}
        >
          {Array.from({ length: 22 }, (_, index) => {
            const angle = index * Math.PI * 2 / 22;
            const distance = radius * (0.55 + ((index * 7) % 11) / 20);
            return (
              <i
                key={index}
                style={{
                  '--spark-x': Math.cos(angle) * distance + 'px',
                  '--spark-y': Math.sin(angle) * distance + 'px',
                  '--spark-angle': angle + 'rad',
                  '--spark-life': 850 + ((index * 71) % 440) + 'ms',
                } as CSSProperties}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
