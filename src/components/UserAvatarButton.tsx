/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../context/AppContext';
import { CreatorAvatar } from './CreatorAvatar';

interface UserAvatarButtonProps {
  userId: string;
  name: string;
  photoURL?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function UserAvatarButton({
  userId,
  name,
  photoURL,
  size = 'sm',
  className = '',
}: UserAvatarButtonProps) {
  const { stories, openStoryViewer, openCreatorProfile } = useApp();

  const hasActiveStory = stories.some(
    (s) => s.userId === userId && s.expiresAtMs > Date.now()
  );

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasActiveStory) {
      openStoryViewer(userId);
    } else {
      openCreatorProfile(userId);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`${name}'s profile or story`}
      className={`relative inline-flex items-center justify-center cursor-pointer transition-transform active:scale-95 rounded-full ${
        hasActiveStory
          ? 'magical-story-ring p-[2.5px] shadow-md shadow-amber-500/20'
          : 'border border-transparent p-0'
      } ${className}`}
    >
      <div className={hasActiveStory ? 'bg-zinc-950 rounded-full p-0.5' : ''}>
        <CreatorAvatar name={name} photoURL={photoURL} size={size} className="border-0" />
      </div>
    </button>
  );
}
