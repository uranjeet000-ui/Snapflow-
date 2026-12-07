/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Bell, CheckCheck, Heart, MessageSquare, UserPlus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeTime } from '../data/demoData';
import { UserAvatarButton } from './UserAvatarButton';
import type { AppNotification } from '../types';

interface NotificationsPanelProps {
  onClose: () => void;
}

type FilterTab = 'all' | 'likes' | 'comments' | 'follows';

export function NotificationsPanel({ onClose }: NotificationsPanelProps) {
  const { notifications, markNotificationAsRead, markAllNotificationsAsRead, openPostInFeed, openCreatorProfile } = useApp();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (activeFilter === 'likes') return n.type === 'like';
      if (activeFilter === 'comments') return n.type === 'comment';
      if (activeFilter === 'follows') return n.type === 'follow';
      return true;
    });
  }, [notifications, activeFilter]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);

  const handleNotificationClick = (notif: AppNotification) => {
    markNotificationAsRead(notif.id);
    onClose();
    if (notif.type === 'follow') {
      openCreatorProfile(notif.actorId);
    } else if (notif.postId) {
      openPostInFeed(notif.postId);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-zinc-950 border-l border-zinc-800 flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between gap-3 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                Notifications
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-xs font-bold tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </h2>
              <p className="text-xs text-zinc-400">Updates about followers, likes, and comments</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsAsRead}
                title="Mark all as read"
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-amber-400 hover:border-amber-500/50 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2.5 border-b border-zinc-800/80 bg-zinc-900/40 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'likes', label: 'Likes' },
              { id: 'comments', label: 'Comments' },
              { id: 'follows', label: 'Followers' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-amber-500 text-zinc-950 shadow'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-900/80">
          {filteredNotifications.length === 0 ? (
            <div className="py-20 px-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-500">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-zinc-300">No notifications yet</p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                When creators follow you, like your posts, or leave comments, updates will appear right here.
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              return (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-4 transition-colors flex items-start gap-3.5 cursor-pointer hover:bg-zinc-900/60 ${
                    !notif.isRead ? 'bg-amber-500/[0.04]' : 'bg-transparent'
                  }`}
                >
                  {/* Actor Avatar with Icon Badge */}
                  <div className="relative shrink-0">
                    <UserAvatarButton
                      userId={notif.actorId}
                      name={notif.actorName}
                      photoURL={notif.actorPhotoURL}
                      size="md"
                    />
                    <div
                      className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-zinc-950 text-[10px] ${
                        notif.type === 'like'
                          ? 'bg-rose-500 text-white'
                          : notif.type === 'comment'
                          ? 'bg-sky-500 text-white'
                          : 'bg-amber-500 text-zinc-950 font-bold'
                      }`}
                    >
                      {notif.type === 'like' && <Heart className="w-2.5 h-2.5 fill-current" />}
                      {notif.type === 'comment' && <MessageSquare className="w-2.5 h-2.5 fill-current" />}
                      {notif.type === 'follow' && <UserPlus className="w-2.5 h-2.5" />}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-sm text-zinc-200 leading-snug">
                      <span className="font-bold text-zinc-100 hover:text-amber-400 mr-1.5">
                        {notif.actorName}
                      </span>
                      {notif.type === 'follow' && <span className="text-zinc-300">started following you.</span>}
                      {notif.type === 'like' && <span className="text-zinc-300">liked your post.</span>}
                      {notif.type === 'comment' && (
                        <span>
                          commented:{' '}
                          <span className="text-zinc-300 italic font-normal">"{notif.commentText}"</span>
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono tabular-nums mt-1">
                      {formatRelativeTime(notif.createdAtMs)}
                    </div>
                  </div>

                  {/* Unread indicator dot or Post thumbnail */}
                  <div className="shrink-0 flex items-center gap-2">
                    {notif.postThumbnailUrl && (
                      <img
                        src={notif.postThumbnailUrl}
                        alt="Post thumbnail"
                        className="w-11 h-11 rounded-lg object-cover border border-zinc-800 shrink-0"
                      />
                    )}
                    {!notif.isRead && (
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
