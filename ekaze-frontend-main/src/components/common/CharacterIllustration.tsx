import React from 'react';

interface CharacterIllustrationProps {
  type?: 'users' | 'workers' | 'companies' | 'incidents' | 'transactions' | 'requests' | 'default';
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  hideBubbles?: boolean;
  titleClassName?: string;
  descriptionClassName?: string;
}

const INK_STROKE = '#1e293b';
const ACCENT_FILL = '#e2eef6';
const ACCENT_STROKE = '#005973';

const SketchHand: React.FC<{ dy?: number }> = ({ dy = 0 }) => (
  <path
    transform={dy ? `translate(0, ${dy})` : undefined}
    d="M65 65v-7.5c0-2 3.2-2 3.2 0v8.5c0 .8 1 1 1.3.2l2.4-6.8c.6-1.8 3.2-1 2.7.9l-2.5 8c-.2.7.7 1.2 1.2.6l1.9-2.9c.9-1.4 3-.2 2.2 1.3l-3.3 6.2c1.7-1 4.1.5 3 2.6l-3.6 7.1c-1.8 3.5-5.1 6-10 6-5.6 0-9.5-3.6-9.5-9.1V66.5c0-2 3.2-2 3.2 0V70"
    fill="#ffffff"
    stroke={INK_STROKE}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

const EkazeSketchIllustration: React.FC<{
  type: NonNullable<CharacterIllustrationProps['type']>;
  sizeClass?: string;
}> = ({ type, sizeClass = 'w-28 h-24' }) => {
  const renderScene = () => {
    switch (type) {
      case 'workers':
      case 'users':
        return (
          <>
            <rect x="16" y="12" width="26" height="24" rx="2.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="42" y="12" width="26" height="24" rx="2.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="16" y="36" width="26" height="24" rx="2.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="29" cy="21" r="3.5" stroke={INK_STROKE} strokeWidth="1.6" />
            <path d="M23 31c1.5-2.8 10.5-2.8 12 0" stroke={INK_STROKE} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M48 21h14M48 27h9" stroke={INK_STROKE} strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="29" cy="48" r="5.5" stroke={INK_STROKE} strokeWidth="1.6" />
            <path d="M24 48h10M29 48v5.5" stroke={INK_STROKE} strokeWidth="1.5" strokeLinecap="round" />
            <rect x="47" y="41" width="28" height="25" rx="3" fill={ACCENT_FILL} stroke={ACCENT_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="56" cy="51" r="2.8" stroke={ACCENT_STROKE} strokeWidth="1.6" />
            <path d="M62 50h8M62 55h6M53 59h15" stroke={ACCENT_STROKE} strokeWidth="1.6" strokeLinecap="round" />
            <SketchHand dy={1} />
          </>
        );

      case 'companies':
        return (
          <>
            <rect x="16" y="14" width="54" height="44" rx="3" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M16 26h54" stroke={INK_STROKE} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="24" cy="20" r="1.5" fill={INK_STROKE} />
            <circle cx="30" cy="20" r="1.5" fill={INK_STROKE} />
            <path d="M24 35h22M24 43h14" stroke={INK_STROKE} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="46" y="40" width="29" height="25" rx="3" fill={ACCENT_FILL} stroke={ACCENT_STROKE} strokeWidth="2" />
            <path d="M53 56V48h10v8M63 51h6l2 3v2h-8" stroke={ACCENT_STROKE} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="56" cy="57.5" r="2" fill="#ffffff" stroke={ACCENT_STROKE} strokeWidth="1.5" />
            <circle cx="67" cy="57.5" r="2" fill="#ffffff" stroke={ACCENT_STROKE} strokeWidth="1.5" />
            <SketchHand />
          </>
        );

      case 'incidents':
        return (
          <>
            <rect x="20" y="16" width="46" height="54" rx="3.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M35 16v-3a3 3 0 013-3h10a3 3 0 013 3v3" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" />
            <path d="M29 31h20M29 40h28M29 49h16" stroke={INK_STROKE} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="49" y="42" width="28" height="26" rx="3.5" fill={ACCENT_FILL} stroke={ACCENT_STROKE} strokeWidth="2" />
            <path d="M57 55l4 4 8-8" stroke={ACCENT_STROKE} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            <SketchHand dy={3} />
          </>
        );

      case 'transactions':
        return (
          <>
            <rect x="18" y="14" width="48" height="54" rx="3" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M26 26h32M26 35h22M26 44h16" stroke={INK_STROKE} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="47" y="41" width="30" height="25" rx="3" fill={ACCENT_FILL} stroke={ACCENT_STROKE} strokeWidth="2" />
            <path d="M47 49h30" stroke={ACCENT_STROKE} strokeWidth="1.8" />
            <path d="M53 58h10" stroke={ACCENT_STROKE} strokeWidth="1.8" strokeLinecap="round" />
            <SketchHand dy={1} />
          </>
        );

      case 'requests':
      case 'default':
      default:
        return (
          <>
            <rect x="17" y="13" width="25" height="23" rx="2.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="42" y="13" width="25" height="23" rx="2.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="17" y="36" width="25" height="23" rx="2.5" stroke={INK_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="47" y="41" width="27" height="24" rx="3" fill={ACCENT_FILL} stroke={ACCENT_STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M54 50h13M54 56h8" stroke={ACCENT_STROKE} strokeWidth="1.7" strokeLinecap="round" />
            <SketchHand />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 112 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${sizeClass} select-none`}>
      {renderScene()}
    </svg>
  );
};

export const CharacterIllustration: React.FC<CharacterIllustrationProps> = ({
  type = 'default',
  title,
  description,
  action,
  className = 'w-28 h-24',
  titleClassName,
  descriptionClassName,
}) => {
  if (!title && !description && !action) {
    return (
      <div className="flex items-center justify-center bg-white">
        <EkazeSketchIllustration type={type} sizeClass={className} />
      </div>
    );
  }

  return (
    <div className="w-full bg-white flex flex-col items-center justify-center py-12 px-4 text-center animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="mb-4 flex items-center justify-center">
        <EkazeSketchIllustration type={type} sizeClass={className} />
      </div>
      {title && (
        <h3 className={`text-[15px] font-semibold mt-1 mb-1.5 tracking-tight ${titleClassName || 'text-slate-800'}`}>
          {title}
        </h3>
      )}
      {description && (
        <p className={`text-xs max-w-sm mb-5 leading-relaxed ${descriptionClassName || 'text-slate-500'}`}>
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
};

export default CharacterIllustration;
