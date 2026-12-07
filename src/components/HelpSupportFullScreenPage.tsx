/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, Bell, Bot, CheckCircle2, ChevronRight, FileText, Flag, HelpCircle, Lock, LogOut, Send, Settings, ShieldAlert, ShieldCheck, Sparkles, UserPlus, X } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useApp } from '../context/AppContext';

export function HelpSupportFullScreenPage({ onClose }: { onClose: () => void }) {
  const { currentCreator, logoutAccount, showToast, openAuthModal } = useApp();
  const [subView, setSubView] = useState<'menu' | 'aiChat' | 'reportProblem' | 'settings' | 'terms'>('menu');

  // AI Chat state
  const [messages, setMessages] = useState<Array<{ id: string; sender: 'user' | 'ai'; text: string; time: string }>>([
    {
      id: '1',
      sender: 'ai',
      text: 'Hello! I am your SnapFlow AI Support Assistant. How can I help you with editing photos, crafting reels, stories, or live broadcasting today?',
      time: 'Just now',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [aiTyping, setAiTyping] = useState(false);

  // Report Problem state
  const [category, setCategory] = useState('Bug / Technical Issue');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Settings & Privacy state
  const [privateAccount, setPrivateAccount] = useState(() => {
    return localStorage.getItem('snapflow_private_account') === 'true';
  });
  const [pushNotifications, setPushNotifications] = useState(() => {
    return localStorage.getItem('snapflow_push_notifications') !== 'false';
  });

  const handleTogglePrivate = (val: boolean) => {
    setPrivateAccount(val);
    localStorage.setItem('snapflow_private_account', String(val));
    showToast(val ? 'Account set to Private' : 'Account set to Public');
  };

  const handleTogglePush = (val: boolean) => {
    setPushNotifications(val);
    localStorage.setItem('snapflow_push_notifications', String(val));
    showToast(val ? 'Push notifications enabled' : 'Push notifications disabled');
  };

  const handleSendAiMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userText = chatInput.trim();
    setChatInput('');

    const newMsgs = [
      ...messages,
      { id: Math.random().toString(), sender: 'user' as const, text: userText, time: 'Just now' },
    ];
    setMessages(newMsgs);
    setAiTyping(true);

    setTimeout(() => {
      let reply = "I'm here to help with SnapFlow! You can use the Studio tab for Photo, Video Reel, and Poster editing, or share 24-hour stories and go live anytime.";
      const lower = userText.toLowerCase();
      if (lower.includes('reel') || lower.includes('video')) {
        reply = "To create a Reel, head over to the Studio tab at the bottom and choose 'Video Reel Maker', or use 'Direct Upload' in the + menu to upload your video.";
      } else if (lower.includes('story') || lower.includes('24')) {
        reply = "Stories stay active for 24 hours in the Stories bar at the top of the Home screen. Tap the '+' badge on your profile avatar to add a new story!";
      } else if (lower.includes('live') || lower.includes('broadcast')) {
        reply = "You can go live by tapping the '+' center button in the bottom navigation bar, selecting 'Direct Upload', and tapping 'Go Live'.";
      } else if (lower.includes('profile') || lower.includes('dp') || lower.includes('avatar')) {
        reply = "You can edit your profile name, username, and profile photo by visiting your Profile tab and tapping 'Edit Profile'.";
      }

      setMessages([
        ...newMsgs,
        { id: Math.random().toString(), sender: 'ai' as const, text: reply, time: 'Just now' },
      ]);
      setAiTyping(false);
    }, 1000);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      showToast('Please describe the problem.');
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'reports'), {
        userId: currentCreator.uid,
        username: currentCreator.handle,
        category,
        description: description.trim(),
        createdAt: serverTimestamp(),
      });
      showToast('Problem report submitted successfully. Thank you!');
      setSubView('menu');
      setDescription('');
    } catch {
      showToast('Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 min-h-screen w-full flex flex-col text-zinc-100 animate-in fade-in duration-200">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 h-14 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {subView !== 'menu' && (
            <button
              type="button"
              onClick={() => setSubView('menu')}
              aria-label="Back to Help & Support menu"
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="text-base font-bold text-zinc-100">
            {subView === 'menu' && 'Help & Support'}
            {subView === 'aiChat' && 'SnapFlow AI Support Assistant'}
            {subView === 'reportProblem' && 'Report a Problem'}
            {subView === 'settings' && 'Settings & Privacy'}
            {subView === 'terms' && 'Terms, Policies & Safety'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close page"
          className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-3xl mx-auto w-full">
        {subView === 'menu' && (
          <div className="space-y-4 py-4">
            <div className="space-y-1 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">How can we help you?</h2>
              <p className="text-sm text-zinc-400">
                Choose an option below to chat with our AI assistant, submit reports, manage settings, or review policies.
              </p>
            </div>

            {/* Option 1: AI Support Assistant */}
            <button
              type="button"
              onClick={() => setSubView('aiChat')}
              className="w-full p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/60 flex items-center justify-between gap-4 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 group-hover:scale-105 transition-transform">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-zinc-100 group-hover:text-amber-400 transition-colors">
                    SnapFlow AI Support Assistant
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Ask questions about SnapFlow editor, reels, posting, stories, and get instant answers.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-amber-400 transition-colors shrink-0" />
            </button>

            {/* Option 2: Report a Problem */}
            <button
              type="button"
              onClick={() => setSubView('reportProblem')}
              className="w-full p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/60 flex items-center justify-between gap-4 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/20 group-hover:scale-105 transition-transform">
                  <Flag className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-zinc-100 group-hover:text-rose-400 transition-colors">
                    Report a Problem
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Encountered an issue or bug? Submit a problem report directly to support.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-rose-400 transition-colors shrink-0" />
            </button>

            {/* Option 3: Settings & Privacy */}
            <button
              type="button"
              onClick={() => setSubView('settings')}
              className="w-full p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/60 flex items-center justify-between gap-4 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/20 group-hover:scale-105 transition-transform">
                  <Settings className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-zinc-100 group-hover:text-blue-400 transition-colors">
                    Settings & Privacy
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Manage private account, push notifications, and session controls.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-blue-400 transition-colors shrink-0" />
            </button>

            {/* Option 4: Terms, Policies & Safety */}
            <button
              type="button"
              onClick={() => setSubView('terms')}
              className="w-full p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/60 flex items-center justify-between gap-4 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-zinc-100 group-hover:text-emerald-400 transition-colors">
                    Terms, Policies & Safety
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Review Terms of Use, Privacy Policy, and Scam Protection / Safety guidelines.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-emerald-400 transition-colors shrink-0" />
            </button>

            {/* Option 5: Add Account */}
            <button
              type="button"
              onClick={async () => {
                onClose();
                await logoutAccount();
                openAuthModal();
              }}
              className="w-full p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/60 flex items-center justify-between gap-4 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 group-hover:scale-105 transition-transform">
                  <UserPlus className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-zinc-100 group-hover:text-amber-400 transition-colors">
                    Add Account
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Create or link a new SnapFlow profile/account.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-amber-400 transition-colors shrink-0" />
            </button>

            {/* Option 6: Log Out (Red color) */}
            <button
              type="button"
              onClick={async () => {
                onClose();
                await logoutAccount();
              }}
              className="w-full p-5 rounded-2xl bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/50 flex items-center justify-between gap-4 transition-all text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30 group-hover:scale-105 transition-transform">
                  <LogOut className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-rose-400 group-hover:text-rose-300 transition-colors">
                    Log Out
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Safely logout and return to login screen.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-rose-500/70 group-hover:text-rose-400 transition-colors shrink-0" />
            </button>
          </div>
        )}

        {subView === 'aiChat' && (
          <div className="h-full flex flex-col justify-between space-y-4 pb-4">
            <div className="flex-1 space-y-3 overflow-y-auto py-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-amber-500 text-zinc-950 font-medium'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-100'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {aiTyping && (
                <div className="flex justify-start">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-xs text-zinc-400 animate-pulse">
                    AI Assistant is typing...
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSendAiMessage} className="flex items-center gap-3 pt-2">
              <input
                autoFocus
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about SnapFlow features, editing, stories..."
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-bold transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {subView === 'reportProblem' && (
          <form onSubmit={handleReportSubmit} className="space-y-6 py-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">Submit a Bug or Feedback</h2>
              <p className="text-xs text-zinc-400">
                Your report helps us improve SnapFlow for all creators.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">Issue Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="Bug / Technical Issue">Bug / Technical Issue</option>
                <option value="Account & Login">Account & Login</option>
                <option value="Reels & Feed">Reels & Feed</option>
                <option value="Stories & Live">Stories & Live</option>
                <option value="Feature Request">Feature Request</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">Description</label>
              <textarea
                required
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe what happened and how we can reproduce it..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubView('menu')}
                className="px-5 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-bold transition-colors cursor-pointer shadow-lg"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}

        {subView === 'settings' && (
          <div className="space-y-6 py-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">Settings & Privacy</h2>
              <p className="text-xs text-zinc-400">
                Manage your account visibility, notifications, and session.
              </p>
            </div>

            <div className="space-y-3">
              {/* Private Account Toggle */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-100">Private Account</div>
                    <div className="text-xs text-zinc-400">Only approved followers can see your posts</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleTogglePrivate(!privateAccount)}
                  aria-label="Toggle private account"
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer ${
                    privateAccount ? 'bg-amber-500' : 'bg-zinc-800'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-zinc-950 transition-transform ${
                      privateAccount ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Push Notifications Toggle */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-100">Push Notifications</div>
                    <div className="text-xs text-zinc-400">Receive alerts for likes, comments, and messages</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleTogglePush(!pushNotifications)}
                  aria-label="Toggle push notifications"
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer ${
                    pushNotifications ? 'bg-amber-500' : 'bg-zinc-800'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-zinc-950 transition-transform ${
                      pushNotifications ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  void logoutAccount();
                }}
                className="w-full py-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 text-rose-400 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Log Out of SnapFlow
              </button>
            </div>
          </div>
        )}

        {subView === 'terms' && (
          <div className="space-y-6 py-4 text-sm text-zinc-300 leading-relaxed">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-zinc-100">Terms, Policies & Safety</h2>
              <p className="text-xs text-zinc-400">
                Last updated: December 2026
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <h3 className="font-bold text-amber-400 text-base">Terms of Use</h3>
                <p className="text-xs text-zinc-400">
                  By using SnapFlow, you agree to share original or appropriately licensed creative works (reels, photos, posters) and maintain respectful interactions within the community. SnapFlow provides creative editing tools and social networking features under these terms.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <h3 className="font-bold text-amber-400 text-base">Privacy Policy</h3>
                <p className="text-xs text-zinc-400">
                  We value your privacy. Your profile information, created media, and messages are stored securely. We never sell your personal data or private account details to third parties.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <h3 className="font-bold text-amber-400 text-base flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-400" />
                  Scam Protection & Account Safety
                </h3>
                <ul className="text-xs text-zinc-400 space-y-1.5 list-disc list-inside">
                  <li>Never share your password or sensitive recovery keys with anyone.</li>
                  <li>SnapFlow official staff will never ask for your credentials in direct messages.</li>
                  <li>Report suspicious accounts or scam attempts immediately via the Report a Problem tool.</li>
                  <li>Enable two-factor authentication on your linked Google account for maximum security.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
