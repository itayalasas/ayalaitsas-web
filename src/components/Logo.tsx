interface LogoProps {
  className?: string;
  variant?: 'light' | 'dark';
  iconOnly?: boolean;
}

export default function Logo({ className = '', variant = 'light', iconOnly = false }: LogoProps) {
  const textColor = variant === 'light' ? '#FFFFFF' : '#1F2937';
  const accentColor = variant === 'light' ? '#06B6D4' : '#6366F1';

  return (
    <div className={`relative ${className}`}>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 1; }
        }
        @keyframes rotate-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes dash {
          0% { stroke-dashoffset: 200; }
          50% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -200; }
        }
        .logo-icon {
          animation: float 3s ease-in-out infinite;
        }
        .logo-glow {
          animation: pulse-glow 2s ease-in-out infinite;
        }
        .logo-ring {
          animation: rotate-slow 8s linear infinite;
          transform-origin: center;
        }
        .logo-circuit {
          animation: dash 4s linear infinite;
          stroke-dasharray: 100;
        }
      `}</style>

      <svg
        viewBox={iconOnly ? '0 0 42 44' : '0 0 220 65'}
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: '#06B6D4', stopOpacity: 1 }} />
            <stop offset="50%" style={{ stopColor: '#3B82F6', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: '#6366F1', stopOpacity: 1 }} />
          </linearGradient>

          <linearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{ stopColor: textColor, stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: textColor, stopOpacity: 0.8 }} />
          </linearGradient>

          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          <clipPath id="hexClip">
            <path d="M 21 8 L 33 15 L 33 29 L 21 36 L 9 29 L 9 15 Z" />
          </clipPath>
        </defs>

        <g className="logo-icon">
          <circle
            cx="21"
            cy="22"
            r="18"
            fill="none"
            stroke="url(#logoGradient)"
            strokeWidth="1"
            opacity="0.3"
            className="logo-ring"
          />

          <path
            d="M 21 8 L 33 15 L 33 29 L 21 36 L 9 29 L 9 15 Z"
            fill="url(#logoGradient)"
            filter="url(#glow)"
          />

          <path
            d="M 12 28 L 21 14 L 30 28"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            className="logo-glow"
          />

          <path
            d="M 17 24 L 25 24"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="logo-glow"
          />

          <circle cx="21" cy="14" r="2" fill="white" className="logo-glow" />

          <path
            d="M 5 22 L 9 22 M 33 22 L 37 22"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinecap="round"
            className="logo-circuit"
          />

          <circle cx="5" cy="22" r="1.5" fill={accentColor} className="logo-glow" />
          <circle cx="37" cy="22" r="1.5" fill={accentColor} className="logo-glow" />
        </g>

        {!iconOnly && (
          <>
            <text
              x="48"
              y="28"
              fontFamily="'Inter', 'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif"
              fontSize="24"
              fontWeight="700"
              fill={textColor}
              letterSpacing="1.5"
              style={{ textTransform: 'uppercase' }}
            >
              AYALA
            </text>

            <g>
              <text
                x="48"
                y="44"
                fontFamily="'Courier New', monospace"
                fontSize="11"
                fontWeight="600"
                fill={accentColor}
                letterSpacing="3"
              >
                &lt;IT SOLUTIONS/&gt;
              </text>
            </g>

            <rect x="46" y="48" width="80" height="1" fill={accentColor} opacity="0.3" />
          </>
        )}
      </svg>
    </div>
  );
}
