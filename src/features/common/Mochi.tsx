// Bé mèo Mochi — linh vật của app (SVG tự vẽ)

export type MochiMood = 'happy' | 'cheer' | 'think' | 'sleepy'

export function Mochi({ size = 96, mood = 'happy', className = '' }: { size?: number; mood?: MochiMood; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="Bé mèo Mochi">
      {/* tai */}
      <path d="M24 46 L30 12 L52 34 Z" fill="#fff" stroke="#f3b6cf" strokeWidth="3" strokeLinejoin="round" />
      <path d="M96 46 L90 12 L68 34 Z" fill="#fff" stroke="#f3b6cf" strokeWidth="3" strokeLinejoin="round" />
      <path d="M31 38 L33 22 L44 33 Z" fill="#fda4c9" />
      <path d="M89 38 L87 22 L76 33 Z" fill="#fda4c9" />
      {/* mặt */}
      <ellipse cx="60" cy="70" rx="44" ry="38" fill="#fff" stroke="#f3b6cf" strokeWidth="3" />
      {/* nơ */}
      <g transform="translate(84 30) rotate(18)">
        <path d="M0 0 L-12 -8 L-12 8 Z M0 0 L12 -8 L12 8 Z" fill="#f978ad" stroke="#db2f78" strokeWidth="1.5" strokeLinejoin="round" />
        <circle r="3.5" fill="#db2f78" />
      </g>
      {/* mắt */}
      {mood === 'sleepy' ? (
        <>
          <path d="M38 68 q6 5 12 0" stroke="#3a2333" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M70 68 q6 5 12 0" stroke="#3a2333" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      ) : mood === 'cheer' ? (
        <>
          <path d="M38 70 q6 -8 12 0" stroke="#3a2333" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M70 70 q6 -8 12 0" stroke="#3a2333" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="44" cy="68" rx="5" ry="6" fill="#3a2333" />
          <ellipse cx="76" cy="68" rx="5" ry="6" fill="#3a2333" />
          <circle cx="46" cy="65.5" r="1.8" fill="#fff" />
          <circle cx="78" cy="65.5" r="1.8" fill="#fff" />
        </>
      )}
      {/* má hồng */}
      <ellipse cx="34" cy="82" rx="7" ry="4.5" fill="#fda4c9" opacity="0.8" />
      <ellipse cx="86" cy="82" rx="7" ry="4.5" fill="#fda4c9" opacity="0.8" />
      {/* miệng */}
      {mood === 'think' ? (
        <path d="M55 86 h10" stroke="#3a2333" strokeWidth="2.5" strokeLinecap="round" />
      ) : mood === 'cheer' ? (
        <path d="M52 82 q8 10 16 0 z" fill="#f978ad" stroke="#3a2333" strokeWidth="2.5" strokeLinejoin="round" />
      ) : (
        <path d="M52 83 q4 4 8 0 q4 4 8 0" stroke="#3a2333" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      )}
      {/* râu */}
      <path d="M14 74 l14 2 M14 84 l14 -2 M106 74 l-14 2 M106 84 l-14 -2" stroke="#e2c9d6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** Bóng thoại nhỏ cạnh Mochi */
export function MochiSays({ children, mood = 'happy', size = 72 }: { children: React.ReactNode; mood?: MochiMood; size?: number }) {
  return (
    <div className="flex items-end gap-3">
      <Mochi size={size} mood={mood} className="animate-float shrink-0" />
      <div className="relative mb-4 rounded-3xl rounded-bl-md bg-white px-4 py-3 text-sm font-medium leading-relaxed text-stone-700 shadow-[0_8px_24px_-12px_rgba(219,47,120,0.4)] ring-1 ring-brand-100 dark:bg-stone-800 dark:text-stone-200 dark:ring-white/10">
        {children}
      </div>
    </div>
  )
}
