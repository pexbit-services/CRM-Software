import { useEffect, useRef } from 'react';

/** Fetched on first use, and kept out of the main bundle. */
const loadPlayer = () => import('lottie-web/build/player/lottie_light');

/**
 * Plays an animation inside the returned element.
 * `loadData` must be a stable function that resolves to the animation JSON.
 */
export default function useLottie(loadData, preserveAspectRatio = 'xMidYMid meet') {
  const box = useRef(null);

  useEffect(() => {
    let player;
    let gone = false;
    Promise.all([loadPlayer(), loadData()])
      .then(([{ default: lottie }, { default: data }]) => {
        if (gone) return;
        player = lottie.loadAnimation({
          container: box.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          // The player edits the data it is given, so each copy gets its own.
          animationData: JSON.parse(JSON.stringify(data)),
          rendererSettings: { preserveAspectRatio },
        });
      })
      .catch(() => {
        /* the animation is decoration; the text around it still explains the state */
      });
    return () => {
      gone = true;
      player?.destroy();
    };
  }, [loadData, preserveAspectRatio]);

  return box;
}
