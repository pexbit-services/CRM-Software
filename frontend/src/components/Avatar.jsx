import { useMemo } from 'react';
import { avatarTintIndex, resolveAvatarPresentation } from '../utils/avatarPresentation';

export { avatarTintIndex };

const SKIN = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#E8B796', '#D4A574'];
const HAIR = ['#2C1810', '#4A2C1A', '#1F140C', '#5C3317', '#3D2314', '#24160E'];
const RING = ['#A100FF', '#3B82F6', '#F97316', '#EC4899', '#7C3AED', '#0F766E'];
const FACE_BG_F = ['#F8EEFF', '#FCE7F3', '#EDE9FE', '#FFF1F2', '#FAE8FF', '#F3E8FF'];
const FACE_BG_M = ['#EEF4FF', '#FFEDD5', '#DBEAFE', '#E0F2FE', '#FEF3C7', '#EDE9FE'];

function IllustratedFace({ female, seed }) {
  const i = avatarTintIndex(seed, SKIN.length);
  const skin = SKIN[i];
  const hair = HAIR[(i + 2) % HAIR.length];
  const ring = RING[i];
  const bg = female ? FACE_BG_F[i] : FACE_BG_M[i];
  const variant = avatarTintIndex(`${seed}-face`, 3);
  const clipId = `crm-face-${String(seed || 'x').replace(/[^a-zA-Z0-9_-]/g, '')}-${female ? 'f' : 'm'}`;

  return (
    <svg viewBox="0 0 64 64" className="crm-avatar__face" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <circle cx="32" cy="32" r="32" fill={bg} />
        <ellipse cx="32" cy="62" rx="22" ry="12" fill={ring} opacity="0.32" />
        {female && variant !== 2 ? (
          <path d="M12 36c2 16 12 22 20 22s18-6 20-22c-2 10-12 14-20 14S14 46 12 36Z" fill={hair} />
        ) : null}
        {female && variant === 2 ? (
          <path d="M14 30c1-16 11-24 18-24s17 8 18 24c0 14-8 24-18 24S14 44 14 30Z" fill={hair} />
        ) : null}
        <rect x="27" y="44" width="10" height="10" rx="3" fill={skin} />
        <ellipse cx="32" cy="30" rx="14" ry="16" fill={skin} />
        {female && variant === 2 ? (
          <path d="M16 28c2-12 30-12 32 2-6-6-26-6-32-2Z" fill={hair} />
        ) : female ? (
          <path d="M18 28c1.5-14 26.5-14 28 0-3.5-8-24.5-8-28 0Z" fill={hair} />
        ) : (
          <path d="M18 24c3-11 25-11 28 0v4c-4-7-24-7-28 0v-4Z" fill={hair} />
        )}
        {!female && variant === 1 ? (
          <path d="M22 40c2 6 6 8 10 8s8-2 10-8c-3 3-7 4-10 4s-7-1-10-4Z" fill={hair} />
        ) : null}
        {!female && variant === 2 ? (
          <path
            d="M26 39.5c2 1.2 10 1.2 12 0"
            stroke={hair}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
        ) : null}
        <ellipse cx="18.5" cy="31" rx="2.6" ry="3.4" fill={skin} />
        <ellipse cx="45.5" cy="31" rx="2.6" ry="3.4" fill={skin} />
        <circle cx="26.5" cy="30" r="2" fill="#1F1230" />
        <circle cx="37.5" cy="30" r="2" fill="#1F1230" />
        <circle cx="27.1" cy="29.4" r="0.55" fill="#fff" />
        <circle cx="38.1" cy="29.4" r="0.55" fill="#fff" />
        <path
          d="M23 27c2-1.2 4.8-1.2 6.6 0"
          stroke="#2A1B14"
          strokeWidth="1.15"
          fill="none"
          strokeLinecap="round"
          opacity="0.5"
        />
        <path
          d="M34.4 27c2-1.2 4.8-1.2 6.6 0"
          stroke="#2A1B14"
          strokeWidth="1.15"
          fill="none"
          strokeLinecap="round"
          opacity="0.5"
        />
        <path
          d="M32 31.5v3.2"
          stroke="#C48A64"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M27.5 37.5c1.8 2 7.2 2 9 0"
          stroke="#9A5B3C"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <circle cx="32" cy="32" r="30.5" fill="none" stroke={ring} strokeWidth="2.2" opacity="0.35" />
    </svg>
  );
}

/**
 * Person / customer avatar.
 * Illustrated face only when gender is saved as MALE or FEMALE.
 * Name is never used to guess gender. Otherwise colored initials.
 */
export default function Avatar({
  id,
  name = '',
  gender = null,
  size = 'md',
  className = '',
  title,
}) {
  const presentation = useMemo(
    () => resolveAvatarPresentation({ id, name, gender }),
    [id, name, gender]
  );
  const { tint, initials } = presentation;
  const label = title || name || 'User';
  const showBoy = presentation.mode === 'boy';
  const showGirl = presentation.mode === 'girl';

  return (
    <span
      className={`crm-avatar crm-avatar--${size} crm-avatar--tint-${tint} ${
        showBoy || showGirl ? 'crm-avatar--face' : ''
      } ${className}`.trim()}
      role="img"
      aria-label={label}
      title={label}
    >
      {showBoy ? (
        <IllustratedFace female={false} seed={id || name} />
      ) : showGirl ? (
        <IllustratedFace female seed={id || name} />
      ) : (
        <span className="crm-avatar__initials">{initials}</span>
      )}
    </span>
  );
}
