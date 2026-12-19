import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';

export function useLockedPexAi() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { closeSidebar } = useLayout();
  const [blocked, setBlocked] = useState(false);

  const openLocked = () => {
    if (!isAdmin) {
      setBlocked(true);
      return;
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024) closeSidebar();
    navigate('/settings?unlock=ai#plan-pex-ai');
  };

  return { blocked, setBlocked, openLocked };
}

export function LockedPexAiDialog({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="crm-confirm" role="presentation">
      <button
        type="button"
        className="crm-confirm__backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        className="crm-confirm__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pex-ai-locked-title"
      >
        <p id="pex-ai-locked-title" className="crm-confirm__body">
          Pex AI is not active for your company. Ask your Super Admin to unlock it.
        </p>
        <div className="crm-confirm__actions">
          <button type="button" className="btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LockedFeature({ children, className = '' }) {
  const { blocked, setBlocked, openLocked } = useLockedPexAi();
  return (
    <>
      <button type="button" className={className} onClick={openLocked}>
        {children}
      </button>
      <LockedPexAiDialog open={blocked} onClose={() => setBlocked(false)} />
    </>
  );
}
