export default function Logo({ tamanho = 32 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--verde-900)" />
      <path d="M32 50C14 38 10 29 10 22.5 10 16.5 14.6 12 20.4 12c4.6 0 8.2 2.6 11.6 7 3.4-4.4 7-7 11.6-7C49.4 12 54 16.5 54 22.5 54 29 50 38 32 50Z" fill="#fff" />
      <path d="M32 24v14M25 31h14" stroke="var(--ambar)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
