/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { Bell, Clapperboard, Film, Globe, HelpCircle, Home, MoreVertical, Plus, Search, Shield, Sparkles, User } from 'lucide-react';
import { ActionMenuPopup } from './components/ActionMenuPopup';
import { LiveStreamModal } from './components/LiveStreamModal';
import { AuthSetupCard } from './components/AuthSetupModal';
import { LanguageSelectorModal } from './components/LanguageSelectorModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { UserAvatarButton } from './components/UserAvatarButton';
import { CreatorProfileView } from './components/CreatorProfileView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HelpSupportFullScreenPage } from './components/HelpSupportFullScreenPage';
import { HomeView } from './components/HomeView';
import { MessagesView } from './components/MessagesView';
import { NotificationsPanel } from './components/NotificationsPanel';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PublishModal } from './components/PublishModal';
import { StoryViewerModal } from './components/StoryViewerModal';
import { StoryEditorModal } from './components/editors/StoryEditorModal';
import { SocialFeedView } from './components/SocialFeedView';
import { HashtagExplorerModal } from './components/HashtagExplorerModal';
import { SplashScreen3D } from './components/SplashScreen3D';
import { StudioWorkspace } from './components/StudioWorkspace';
import { StrongWhiteEnergyMessageIcon } from './components/StrongWhiteEnergyMessageIcon';
import { AiSearchAssistantModal } from './components/AiSearchAssistantModal';
import { AppProvider, useApp } from './context/AppContext';
import { formatCompactCount } from './data/demoData';
import type { AppTab } from './types';

function SearchModal({ onClose }: { onClose: () => void }) {
  const { allCreators, openCreatorProfile, openStoryViewer, stories } = useApp();
  const [query, setQuery] = useState('');

  const usersWithStories = useMemo(() => {
    const set = new Set<string>();
    stories.forEach((s) => {
      if (s.expiresAtMs > Date.now()) {
        set.add(s.userId);
      }
    });
    return set;
  }, [stories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCreators;
    return allCreators.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q)
    );
  }, [allCreators, query]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-20 px-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-zinc-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-zinc-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by @username or name..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none font-sans"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-100 text-sm font-medium px-2 py-1 cursor-pointer"
          >
            Cancel
          </button>
        </div>

        <div className="p-3 overflow-y-auto space-y-2 flex-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-400">
              No matching creators found.
            </div>
          ) : (
            filtered.map((creator) => {
              const hasStory = usersWithStories.has(creator.uid);
              return (
                <div
                  key={creator.uid}
                  onClick={() => {
                    onClose();
                    if (hasStory) {
                      openStoryViewer(creator.uid);
                    } else {
                      openCreatorProfile(creator.uid);
                    }
                  }}
                  className="w-full flex items-center justify-between gap-3 p-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl hover:bg-zinc-900 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatarButton userId={creator.uid} name={creator.displayName} photoURL={creator.photoURL} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-zinc-100 truncate hover:text-amber-400">
                        {creator.displayName}
                      </div>
                      <div className="text-xs text-zinc-400 font-mono tabular-nums truncate">
                        @{creator.handle}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-zinc-400 shrink-0">
                    {formatCompactCount(creator.followersCount)} followers
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function AppShell() {
  const {
    activeTab,
    setActiveTab,
    openCreatorProfile,
    currentCreator,
    isLoggedIn,
    authModalOpen,
    openAuthModal,
    closeAuthModal,
    toastMessage,
    updateAvailable,
    latestVersion,
    triggerUpdateNow,
    isBackgroundUploading,
    backgroundUploadProgress,
    isLiveModalOpen,
    closeLiveModal,
    unreadNotificationsCount,
    isNotificationsPanelOpen,
    openNotificationsPanel,
    closeNotificationsPanel,
    isAdmin,
    languageModalOpen,
    openLanguageModal,
    closeLanguageModal,
    language,
    t,
    draftStoryMediaUrl,
    closeStoryEditor,
    postNewStoryWithEdits,
  } = useApp();

  const [showSplash, setShowSplash] = useState(true);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showAiSearchModal, setShowAiSearchModal] = useState(false);
  const [showHelpSupportModal, setShowHelpSupportModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const handleNavClick = (tab: AppTab) => {
    if (tab === 'profile') {
      openCreatorProfile(currentCreator.uid);
    } else {
      setActiveTab(tab);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-dvh w-full max-w-[100vw] overflow-x-hidden bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 relative">
        {showSplash && <SplashScreen3D onComplete={() => setShowSplash(false)} />}
        <div className="absolute top-4 right-4">
          <button
            type="button"
            onClick={openLanguageModal}
            aria-label="Select Language"
            className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-amber-500 text-zinc-200 text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-lg"
          >
            <Globe className="w-4 h-4 text-amber-400" />
            <span className="uppercase font-mono">{language}</span>
          </button>
        </div>

        <div className="w-full max-w-md space-y-6 text-center animate-in fade-in duration-300 pt-6">
          <div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-amber-400 mb-2">SnapFlow</h1>
            <p className="text-sm text-zinc-400">Edit, Create & Share — Please log in or sign up to access SnapFlow.</p>
          </div>
          <AuthSetupCard mode="inline" />
        </div>

        {languageModalOpen && <LanguageSelectorModal isInitialSetup={false} onClose={closeLanguageModal} />}

        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs font-medium shadow-xl whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full max-w-[100vw] overflow-x-hidden bg-zinc-950 text-zinc-100 flex flex-col">
      {/* 3D Intro Splash Screen */}
      {showSplash && <SplashScreen3D onComplete={() => setShowSplash(false)} />}
      {languageModalOpen && <LanguageSelectorModal isInitialSetup={false} onClose={closeLanguageModal} />}

      {/* Top Bar Contract: 1-row, 3 zones (Wordmark — 4 concise links — 1 primary action) */}
      <header className="sticky top-0 z-30 h-14 w-full max-w-[100vw] bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-lg font-bold tracking-tight text-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SnapFlow
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            {(
              [
                { id: 'home', label: t('home') },
                { id: 'feed', label: t('reels') },
                { id: 'studio', label: t('studio') },
                { id: 'messages', label: t('messages') },
                { id: 'profile', label: t('profile') },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'text-zinc-100 border-b-2 border-amber-500'
                    : 'hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              aria-label="Search profiles"
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={openNotificationsPanel}
              aria-label="Notifications"
              className="relative p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-bold flex items-center justify-center shadow">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {isLoggedIn ? (
              <UserAvatarButton
                userId={currentCreator.uid}
                name={currentCreator.displayName}
                photoURL={currentCreator.photoURL}
                size="sm"
              />
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                aria-label="More options"
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showMoreMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowMoreMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        openLanguageModal();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800/80 hover:text-amber-400 transition-colors text-left cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                      <div className="flex-1 flex items-center justify-between">
                        <span>Language</span>
                        <span className="uppercase font-mono text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">{language}</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setShowAiSearchModal(true);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800/80 hover:text-amber-400 transition-colors text-left cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>AI Research</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setShowAdminModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-red-400 hover:bg-zinc-800/80 hover:text-red-300 transition-colors text-left cursor-pointer"
                      >
                        <Shield className="w-4 h-4 shrink-0" />
                        <span>Admin Panel</span>
                      </button>
                    )}

                    <div className="my-1 border-t border-zinc-800" />

                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setShowHelpSupportModal(true);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800/80 hover:text-amber-400 transition-colors text-left cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4 text-zinc-400 shrink-0" />
                      <span>Help & Support</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* New Update Available Floating Banner */}
      {updateAvailable && (
        <div className="sticky top-14 z-40 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-zinc-950 px-4 py-2.5 shadow-lg flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold tracking-tight">
            <span>✨ New Update Available (v{latestVersion})!</span>
            <span className="hidden sm:inline text-zinc-900 font-normal">Get the latest features and fixes instantly.</span>
          </div>
          <button
            type="button"
            onClick={() => void triggerUpdateNow()}
            className="px-3.5 py-1.5 rounded-lg bg-zinc-950 text-amber-400 hover:bg-zinc-900 text-xs font-bold transition-colors whitespace-nowrap shadow cursor-pointer"
          >
            Update Now
          </button>
        </div>
      )}

      {/* Background Upload Mini Progress Banner */}
      {isBackgroundUploading && (
        <div className="sticky top-14 z-40 bg-zinc-950/95 backdrop-blur-md border-b border-amber-500/40 px-4 py-2 flex items-center gap-3 shadow-lg">
          <div className="w-3 h-3 rounded-full bg-amber-400 animate-ping shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-200 mb-1">
              <span className="truncate">Uploading Reel in background...</span>
              <span className="font-mono text-amber-400 tabular-nums font-bold">{backgroundUploadProgress}%</span>
            </div>
            <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden border border-zinc-800">
              <div
                className="bg-amber-500 h-full transition-all duration-75 ease-linear rounded-full"
                style={{ width: `${backgroundUploadProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-h-0 w-full max-w-[100vw] overflow-x-hidden">
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'feed' && <SocialFeedView />}
        {activeTab === 'studio' && <StudioWorkspace />}
        {activeTab === 'messages' && <MessagesView />}
        {activeTab === 'profile' && <CreatorProfileView />}
      </main>

      {/* Fixed Bottom Navigation Bar with 6 items (Home, Reels, +, Studio, Messages, Profile) - Hidden on Reels (feed) page */}
      {activeTab !== 'feed' && (
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 inset-x-0 z-40 h-16 w-full max-w-[100vw] bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800/80"
        >
          <div className="max-w-xl mx-auto h-full grid grid-cols-6 items-center px-1">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'home' ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">Home</span>
            </button>

            {/* 2. Reels */}
            <button
              type="button"
              onClick={() => handleNavClick('feed')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                (activeTab as string) === 'feed' ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Film className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">Reels</span>
            </button>

            {/* 3. Center + Actions Button */}
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setShowActionMenu(true)}
                aria-label="Quick Actions Menu"
                className="w-11 h-11 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center shadow-lg shadow-amber-500/30 transition-transform active:scale-95 cursor-pointer"
              >
                <Plus className="w-6 h-6 stroke-[2.5]" />
              </button>
            </div>

            {/* 4. Studio */}
            <button
              type="button"
              onClick={() => handleNavClick('studio')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'studio' ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Clapperboard className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">Studio</span>
            </button>

            {/* 5. Messages */}
            <button
              type="button"
              onClick={() => handleNavClick('messages')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'messages' ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <StrongWhiteEnergyMessageIcon active={activeTab === 'messages'} />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">Messages</span>
            </button>

            {/* 6. Profile */}
            <button
              type="button"
              onClick={() => handleNavClick('profile')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'profile' ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">Profile</span>
            </button>
          </div>
        </nav>
      )}

      {/* Global Modals & Action Menu Popup */}
      {showActionMenu && <ActionMenuPopup onClose={() => setShowActionMenu(false)} />}
      {isLiveModalOpen && <LiveStreamModal onClose={closeLiveModal} />}
      {showSearchModal && <SearchModal onClose={() => setShowSearchModal(false)} />}
      {showAiSearchModal && <AiSearchAssistantModal onClose={() => setShowAiSearchModal(false)} />}
      {showHelpSupportModal && <HelpSupportFullScreenPage onClose={() => setShowHelpSupportModal(false)} />}
      {showAdminModal && <AdminPanelModal onClose={() => setShowAdminModal(false)} />}
      {isNotificationsPanelOpen && <NotificationsPanel onClose={closeNotificationsPanel} />}
      {authModalOpen && <AuthSetupCard mode="modal" onClose={closeAuthModal} />}
      <PublishModal />
      <HashtagExplorerModal />
      <StoryViewerModal />
      {draftStoryMediaUrl && (
        <StoryEditorModal
          mediaUrl={draftStoryMediaUrl}
          onClose={closeStoryEditor}
          onPublish={postNewStoryWithEdits}
        />
      )}
      <OfflineIndicator />

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs font-medium shadow-xl whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
