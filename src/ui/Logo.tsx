/** Brand mark: a stitched diamond, the basic motif of nakshi kantha embroidery. */
export function Logo({ onDark = false, size = 36 }: { onDark?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <rect width="64" height="64" rx="14" fill={onDark ? '#f8f2e4' : '#0e5a48'} />
        <path d="M32 12 52 32 32 52 12 32Z" fill="none" stroke="#efb021" strokeWidth="3.5" strokeLinejoin="round" strokeDasharray="7 5" strokeLinecap="round" />
        <path d="M32 23 41 32 32 41 23 32Z" fill={onDark ? '#0e5a48' : '#f8f2e4'} />
        <circle cx="32" cy="32" r="3.2" fill="#a83318" />
      </svg>
      <span className="font-display text-xl leading-none font-extrabold tracking-tight">
        Poshra
        <span lang="bn" className={`ml-1.5 text-base font-semibold ${onDark ? 'text-marigold' : 'text-jute'}`}>
          পসরা
        </span>
      </span>
    </span>
  );
}
