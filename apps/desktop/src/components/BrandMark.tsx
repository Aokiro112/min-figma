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
    <rect x="2.5" y="2.5" width="12" height="12" rx="3" fill="#342F59" stroke="#7668F2" strokeWidth="1.6" />
    <rect x="9.5" y="9.5" width="12" height="12" rx="3" fill="#20212B" stroke="#F4F4F7" strokeWidth="1.5" />
    <path d="M9.5 13.5L13.5 9.5" stroke="#8B80FF" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="9.5" cy="9.5" r="2.2" fill="#7668F2" stroke="#F4F4F7" strokeWidth="1" />
  </svg>
);
