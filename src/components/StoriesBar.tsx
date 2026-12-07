/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CreatorAvatar } from './CreatorAvatar';

export function StoriesBar() {
  const { currentCreator, allCreators, stories, openStoryViewer, postNewStory, openCreatorProfile } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Group stories by userId and check which users have active unexpired stories
  const usersWithStories = useMemo(() => {
    const set = new Set<string>();
    stories.forEach((s) => {
      if (s.expiresAtMs > Date.now()) {
        set.add(s.userId);
      }
    });
    return set;
  }, [stories]);

  const hasMyActiveStory = usersWithStories.has(currentCreator.uid);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          await postNewStory(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // Other creators who have profiles
  const otherCreators = allCreators.filter((c) => c.uid !== currentCreator.uid);

  return (
    <div className="w-full overflow-x-auto no-scrollbar py-3 px-1 border-b border-zinc-800/80 bg-zinc-950/60">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center gap-4 min-w-max">
        {/* Far-Left Position: Current User's Story & + Upload Button */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (hasMyActiveStory) {
                  openStoryViewer(currentCreator.uid);
                } else {
                  fileInputRef.current?.click();
                }
              }}
              aria-label="Your story"
              className={`relative rounded-full p-[3px] cursor-pointer transition-transform active:scale-95 ${
                hasMyActiveStory
                  ? 'magical-story-ring shadow-lg shadow-amber-500/20'
                  : 'border border-zinc-800 p-0.5'
              }`}
            >
              <div className="bg-zinc-950 rounded-full p-0.5">
                <CreatorAvatar
                  name={currentCreator.displayName}
                  photoURL={currentCreator.photoURL}
                  size="md"
                  className="border-0"
                />
              </div>
            </button>

            {/* Plus badge to add story */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Add new story"
              className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center border-2 border-zinc-950 shadow transition-transform active:scale-90 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </div>

          <span className="text-[11px] font-medium text-zinc-300 max-w-[64px] truncate">
            Your Story
          </span>
        </div>

        {/* Horizontal Row of Other Creators */}
        {otherCreators.map((creator) => {
          const hasStory = usersWithStories.has(creator.uid);
          return (
            <div key={creator.uid} className="flex flex-col items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (hasStory) {
                    openStoryViewer(creator.uid);
                  } else {
                    openCreatorProfile(creator.uid);
                  }
                }}
                aria-label={`${creator.displayName}'s story`}
                className={`relative rounded-full p-[3px] cursor-pointer transition-transform active:scale-95 ${
                  hasStory
                    ? 'magical-story-ring shadow-lg shadow-amber-500/20'
                    : 'border border-zinc-800 p-0.5'
                }`}
              >
                <div className="bg-zinc-950 rounded-full p-0.5">
                  <CreatorAvatar
                    name={creator.displayName}
                    photoURL={creator.photoURL}
                    size="md"
                    className="border-0"
                  />
                </div>
              </button>

              <span className="text-[11px] font-medium text-zinc-300 max-w-[64px] truncate">
                {creator.displayName.split(' ')[0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
