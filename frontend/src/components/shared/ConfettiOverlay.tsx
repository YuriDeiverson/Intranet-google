import React from 'react';

const PIECES = ['🎉', '🎊', '✨', '⭐', '💚', '💙', '🏆', '🎈'];

/**
 * Confete em tela cheia (fixed) para momentos de anúncio — ex.: vencedor de sorteio.
 * Renderize uma vez; some sozinho após a animação (~3s).
 */
export const ConfettiOverlay: React.FC = () => (
  <div className="fixed inset-0 pointer-events-none z-[90] overflow-hidden" aria-hidden="true">
    {PIECES.map((p, i) => (
      <span
        key={i}
        className="absolute text-xl sm:text-2xl animate-confetti-screen"
        style={{
          left: `${(i * 13 + 7) % 96}%`,
          top: '-5%',
          animationDelay: `${(i % 8) * 120}ms`,
          animationDuration: `${2.2 + (i % 5) * 0.35}s`,
        }}
      >
        {p}
      </span>
    ))}
  </div>
);
