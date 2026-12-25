interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 32, className = '' }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#0b0d12" />
      <rect x="2" y="2" width="60" height="60" rx="14" stroke="#2a303c" strokeWidth="2" />
      <rect
        x="11"
        y="16"
        width="24"
        height="32"
        rx="6"
        transform="rotate(-11 11 16)"
        fill="#1b202b"
        stroke="#9da4b3"
        strokeWidth="2.2"
      />
      <rect
        x="29"
        y="13"
        width="24"
        height="32"
        rx="6"
        transform="rotate(11 29 13)"
        fill="#141821"
        stroke="#f5b942"
        strokeWidth="2.4"
      />
      <path d="M32 22.5L36.5 31L32 39.5L27.5 31L32 22.5Z" fill="#f5b942" />
      <circle cx="32" cy="31" r="2.8" fill="#0b0d12" />
      <circle cx="46" cy="20" r="3.2" fill="#3ddc97" />
    </svg>
  );
}
