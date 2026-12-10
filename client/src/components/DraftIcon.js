import React from 'react';

/**
 * Custom square icon for "Draft" — combines a sleek angled pencil
 * with gentle wind/breeze lines trailing behind it (double meaning:
 * drafting sentences on paper + words drifting on a draft of wind).
 */
const DraftIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Flowing wind / draft lines on the left */}
    <path
      d="M2.5 8.5H9.2C10.5 8.5 11.4 7.7 11.4 6.6C11.4 5.5 10.5 4.8 9.5 4.8C8.7 4.8 8.1 5.3 7.9 5.9"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.85"
    />
    <path
      d="M2 13.5H10.5"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M3.5 18.2H8.2C9.2 18.2 9.9 18.9 9.9 19.7C9.9 20.6 9.2 21.2 8.3 21.2"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.6"
    />

    {/* Angled drafting pencil on the right */}
    <path
      d="M19.85 3.65L21.35 5.15C22.05 5.85 22.05 6.95 21.35 7.65L14.4 14.6L11.2 15.5L12.1 12.3L19.05 5.35L19.85 3.65Z"
      fill="currentColor"
    />
    <path
      d="M18.95 4.55L20.45 6.05C21.15 6.75 21.15 7.85 20.45 8.55L13.9 15.1L10.7 16L11.6 12.8L18.15 6.25L18.95 4.55Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Crisp paper baseline under pencil tip */}
    <path
      d="M12.2 19.2H20.8"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      opacity="0.55"
    />
  </svg>
);

export default DraftIcon;
