import { useEffect, useState } from 'react';

/** Ambient rising bubbles. Generated after mount so SSR and client HTML match (no hydration warning). */
export default function Bubbles({ count = 9, bigSide }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    setItems(
      Array.from({ length: count }, () => ({
        s: 8 + Math.random() * 26,
        l: Math.random() * 92,
        d: 5 + Math.random() * 6,
        delay: -Math.random() * 8,
      }))
    );
  }, [count]);

  const side = bigSide === 'right' ? 'right' : 'left';
  return (
    <div className="lq-bubs" aria-hidden="true">
      {bigSide && (
        <>
          <i
            className="lq-b lq-big"
            style={{ width: '26%', aspectRatio: '1', [side]: '22%', bottom: '14%' }}
          />
          <i
            className="lq-b lq-big"
            style={{
              width: '44%',
              aspectRatio: '1',
              [side]: '-12%',
              bottom: '-14%',
              animationDelay: '-2s',
            }}
          />
          <i
            className="lq-b lq-big"
            style={{
              width: '17%',
              aspectRatio: '1',
              [side]: '50%',
              bottom: '-4%',
              animationDelay: '-4s',
            }}
          />
        </>
      )}
      {items.map((b, i) => (
        <i
          key={i}
          className="lq-b"
          style={{
            width: b.s,
            height: b.s,
            left: `${b.l}%`,
            bottom: -40,
            animationDuration: `${b.d}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
