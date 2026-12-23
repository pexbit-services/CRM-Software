import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import TopbarWorkDesk from './TopbarWorkDesk';

/** Phone and tablet entry to the same work desk shown in the desktop topbar. */
export default function MobileDeskDrawer() {
  const [open, setOpen] = useState(false);
  const { key } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [key]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="desk-drawer-btn"
        aria-label="Open work desk"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Work desk"
        onClick={() => setOpen(true)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z" />
        </svg>
      </button>
      {open
        ? createPortal(
            <div className="desk-drawer" role="dialog" aria-modal="true" aria-label="Work desk">
              <button
                type="button"
                className="desk-drawer__backdrop"
                aria-label="Close work desk"
                onClick={() => setOpen(false)}
              />
              <div className="desk-drawer__panel">
                <div className="desk-drawer__head">
                  <h2>Work desk</h2>
                  <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
                    ×
                  </button>
                </div>
                <TopbarWorkDesk />
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
