import { useEffect, useRef } from 'react';
import { FaceAvatar } from './FeatureAvatars';
import './LeadVault3D.css';

const LEADS = [
  ['Asha Mehta', 'asha', 'Hot', 'Riya'],
  ['Karan Shah', 'karan', 'Warm', 'Dev'],
  ['Neha Iyer', 'neha', 'New', 'Unassigned'],
  ['Omar Khan', 'omar', 'Cold', 'Priya'],
  ['Riya Kapoor', 'riya', 'Hot', 'Dev'],
  ['Dev Malhotra', 'dev', 'Warm', 'Riya'],
  ['Priya Nair', 'priya', 'New', 'Unassigned'],
  ['Vikram Seth', 'lead', 'Warm', 'Priya'],
];

/**
 * Lead Vault desk mock — dense lead sheet (no floor avatar).
 */
export default function LeadVault3D() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (reduce || coarse) return undefined;

    const onMove = (e) => {
      const rect = root.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      root.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 4}deg)`;
    };
    const onLeave = () => {
      root.style.transform = 'perspective(900px) rotateY(0deg) rotateX(0deg)';
    };

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={rootRef} className="pfx-vault3d" aria-hidden="true">
      <div className="pfx-vault3d__card">
        <div className="pfx-vault3d__chrome">
          <span />
          <span />
          <span />
          <strong>Lead Vault</strong>
        </div>
        <div className="pfx-vault3d__toolbar">
          <span className="pfx-vault3d__chip">All leads</span>
          <span className="pfx-vault3d__chip pfx-vault3d__chip--accent">Import</span>
        </div>
        <ul className="pfx-vault3d__rows">
          {LEADS.map(([name, face, badge, owner]) => (
            <li key={name}>
              <FaceAvatar who={face} className="pfx-vault3d__face" />
              <span className="pfx-vault3d__name">{name}</span>
              <span className={`pfx-vault3d__badge ${badge === 'Hot' ? 'is-hot' : ''}`}>
                {badge}
              </span>
              <span className="pfx-vault3d__meta">
                {owner === 'Unassigned' ? 'Unassigned' : `Owner: ${owner}`}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
