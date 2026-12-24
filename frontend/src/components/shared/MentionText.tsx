import React from 'react';
import { Employee } from '../../types/intranet';

interface MentionTextProps {
  text: string;
  employees: Employee[];
  onMentionClick?: (employeeId: string) => void;
  onHashtagClick?: (hashtag: string) => void;
  className?: string;
}

/**
 * Renders @Mentions (highlighting known employee names / handles) and #hashtags as interactive links.
 */
export const MentionText: React.FC<MentionTextProps> = ({
  text,
  employees,
  onMentionClick,
  onHashtagClick,
  className = '',
}) => {
  if (!text) return null;

  // Match @Name (up to 2 capitalized words after @) OR #hashtag
  const tokenRegex = /(@[A-Za-zÀ-ÿ]+(?:\s[A-Za-zÀ-ÿ]+)?|#[A-Za-z0-9À-ÿ_]+)/g;
  const parts = text.split(tokenRegex);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('#') && part.length > 1) {
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHashtagClick?.(part);
              }}
              className="font-semibold text-blue-700 hover:text-red-600 hover:underline transition-colors cursor-pointer"
            >
              {part}
            </button>
          );
        }

        if (part.startsWith('@') && part.length > 1) {
          const query = part.slice(1).toLowerCase().trim();
          const matched = employees.find(
            (emp) =>
              emp.name.toLowerCase() === query ||
              emp.name.toLowerCase().startsWith(query) ||
              emp.name.split(' ')[0].toLowerCase() === query.split(' ')[0]
          );

          if (matched && onMentionClick) {
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onMentionClick(matched.id);
                }}
                title={`Ver perfil de ${matched.name}`}
                className="font-semibold text-blue-700 bg-blue-50/90 hover:bg-blue-100 rounded px-1 py-px transition-colors cursor-pointer"
              >
                @{matched.name.split(' ').slice(0, 2).join(' ')}
              </button>
            );
          }

          return (
            <span key={idx} className="font-semibold text-blue-700">
              {part}
            </span>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};
