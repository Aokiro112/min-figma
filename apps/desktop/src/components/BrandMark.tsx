import React from 'react';

export const BrandMark: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="MIN-FIGMA"
  >
    <rect x="2" y="2" width="12" height="12" rx="3" fill="#362023" stroke="#D99B52" strokeWidth="1.6" />
    <rect x="10" y="10" width="12" height="12" rx="3" fill="#201B16" stroke="#F3EDE6" strokeWidth="1.6" />
    <circle cx="10" cy="10" r="2.2" fill="#D99B52" />
  </svg>
);
