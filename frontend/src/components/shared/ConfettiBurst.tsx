import React from 'react';

const PIECES = ['🎉', '✨', '⭐', '🎊', '💚', '💙'];

/**
 * Rajada curta de confete/emoji ao confirmar uma ação.
 * Renderize dentro de um container `relative`.
 */
export const ConfettiBurst: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none overflow-visible" aria-hidden="true">
    {PIECES.map((p, i) => (
      <span
        key={i}
        className="absolute text-sm animate-confetti"
        style={{
          left: `${15 + i * 13}%`,
          top: 0,
          animationDelay: `${i * 45}ms`,
        }}
      >
        {p}
      </span>
    ))}
  </div>
);
