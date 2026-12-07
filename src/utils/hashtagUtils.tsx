/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export const POPULAR_HASHTAGS = [
  '#trending',
  '#snapflow',
  '#reel',
  '#mumbai',
  '#jaipur',
  '#travel',
  '#art',
  '#aesthetic',
  '#cinema',
  '#photography',
  '#music',
  '#vibe',
  '#creator',
  '#monsoon',
  '#nature',
  '#style',
  '#viral',
  '#reelsinstagram',
];

export function extractHashtags(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/#[a-zA-Z0-9_]+/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((h) => h.toLowerCase())));
}

interface HashtagCaptionProps {
  caption: string;
  onHashtagClick: (tag: string) => void;
  className?: string;
}

export function HashtagCaption({ caption, onHashtagClick, className = 'text-sm text-zinc-200' }: HashtagCaptionProps) {
  if (!caption) return null;

  const parts = caption.split(/(#[a-zA-Z0-9_]+)/g);

  return (
    <div className={className}>
      {parts.map((part, i) => {
        if (part.startsWith('#') && part.length > 1) {
          const tag = part.toLowerCase();
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHashtagClick(tag);
              }}
              className="text-amber-400 font-semibold hover:text-amber-300 hover:underline inline-block cursor-pointer transition-colors"
            >
              {part}
            </button>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
}
