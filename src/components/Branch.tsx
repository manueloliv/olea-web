export function Branch({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" className={className} fill="none">
      <path
        d="M12 70c25-16 39-39 55-61M34 49c-13 .5-22-6-22-20 12 2 22 8 22 20Zm11-12c-8-8-9-16-4-26 9 8 11 17 4 26Zm5-6c10-6 18-6 26-1-6 9-18 12-26 1ZM31 53c12-7 20-7 31-1-7 10-22 10-31 1ZM59 19C57 10 62 5 73 3c-1 9-5 15-14 16Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <ellipse cx="18" cy="56" rx="4.5" ry="6" fill="currentColor" transform="rotate(-28 18 56)" />
      <ellipse cx="45" cy="65" rx="4.5" ry="6" fill="currentColor" transform="rotate(52 45 65)" />
    </svg>
  );
}
