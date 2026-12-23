import useLottie from '../hooks/useLottie';

const loadAnimation = () => import('../assets/loader.json');

/** The CRM loading animation. `size` is one of lg, sm or xs. */
export default function LottieLoader({ size = 'lg' }) {
  // The artwork is a wide strip inside a square canvas; crop the empty space.
  const box = useLottie(loadAnimation, 'xMidYMid slice');

  return (
    <span
      ref={box}
      className={`crm-loader crm-loader--${size}`}
      role="status"
      aria-label="Loading"
    />
  );
}
