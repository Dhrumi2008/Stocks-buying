import React, { useEffect, useState } from 'react';
import { type AppRoute, Layout } from './components/Layout.tsx';
import { SignInModal } from './components/SignInModal.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import type { MarketDataMetadata } from './data/provider.ts';
import { BudgetModePage } from './pages/BudgetModePage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LearnPage } from './pages/LearnPage.tsx';
import { MethodologyPage } from './pages/MethodologyPage.tsx';
import { StockDetailPage } from './pages/StockDetailPage.tsx';
import { WatchlistPage } from './pages/WatchlistPage.tsx';

function parseRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return { page: 'home' };
  const path = window.location.pathname;
  if (path.startsWith('/stock/')) {
    const symbol = decodeURIComponent(path.replace('/stock/', '')).trim().toUpperCase();
    if (symbol) return { page: 'detail', symbol };
  }
  if (path === '/explore') return { page: 'explore' };
  if (path === '/budget') return { page: 'budget' };
  if (path === '/watchlist') return { page: 'watchlist' };
  if (path === '/learn') return { page: 'learn' };
  if (path === '/methodology') return { page: 'methodology' };
  return { page: 'home' };
}

function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'explore':
      return '/explore';
    case 'budget':
      return '/budget';
    case 'detail':
      return `/stock/${encodeURIComponent(route.symbol)}`;
    case 'watchlist':
      return '/watchlist';
    case 'learn':
      return '/learn';
    case 'methodology':
      return '/methodology';
  }
}

function AppShell() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [metadata, setMetadata] = useState<MarketDataMetadata | null>(null);
  const [inRangeCount, setInRangeCount] = useState<number>(0);

  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/metadata')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setMetadata({
          asOfDate: data.asOfDate,
          dataSource: data.dataSource,
          lastSyncedAt: data.lastSyncedAt,
          stockCount: data.stockCount,
        });
        setInRangeCount(data.inDefaultRangeCount ?? 0);
      })
      .catch(() => {
        // Non-fatal metadata load
      });
    return () => {
      active = false;
    };
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    const targetPath = routeToPath(next);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout route={route} onNavigate={navigate}>
      {route.page === 'home' && (
        <HomePage metadata={metadata} inRangeCount={inRangeCount} onNavigate={navigate} />
      )}
      {route.page === 'explore' && (
        <ExplorePage onSelectStock={(symbol) => navigate({ page: 'detail', symbol })} />
      )}
      {route.page === 'budget' && (
        <BudgetModePage
          initialAmount={route.initialAmount}
          onSelectStock={(symbol) => navigate({ page: 'detail', symbol })}
        />
      )}
      {route.page === 'detail' && (
        <StockDetailPage
          symbol={route.symbol}
          onBack={() => navigate({ page: 'explore' })}
        />
      )}
      {route.page === 'watchlist' && (
        <WatchlistPage
          onSelectStock={(symbol) => navigate({ page: 'detail', symbol })}
          onBrowseExplore={() => navigate({ page: 'explore' })}
        />
      )}
      {route.page === 'learn' && <LearnPage />}
      {route.page === 'methodology' && <MethodologyPage metadata={metadata} />}
      <SignInModal />
    </Layout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
