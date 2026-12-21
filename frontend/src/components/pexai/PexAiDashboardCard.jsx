import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';
import LockedFeature from './LockedFeature';

const SIDE_KEY = 'crm-pex-ai-widget-side';

export function readPexAiWidgetSide() {
  try {
    return localStorage.getItem(SIDE_KEY) === 'left' ? 'left' : 'right';
  } catch {
    return 'right';
  }
}

export function savePexAiWidgetSide(side) {
  try {
    localStorage.setItem(SIDE_KEY, side === 'left' ? 'left' : 'right');
  } catch {
    /* ignore */
  }
}

export default function PexAiDashboardCard({ onMoveSide }) {
  const { user } = useAuth();
  const { openPexAi } = useLayout();
  const entitled = user?.aiEntitled === true;

  const startDrag = (event) => {
    event.dataTransfer.setData('text/pex-ai-side', 'pex-ai');
    event.dataTransfer.effectAllowed = 'move';
  };

  const dropByPointer = (event) => {
    const node = document.elementFromPoint(event.clientX, event.clientY);
    if (node?.closest('.dash-v2__aside')) onMoveSide?.('right');
    else if (node?.closest('.dash-v2__main')) onMoveSide?.('left');
  };

  const startPointerDrag = () => {
    const finish = (event) => {
      window.removeEventListener('pointerup', finish);
      dropByPointer(event);
    };
    window.addEventListener('pointerup', finish);
  };

  if (!entitled) {
    return (
      <section
        className="dash-v2__card pex-ai-card pex-ai-card--locked pex-ai-widget"
        aria-label="Pex AI locked"
        draggable
        onDragStart={startDrag}
      >
        <button
          type="button"
          className="pex-ai-widget__handle"
          aria-label="Move Pex AI"
          draggable
          onDragStart={startDrag}
          onPointerDown={startPointerDrag}
        >
          ⠿
        </button>
        <div className="pex-ai-card__lock-copy">
          <strong>Pex AI</strong>
          <span>Locked</span>
        </div>
        <LockedFeature className="btn-primary">Unlock Pex AI</LockedFeature>
        <div className="pex-ai-widget__sides">
          <button type="button" onClick={() => onMoveSide?.('left')}>
            Left
          </button>
          <button type="button" onClick={() => onMoveSide?.('right')}>
            Right
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="dash-v2__card pex-ai-card pex-ai-widget"
      aria-label="Pex AI"
      draggable
      onDragStart={startDrag}
    >
      <button
        type="button"
        className="pex-ai-widget__handle"
        aria-label="Move Pex AI"
        draggable
        onDragStart={startDrag}
        onPointerDown={startPointerDrag}
      >
        ⠿
      </button>
      <div className="pex-ai-widget__copy">
        <h2>Pex AI</h2>
        <p>Ask about customers, follow-ups or team.</p>
      </div>
      <button type="button" className="btn-primary" onClick={() => openPexAi()}>
        Open chat
      </button>
      <div className="pex-ai-widget__sides">
        <button type="button" onClick={() => onMoveSide?.('left')}>
          Left
        </button>
        <button type="button" onClick={() => onMoveSide?.('right')}>
          Right
        </button>
      </div>
    </section>
  );
}
