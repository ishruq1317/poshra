import { useEffect, useState } from 'react';

const BUBBLE = 'M9.5 54.5V32A22.5 22.5 0 1 1 32 54.5Z';
const INNER = 'M0-4.5C-3.2-7.6-3-10.8 0-13.6 3-10.8 3.2-7.6 0-4.5Z';
const OUTER = 'M0-3.2C-5.4-7.6-5-12.8 0-17.2 5-12.8 5.4-7.6 0-3.2Z';
const SEEN = 'poshra.intro';

/**
 * Opening motion, once per browser session: a marigold thread sews the chat bubble onto jute cloth, the
 * kantha lotus blooms inside it, then the cloth folds away into the real logo. Purely decorative: hidden
 * from screen readers, skipped by any tap or key, and never shown to people who ask for reduced motion.
 * It sits outside the app's providers because the shop (and its language) loads after first paint.
 */
export function Intro() {
  const [on, setOn] = useState(() => {
    try {
      return !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem(SEEN);
    } catch {
      return false; // storage blocked: no intro rather than one on every page load
    }
  });

  useEffect(() => {
    if (!on) return;
    try {
      sessionStorage.setItem(SEEN, '1');
    } catch {
      /* private mode: the intro may play again next time, which is harmless */
    }
    const skip = () => setOn(false);
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    return () => {
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className="intro" aria-hidden="true" data-testid="intro" onAnimationEnd={(e) => e.animationName === 'intro-done' && setOn(false)}>
      <svg className="intro-mark" viewBox="0 0 64 64">
        <mask id="intro-thread">
          <path className="intro-sew" d={BUBBLE} pathLength={160} fill="none" stroke="#fff" strokeWidth={4} />
        </mask>
        <path className="intro-fill" d={BUBBLE} fill="#0e5a48" />
        {/* The stitches stay put and a mask uncovers them, so the thread draws instead of sliding. */}
        <path
          d={BUBBLE}
          pathLength={160}
          fill="none"
          stroke="#efb021"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4.2 5.8"
          strokeDashoffset={2.1}
          mask="url(#intro-thread)"
        />
        <g transform="translate(32 32)">
          <g className="intro-bloom" style={{ animationDelay: '650ms' }} fill="#f8f2e4">
            {[45, 135, 225, 315].map((r) => (
              <path key={r} d={INNER} transform={`rotate(${r})`} />
            ))}
          </g>
          <g className="intro-bloom" style={{ animationDelay: '550ms' }} fill="#efb021">
            {[0, 90, 180, 270].map((r) => (
              <path key={r} d={OUTER} transform={`rotate(${r})`} />
            ))}
          </g>
          <circle className="intro-bloom" style={{ animationDelay: '800ms' }} r={4.8} fill="#f8f2e4" />
          <circle className="intro-bloom" style={{ animationDelay: '880ms' }} r={2.7} fill="#a83318" />
        </g>
      </svg>
      <p className="intro-name font-display text-3xl font-extrabold text-paper">
        Poshra{' '}
        <span lang="bn" className="text-2xl font-semibold text-marigold">
          পসরা
        </span>
      </p>
    </div>
  );
}
