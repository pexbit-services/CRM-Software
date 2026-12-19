import { useId } from 'react';

/**
 * Unique illustrated face avatars for marketing feature panels.
 * Each `who` has a distinct hair / skin / accent so tiles never look duplicated.
 */

const FACES = {
  asha: { skin: '#E8B796', hair: '#4A2C1A', accent: '#A100FF', bg: '#F3E8FF' },
  karan: { skin: '#C68642', hair: '#2C1810', accent: '#F97316', bg: '#FFEDD5' },
  neha: { skin: '#F1C27D', hair: '#5C3317', accent: '#7C3AED', bg: '#EDE9FE' },
  omar: { skin: '#D4A574', hair: '#1F140C', accent: '#3B82F6', bg: '#DBEAFE' },
  riya: { skin: '#E0AC69', hair: '#3D2314', accent: '#A100FF', bg: '#FAE8FF' },
  dev: { skin: '#BD8A5E', hair: '#24160E', accent: '#8B5CF6', bg: '#EDE9FE' },
  priya: { skin: '#F0C8A0', hair: '#6B3E1F', accent: '#EC4899', bg: '#FCE7F3' },
  lead: { skin: '#E8B796', hair: '#4A2C1A', accent: '#A100FF', bg: '#F3E8FF' },
  web: { skin: '#C68642', hair: '#2C1810', accent: '#7C3AED', bg: '#EDE9FE' },
  local: { skin: '#F1C27D', hair: '#5C3317', accent: '#F59E0B', bg: '#FEF3C7' },
};

function FaceSvg({ who = 'asha', clipId }) {
  const f = FACES[who] || FACES.asha;
  const longHair = who === 'asha' || who === 'riya' || who === 'priya' || who === 'neha';

  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <circle cx="32" cy="32" r="32" fill={f.bg} />
        {/* shoulders */}
        <ellipse cx="32" cy="62" rx="22" ry="12" fill={f.accent} opacity="0.35" />
        {/* hair back (only peeks behind face) */}
        {longHair ? (
          <path
            d="M12 36c2 16 12 22 20 22s18-6 20-22c-2 10-12 14-20 14S14 46 12 36Z"
            fill={f.hair}
          />
        ) : null}
        {/* neck */}
        <rect x="27" y="44" width="10" height="10" rx="3" fill={f.skin} />
        {/* face */}
        <ellipse cx="32" cy="30" rx="14" ry="16" fill={f.skin} />
        {/* hair top */}
        {longHair ? (
          <path d="M18 28c1.5-14 26.5-14 28 0-3.5-8-24.5-8-28 0Z" fill={f.hair} />
        ) : (
          <path d="M18 24c3-11 25-11 28 0v4c-4-7-24-7-28 0v-4Z" fill={f.hair} />
        )}
        {/* ears */}
        <ellipse cx="18.5" cy="31" rx="2.6" ry="3.4" fill={f.skin} />
        <ellipse cx="45.5" cy="31" rx="2.6" ry="3.4" fill={f.skin} />
        {/* eyes */}
        <circle cx="26.5" cy="30" r="2" fill="#1F1230" />
        <circle cx="37.5" cy="30" r="2" fill="#1F1230" />
        <circle cx="27.1" cy="29.4" r="0.55" fill="#fff" />
        <circle cx="38.1" cy="29.4" r="0.55" fill="#fff" />
        {/* brows */}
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
        {/* nose hint */}
        <path
          d="M32 31.5v3.2"
          stroke="#C48A64"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* smile */}
        <path
          d="M27.5 37.5c1.8 2 7.2 2 9 0"
          stroke="#9A5B3C"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      {/* brand accent ring */}
      <circle
        cx="32"
        cy="32"
        r="30.5"
        fill="none"
        stroke={f.accent}
        strokeWidth="2.2"
        opacity="0.35"
      />
    </svg>
  );
}

export function FaceAvatar({ who = 'asha', className = '', tone }) {
  const clipId = useId().replace(/:/g, '');
  return (
    <span
      className={`pfx-face ${tone ? `pfx-face--${tone}` : ''} ${className}`.trim()}
      aria-hidden="true"
    >
      <FaceSvg who={who} clipId={`pfx-face-${clipId}`} />
    </span>
  );
}

export default FaceAvatar;
