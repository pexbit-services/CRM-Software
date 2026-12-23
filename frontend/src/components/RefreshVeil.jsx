import { createContext, useContext } from 'react';
import LottieLoader from './LottieLoader';

/** True while the page around a widget is refreshing. */
export const BusyContext = createContext(false);

/** Covers the card it is placed in with the loader while that refresh runs. */
export default function RefreshVeil() {
  if (!useContext(BusyContext)) return null;
  return (
    <div className="loader-veil">
      <LottieLoader size="sm" />
    </div>
  );
}
