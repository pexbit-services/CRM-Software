import { useEffect, useState } from 'react';
import SplashCursor from '../react-bits/SplashCursor/SplashCursor';
import Aurora from '../react-bits/Aurora/Aurora';
import Particles from '../react-bits/Particles/Particles';
import {
  MKT_AURORA_STOPS,
  MKT_PARTICLE_COLORS,
  MKT_SPLASH_COLORS,
} from '../../constants/marketingBrand';

/**
 * Soft React Bits atmosphere — logo purple kept subtle so content stays readable.
 */
export default function MarketingBitsFx({ theme = 'dark' }) {
  const [allowHeavy, setAllowHeavy] = useState(false);
  const isLight = theme === 'light';

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(pointer: fine)');
    const sync = () => setAllowHeavy(!reduce.matches && fine.matches);
    sync();
    reduce.addEventListener('change', sync);
    fine.addEventListener('change', sync);
    return () => {
      reduce.removeEventListener('change', sync);
      fine.removeEventListener('change', sync);
    };
  }, []);

  return (
    <>
      <div className="mkt-bits-aurora" aria-hidden="true">
        <Aurora
          colorStops={MKT_AURORA_STOPS}
          amplitude={0.85}
          blend={0.4}
          height={0.55}
          glow={0.45}
          brightness={isLight ? 0.35 : 0.55}
          layers={1}
          opacity={isLight ? 0.22 : 0.38}
          lightMode={isLight}
        />
      </div>

      <div className="mkt-bits-particles" aria-hidden="true">
        <Particles
          particleCount={allowHeavy ? 48 : 22}
          particleSpread={14}
          speed={0.04}
          particleColors={MKT_PARTICLE_COLORS}
          moveParticlesOnHover={allowHeavy}
          particleHoverFactor={0.45}
          alphaParticles
          particleBaseSize={48}
          sizeRandomness={0.7}
          glow={0.35}
          twinkle={0.2}
          connections={false}
          clickBurst={false}
          intro={false}
          opacity={isLight ? 0.18 : 0.28}
          lightMode={isLight}
        />
      </div>

      {allowHeavy ? (
        <SplashCursor
          colors={MKT_SPLASH_COLORS}
          rainbow={false}
          colorSpeed={0.35}
          intensity={isLight ? 0.28 : 0.4}
          size={0.55}
          force={0.55}
          swirl={1.6}
          trail={0.85}
          momentum={0.9}
          shading={0.7}
          glow={0.18}
          quality="low"
          clickSplash
          intro={false}
          theme={isLight ? 'light' : 'dark'}
          zIndex={4}
          className="mkt-bits-splash"
        />
      ) : null}
    </>
  );
}
