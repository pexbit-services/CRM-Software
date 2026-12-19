import { useLayout } from '../../context/LayoutContext';
import { useAuth } from '../../context/AuthContext';
import PexAiOrb from './PexAiOrb';
import { LockedPexAiDialog, useLockedPexAi } from './LockedFeature';

/**
 * Topbar Pex AI entry.
 * Entitled → opens the chat dock.
 * Locked → Settings upgrade card, or the ask-your-admin dialog.
 */
export default function PexAiTopbarHost() {
  const { user } = useAuth();
  const { pexAiOpen, togglePexAi, closePexAi } = useLayout();
  const entitled = user?.aiEntitled === true;
  const { blocked, setBlocked, openLocked } = useLockedPexAi();

  const onOrbClick = () => {
    if (entitled) {
      togglePexAi();
      return;
    }
    closePexAi();
    openLocked();
  };

  return (
    <>
      <PexAiOrb locked={!entitled} active={pexAiOpen || blocked} onClick={onOrbClick} />
      <LockedPexAiDialog open={blocked} onClose={() => setBlocked(false)} />
    </>
  );
}
