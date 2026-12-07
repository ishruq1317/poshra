/**
 * Brand mark: a chat bubble sewn in running stitch, holding the lotus from the centre of a nakshi kantha.
 * Drawn once, in public/favicon.svg; its tile is the sidebar colour, so on dark it reads as the bare stitched bubble.
 */
export function Logo({ onDark = false, size = 36 }: { onDark?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* On dark the tile's own margin is invisible; pull it in so the bubble lines up with the menu below. */}
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={size} height={size} className={`shrink-0 ${onDark ? '-mx-1.5' : ''}`} />
      <span className="font-display text-xl leading-none font-extrabold tracking-tight">
        Poshra
        <span lang="bn" className={`ml-1.5 text-base font-semibold ${onDark ? 'text-marigold' : 'text-jute'}`}>
          পসরা
        </span>
      </span>
    </span>
  );
}
