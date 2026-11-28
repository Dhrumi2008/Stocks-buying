import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  Home,
  LogOut,
  Moon,
  Share2,
  Sun,
  Wallet,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { ShareModal } from './ShareModal.tsx';

export type AppRoute =
  | { page: 'home' }
  | { page: 'explore' }
  | { page: 'budget'; initialAmount?: number }
  | { page: 'detail'; symbol: string }
  | { page: 'watchlist' }
  | { page: 'learn' }
  | { page: 'methodology' };

interface LayoutProps {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
  children: React.ReactNode;
}

export function Layout({ route, onNavigate, children }: LayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, openAuthModal, signOut, watchlistSymbols } = useAuth();
  const [shareOpen, setShareOpen] = useState(false);

  const navItems: Array<{ id: AppRoute['page']; label: string; target: AppRoute }> = [
    { id: 'explore', label: 'Explore', target: { page: 'explore' } },
    { id: 'budget', label: 'Budget Mode', target: { page: 'budget' } },
    { id: 'watchlist', label: 'Watchlist', target: { page: 'watchlist' } },
    { id: 'learn', label: 'Learn', target: { page: 'learn' } },
    { id: 'methodology', label: 'Methodology', target: { page: 'methodology' } },
  ];

  const mobileTabs: Array<{
    id: AppRoute['page'];
    label: string;
    target: AppRoute;
    Icon: typeof Home;
  }> = [
    { id: 'home', label: 'Home', target: { page: 'home' }, Icon: Home },
    { id: 'explore', label: 'Explore', target: { page: 'explore' }, Icon: Compass },
    { id: 'budget', label: 'Budget', target: { page: 'budget' }, Icon: Wallet },
    { id: 'watchlist', label: 'Watchlist', target: { page: 'watchlist' }, Icon: Bookmark },
    { id: 'learn', label: 'Learn', target: { page: 'learn' }, Icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones (Wordmark — 5 nav links — 1 action cluster) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 md:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="text-lg font-bold font-display tracking-tight text-teal-800 dark:text-teal-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
          >
            PehleShare
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {navItems.map((item) => {
              const active =
                route.page === item.id || (route.page === 'detail' && item.id === 'explore');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-white'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.id === 'watchlist' && watchlistSymbols.size > 0
                    ? ` (${watchlistSymbols.size})`
                    : ''}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Share, Theme & Account action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label="Share this app"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Share this app</span>
              <span className="sm:hidden">Share</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <button
                type="button"
                onClick={signOut}
                title={`Signed in as ${user.email ?? 'User'} — click to sign out`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="max-w-[76px] sm:max-w-[110px] truncate">
                  {user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Account'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3 sm:px-4 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {children}
      </main>

      {/* Mandatory Educational Disclaimer Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 pb-20 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              PehleShare · NIFTY 500 Educational Explorer (₹100 – ₹2,000)
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'learn' })}
                className="hover:underline"
              >
                Beginner Glossary
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'methodology' })}
                className="hover:underline"
              >
                Methodology &amp; Data Sources
              </button>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-4xl">
            {APP_CONFIG.disclaimer}
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (56px height + 56px top bar = 112px < 15% of mobile viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md grid grid-cols-5 items-center"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.Icon;
          const active =
            route.page === tab.id || (route.page === 'detail' && tab.id === 'explore');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.target)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}
