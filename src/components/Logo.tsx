interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

const DIM = { sm: 30, md: 38, lg: 50 };
const TEXT = { sm: '15px', md: '19px', lg: '25px' };

export function Logo({ size = 'md', showText = true, className = '' }: LogoProps) {
  const d = DIM[size];
  const r = Math.round(d * 0.26);   // border-radius

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size === 'lg' ? 12 : 9 }} className={className}>
      {/* ── Cube-box icon ─────────────────────────────── */}
      <div style={{
        width: d, height: d, borderRadius: r,
        background: 'linear-gradient(145deg, #2563eb 0%, #1e40af 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 3px 10px rgba(37,99,235,0.4), inset 0 1px 0 rgba(255,255,255,0.15)',
        flexShrink: 0, position: 'relative', overflow: 'hidden',
      }}>
        {/* Shine top-left */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '45%',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 100%)',
          borderRadius: `${r}px ${r}px 0 0`,
        }} />
        {/* 3-D cube SVG */}
        <svg
          viewBox="0 0 24 24"
          width={Math.round(d * 0.56)}
          height={Math.round(d * 0.56)}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Top face */}
          <path d="M12 3L20 7.5V9L12 13.5L4 9V7.5L12 3Z" fill="white" fillOpacity="0.95" />
          {/* Left face */}
          <path d="M4 9V16.5L12 21V13.5L4 9Z" fill="white" fillOpacity="0.6" />
          {/* Right face */}
          <path d="M20 9V16.5L12 21V13.5L20 9Z" fill="white" fillOpacity="0.8" />
        </svg>
      </div>

      {/* ── Wordmark ───────────────────────────────────── */}
      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <span style={{
            fontSize: TEXT[size],
            fontWeight: 800,
            letterSpacing: '-0.02em',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif",
          }}>
            CRM
          </span>
          {size === 'lg' && (
            <span style={{
              fontSize: 10, fontWeight: 600, color: '#64748b',
              letterSpacing: '0.18em', textTransform: 'uppercase', marginTop: 2,
            }}>
              Enterprise
            </span>
          )}
        </div>
      )}
    </div>
  );
}
