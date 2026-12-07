/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, MessageSquare, Search, Send, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CreatorAvatar } from './CreatorAvatar';
import { UserAvatarButton } from './UserAvatarButton';

export function MessagesView() {
  const {
    currentCreator,
    creatorsMap,
    allCreators,
    chats,
    activeChatUserId,
    activeChatMessages,
    openChatWithUser,
    closeChat,
    sendMessage,
    openCreatorProfile,
  } = useApp();

  const [messageText, setMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sending, setSending] = useState(false);

  const activePartner = activeChatUserId ? creatorsMap[activeChatUserId] : null;

  const filteredCreators = allCreators.filter(
    (c) =>
      c.uid !== currentCreator.uid &&
      (c.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.handle.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || sending) return;
    setSending(true);
    try {
      await sendMessage(messageText);
      setMessageText('');
    } finally {
      setSending(false);
    }
  };

  // Active Chat Screen
  if (activeChatUserId && activePartner) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 flex flex-col h-[calc(100vh-8rem)]">
        {/* Chat Header */}
        <div className="bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-4 flex items-center justify-between gap-4 mb-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={closeChat}
              className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <UserAvatarButton userId={activePartner.uid} name={activePartner.displayName} photoURL={activePartner.photoURL} size="sm" />
            <button
              type="button"
              onClick={() => openCreatorProfile(activePartner.uid)}
              className="min-w-0 text-left group cursor-pointer"
            >
              <h2 className="text-sm font-bold text-zinc-100 group-hover:text-amber-300 truncate">
                {activePartner.displayName}
              </h2>
              <p className="text-xs text-amber-400 font-mono">@{activePartner.handle}</p>
            </button>
          </div>
        </div>

        {/* Messages List (Scrollable, Latest 30) */}
        <div className="flex-1 overflow-y-auto space-y-3.5 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-2xl mb-4">
          {activeChatMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-amber-400/40" />
              <p className="text-sm text-zinc-300 font-medium">No messages yet with {activePartner.displayName}</p>
              <p className="text-xs text-zinc-500">Send a greeting below to start the conversation!</p>
            </div>
          ) : (
            activeChatMessages.map((msg) => {
              const isMe = msg.senderId === currentCreator.uid;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <UserAvatarButton
                      userId={activePartner.uid}
                      name={activePartner.displayName}
                      photoURL={activePartner.photoURL}
                      size="xs"
                    />
                  )}
                  <div
                    className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      isMe
                        ? 'bg-amber-500 text-zinc-950 font-medium rounded-br-none'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-bl-none'
                    }`}
                  >
                    <p className="break-words">{msg.text}</p>
                    <div
                      className={`text-[10px] mt-1 font-mono text-right ${
                        isMe ? 'text-zinc-900/70' : 'text-zinc-500'
                      }`}
                    >
                      {new Date(msg.createdAtMs || Date.now()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Message Input Form */}
        <form onSubmit={handleSend} className="flex items-center gap-2.5 shrink-0">
          <input
            type="text"
            required
            maxLength={500}
            placeholder={`Message @${activePartner.handle}...`}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70"
          />
          <button
            type="submit"
            disabled={sending || !messageText.trim()}
            className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    );
  }

  // Inbox / All Chats Screen
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-amber-400" />
            Direct Messages
          </h1>
          <p className="text-xs text-zinc-400 mt-1">Real-time 1-on-1 conversations with creators.</p>
        </div>
      </div>

      {/* Search Creators to message */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Search creators to message..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70"
        />
      </div>

      {searchTerm.trim() ? (
        <div className="space-y-3">
          <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Creators Found</h2>
          {filteredCreators.length === 0 ? (
            <p className="text-sm text-zinc-500">No creators found matching "{searchTerm}".</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCreators.map((c) => (
                <button
                  key={c.uid}
                  type="button"
                  onClick={() => openChatWithUser(c.uid)}
                  className="flex items-center justify-between gap-4 p-3.5 bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/50 rounded-xl text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatarButton userId={c.uid} name={c.displayName} photoURL={c.photoURL} size="sm" />
                    <button
                      type="button"
                      onClick={() => openCreatorProfile(c.uid)}
                      className="min-w-0 text-left group cursor-pointer"
                    >
                      <p className="text-sm font-bold text-zinc-100 group-hover:text-amber-300 truncate">{c.displayName}</p>
                      <p className="text-xs text-amber-400 font-mono truncate">@{c.handle}</p>
                    </button>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 text-xs font-semibold whitespace-nowrap">
                    Message
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Recent Conversations</h2>
          {chats.length === 0 ? (
            <div className="py-16 text-center bg-zinc-900/40 border border-zinc-800/80 rounded-2xl space-y-3">
              <MessageSquare className="w-10 h-10 text-amber-400/40 mx-auto" />
              <p className="text-base font-medium text-zinc-200">No active conversations</p>
              <p className="text-sm text-zinc-400">Search for a creator above or visit any creator profile to start chatting.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {chats.map((chat) => {
                const partnerUid = chat.participants.find((id) => id !== currentCreator.uid) || chat.participants[0];
                const partner = creatorsMap[partnerUid] || {
                  uid: partnerUid,
                  displayName: 'Creator',
                  handle: 'creator',
                  photoURL: '',
                };

                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => openChatWithUser(partner.uid)}
                    className="w-full flex items-center justify-between gap-4 p-4 bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/50 rounded-2xl text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <UserAvatarButton userId={partner.uid} name={partner.displayName} photoURL={partner.photoURL} size="md" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreatorProfile(partner.uid);
                        }}
                        className="min-w-0 text-left group/name cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-zinc-100 group-hover/name:text-amber-400 transition-colors truncate">
                            {partner.displayName}
                          </p>
                          <span className="text-[11px] font-mono text-zinc-500">@{partner.handle}</span>
                        </div>
                        <p className="text-xs text-zinc-400 truncate mt-0.5">
                          {chat.lastMessage || 'Started conversation'}
                        </p>
                      </button>
                    </div>
                    {chat.lastMessageAtMs && (
                      <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                        {new Date(chat.lastMessageAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
