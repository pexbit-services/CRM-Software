import { createContext, useContext, useEffect, useState } from 'react';

const LayoutContext = createContext(null);

function getInitialSidebarOpen() {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem('crm-sidebar-open');
  if (saved !== null) return saved === 'true';
  return window.innerWidth >= 1024;
}

export function LayoutProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(getInitialSidebarOpen);
  const [pexAiOpen, setPexAiOpen] = useState(false);
  const [pexAiSeed, setPexAiSeed] = useState('');

  useEffect(() => {
    localStorage.setItem('crm-sidebar-open', String(sidebarOpen));
  }, [sidebarOpen]);

  /* Refresh and iOS back-forward restore must not reopen Pex AI. */
  useEffect(() => {
    const closeAfterReload = () => {
      const nav = performance.getEntriesByType?.('navigation')?.[0];
      if (nav?.type === 'reload') setPexAiOpen(false);
    };
    closeAfterReload();
    const onPageShow = (event) => {
      if (event.persisted) setPexAiOpen(false);
      closeAfterReload();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const toggleSidebar = () => setSidebarOpen((o) => !o);
  const closeSidebar = () => setSidebarOpen(false);
  const openSidebar = () => setSidebarOpen(true);

  const openPexAi = (question = '') => {
    setPexAiSeed(String(question || ''));
    setPexAiOpen(true);
  };
  const closePexAi = () => {
    /* Blur focus before aria-hidden so assistive tech / console stay clean */
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active?.closest?.('.pex-ai-dock') && typeof active.blur === 'function') {
      active.blur();
    }
    setPexAiOpen(false);
  };
  const togglePexAi = () => {
    setPexAiOpen((o) => {
      if (o) {
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        if (active?.closest?.('.pex-ai-dock') && typeof active.blur === 'function') {
          active.blur();
        }
      }
      return !o;
    });
  };

  return (
    <LayoutContext.Provider
      value={{
        sidebarOpen,
        toggleSidebar,
        closeSidebar,
        openSidebar,
        pexAiOpen,
        pexAiSeed,
        openPexAi,
        closePexAi,
        togglePexAi,
      }}
    >
      {children}
    </LayoutContext.Provider>
  );
}

export const useLayout = () => useContext(LayoutContext);
