import React from 'react';
import { Link } from 'react-router-dom';

const BrandLogo = ({ size = 'md', subtitle = 'Intelligence Platform', to = '/' }) => {
  const isLg = size === 'lg';
  const boxSize = isLg ? '42px' : '34px';
  const fontSize = isLg ? '1.15rem' : '1rem';
  const titleSize = isLg ? '1.25rem' : 'clamp(1rem, 3.5vw, 1.25rem)';

  const content = (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.625rem', flexShrink: 0 }}>
      <div
        style={{
          background: 'linear-gradient(135deg, var(--primary), var(--primary-blue))',
          width: boxSize,
          height: boxSize,
          borderRadius: isLg ? '12px' : '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          fontWeight: '800',
          fontSize,
          boxShadow: '0 4px 14px rgba(139, 92, 246, 0.38)',
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        M
      </div>
      <div style={{ textAlign: 'left' }}>
        <span
          style={{
            fontSize: titleSize,
            margin: 0,
            lineHeight: 1.2,
            fontWeight: '800',
            color: 'var(--text-primary)',
            display: 'block',
            whiteSpace: 'nowrap',
          }}
        >
          MediScan AI
        </span>
        {subtitle && (
          <span
            style={{
              fontSize: '0.65rem',
              color: 'var(--text-muted)',
              letterSpacing: '0.12em',
              fontWeight: '700',
              textTransform: 'uppercase',
              display: 'block',
              whiteSpace: 'nowrap',
            }}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );

  if (!to) return content;

  return (
    <Link to={to} style={{ display: 'inline-flex', textDecoration: 'none' }}>
      {content}
    </Link>
  );
};

export default BrandLogo;
