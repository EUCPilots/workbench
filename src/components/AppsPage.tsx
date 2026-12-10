import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Button,
  Spinner,
} from '@fluentui/react-components';
import {
  NavigationRegular,
  InfoRegular,
  InfoFilled,
  QuestionCircleRegular,
  BoxRegular,
  AppsListRegular,
  AppsListFilled,
  DataBarVerticalRegular,
  DataBarVerticalFilled,
  PanelLeftRegular,
} from '@fluentui/react-icons';
import AppsSidebar from './AppsSidebar';
import AppDetails from './AppDetails';
import AboutPage from './AboutPage';
import DashboardPage from './DashboardPage';
import ThemeToggle from './ThemeToggle';
import GlobalSearch from './GlobalSearch';
import ErrorBoundary from './ErrorBoundary';
import KeyboardShortcutsModal from './KeyboardShortcutsModal';
import Toast from './Toast';
import { useToastNotification } from '../utils/useToastNotification';
import type { AppRecord } from '../lib/appData';

interface AppData {
  meta: {
    appCount: number;
    versionCount: number;
    generatedAt: string;
  };
  apps: AppRecord[];
}

type Tab = 'apps' | 'dashboard' | 'about';

interface AppsPageProps {
  base: string;
}

function isUpdatedWithin(lastUpdated: string | null, hours: number): boolean {
  if (!lastUpdated) return false;
  try {
    return Date.now() - new Date(lastUpdated).getTime() <= hours * 3600 * 1000;
  } catch {
    return false;
  }
}

export default function AppsPage({ base }: AppsPageProps) {
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === 'undefined') return 'apps';
    const hash = window.location.hash.slice(1);
    if (hash === 'dashboard') return 'dashboard';
    if (hash === 'about') return 'about';
    return 'apps';
  });
  const [appData, setAppData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [navExpanded, setNavExpanded] = useState(false);
  const [favourites, setFavourites] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('favouriteApps');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [recentThresholdHours, setRecentThresholdHours] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('recentThresholdHours');
      const n = saved ? parseInt(saved, 10) : NaN;
      return isNaN(n) ? 48 : n;
    } catch {
      return 48;
    }
  });
  const [lastUpdatedFilterHours, setLastUpdatedFilterHours] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('lastUpdatedFilterHours');
      if (!saved || saved === 'all') return null;
      const n = parseInt(saved, 10);
      return isNaN(n) ? null : n;
    } catch {
      return null;
    }
  });
  const { toast, showToast, dismissToast } = useToastNotification();
  const [activeHelpDialog, setActiveHelpDialog] = useState<'welcome' | 'help' | null>(null);
  const sidebarSearchRef = useRef<HTMLInputElement>(null);
  const navToggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const catalogToggleRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const swipeStartX = useRef<number | null>(null);
  const swipeStartY = useRef<number | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem('welcomeDialogSeen') !== 'true') {
        setActiveHelpDialog('welcome');
      }
    } catch (error) {
      console.error('Unable to read welcome dialog preference', error);
      setActiveHelpDialog('welcome');
    }
  }, []);

  const closeHelpDialog = useCallback(() => {
    if (activeHelpDialog === 'welcome') {
      try {
        localStorage.setItem('welcomeDialogSeen', 'true');
      } catch (error) {
        console.error('Unable to save welcome dialog preference', error);
      }
    }
    setActiveHelpDialog(null);
  }, [activeHelpDialog]);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(searchQuery), 150);
    return () => clearTimeout(id);
  }, [searchQuery]);

  useEffect(() => {
    if (tab === 'apps') return;
    setSearchQuery('');
    setDebouncedQuery('');
    setLastUpdatedFilterHours(null);
    localStorage.setItem('lastUpdatedFilterHours', 'all');
  }, [tab]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const handler = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      if (e.matches) setSidebarOpen(false);
      else setSidebarOpen(true);
      setNavOpen(false);
    };
    setIsMobile(mq.matches);
    if (mq.matches) setSidebarOpen(false);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1100px)');
    const handler = (e: MediaQueryListEvent) => setNavExpanded(!e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const url = `${base}appdata.json`;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load app data (${r.status})`);
        return r.json();
      })
      .then((data: AppData) => {
        setAppData(data);
        if (data.apps.length > 0) {
          const hash = window.location.hash.slice(1);
          if (hash && data.apps.some((a) => a.name === hash)) {
            setSelectedApp(hash);
          } else {
            const saved = localStorage.getItem('selectedApp');
            const valid = saved && data.apps.some((a) => a.name === saved);
            setSelectedApp(valid ? saved : data.apps[0].name);
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [base]);

  const allApps = useMemo(() => appData?.apps ?? [], [appData]);

  useEffect(() => {
    function onHashChange() {
      const hash = window.location.hash.slice(1);
      if (hash === 'dashboard') {
        setTab('dashboard');
      } else if (hash === 'about') {
        setTab('about');
      } else if (hash && allApps.some((a) => a.name === hash)) {
        setSelectedApp(hash);
        setTab('apps');
      }
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [allApps]);

  const timeFilteredApps = useMemo(() => {
    if (lastUpdatedFilterHours === null) return allApps;
    return allApps.filter((a) => isUpdatedWithin(a.lastUpdated, lastUpdatedFilterHours));
  }, [allApps, lastUpdatedFilterHours]);

  const filteredApps = useMemo(() => {
    if (!debouncedQuery.trim()) return timeFilteredApps;
    const q = debouncedQuery.toLowerCase();
    return timeFilteredApps.filter(
      (a) => a.name.toLowerCase().includes(q) || a.displayName.toLowerCase().includes(q)
    );
  }, [timeFilteredApps, debouncedQuery]);

  const orderedApps = useMemo(() => {
    const pinned = filteredApps.filter((a) => favourites.has(a.name));
    const rest = filteredApps.filter((a) => !favourites.has(a.name));
    return [...pinned, ...rest];
  }, [filteredApps, favourites]);

  useEffect(() => {
    if (orderedApps.length === 0) return;
    if (!selectedApp || !orderedApps.some((a) => a.name === selectedApp)) {
      setSelectedApp(orderedApps[0].name);
    }
  }, [orderedApps, selectedApp]);

  const handleSelectApp = useCallback((name: string, keepOpen = false) => {
    setSelectedApp(name);
    localStorage.setItem('selectedApp', name);
    history.replaceState(null, '', `#${name}`);
    if (isMobile && !keepOpen) {
      setSidebarOpen(false);
      requestAnimationFrame(() => mainRef.current?.focus());
    }
  }, [isMobile]);

  const handleGlobalSearchSelect = useCallback((appName: string) => {
    setTab('apps');
    setNavOpen(false);
    setSelectedApp(appName);
    localStorage.setItem('selectedApp', appName);
    history.replaceState(null, '', `#${appName}`);
    if (isMobile) setSidebarOpen(false);
  }, [isMobile]);

  const handleToggleFavourite = useCallback((name: string) => {
    setFavourites((prev) => {
      const wasAdded = !prev.has(name);
      const next = new Set(prev);
      
      if (wasAdded) {
        next.add(name);
        const appRecord = appData?.apps.find((a) => a.name === name);
        showToast({
          id: `fav-${name}`,
          title: `Pinned "${appRecord?.displayName || name}"`,
          intent: 'success',
          actionText: 'Undo',
          actionFn: () => {
            setFavourites((f) => {
              const undo = new Set(f);
              undo.delete(name);
              localStorage.setItem('favouriteApps', JSON.stringify(Array.from(undo)));
              return undo;
            });
            dismissToast();
          },
          timeout: 5000,
        });
      } else {
        next.delete(name);
        const appRecord = appData?.apps.find((a) => a.name === name);
        showToast({
          id: `unfav-${name}`,
          title: `Unpinned "${appRecord?.displayName || name}"`,
          intent: 'success',
          actionText: 'Undo',
          actionFn: () => {
            setFavourites((f) => {
              const undo = new Set(f);
              undo.add(name);
              localStorage.setItem('favouriteApps', JSON.stringify(Array.from(undo)));
              return undo;
            });
            dismissToast();
          },
          timeout: 5000,
        });
      }
      
      localStorage.setItem('favouriteApps', JSON.stringify(Array.from(next)));
      return next;
    });
  }, [appData, showToast, dismissToast]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const inInput = ['INPUT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable;

      if ((activeHelpDialog || document.body.classList.contains('search-open')) && e.key !== '?') return;

      if (e.key === 'Escape' && navOpen) {
        setNavOpen(false);
        navToggleRef.current?.focus();
        return;
      }

      if (e.key === 'Escape' && isMobile && sidebarOpen) {
        setSidebarOpen(false);
        catalogToggleRef.current?.focus();
        return;
      }

      if (e.key === '?' && !inInput) {
        e.preventDefault();
        if (activeHelpDialog) closeHelpDialog();
        else setActiveHelpDialog('help');
        return;
      }

      if (e.key === 'f' && !inInput && selectedApp) {
        e.preventDefault();
        handleToggleFavourite(selectedApp);
        return;
      }

      if (tab !== 'apps') return;

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        setSidebarOpen(true);
        setNavOpen(false);
        requestAnimationFrame(() => {
          sidebarSearchRef.current?.focus();
          sidebarSearchRef.current?.select();
        });
        return;
      }

      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inInput &&
          !target.closest('button, a, [role="dialog"], [role="menu"], [role="tablist"]')) {
        e.preventDefault();
        const idx = orderedApps.findIndex((a) => a.name === selectedApp);
        const next =
          e.key === 'ArrowDown'
            ? Math.min(idx + 1, orderedApps.length - 1)
            : Math.max(idx - 1, 0);
        const nextApp = orderedApps[next];
        if (nextApp && nextApp.name !== selectedApp) {
          handleSelectApp(nextApp.name);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, orderedApps, selectedApp, activeHelpDialog, closeHelpDialog, handleSelectApp, handleToggleFavourite, isMobile, navOpen, sidebarOpen]);

  const selectedEntry = useMemo(
    () => allApps.find((a) => a.name === selectedApp) ?? null,
    [allApps, selectedApp]
  );

  const NAV_TABS: { id: Tab; label: string; icon: React.ReactElement; selectedIcon: React.ReactElement }[] = [
    { id: 'apps', label: 'Apps', icon: <AppsListRegular />, selectedIcon: <AppsListFilled /> },
    { id: 'dashboard', label: 'Dashboard', icon: <DataBarVerticalRegular />, selectedIcon: <DataBarVerticalFilled /> },
    { id: 'about', label: 'About', icon: <InfoRegular />, selectedIcon: <InfoFilled /> },
  ];

  function handleThresholdChange(h: number) {
    setRecentThresholdHours(h);
    localStorage.setItem('recentThresholdHours', String(h));
  }

  function handleLastUpdatedFilterChange(hours: number | null) {
    setLastUpdatedFilterHours(hours);
    localStorage.setItem('lastUpdatedFilterHours', hours === null ? 'all' : String(hours));
    if (hours !== null) {
      handleThresholdChange(hours);
    }
  }

  function handleTabChange(t: Tab) {
    setTab(t);
    if (t === 'dashboard') history.replaceState(null, '', '#dashboard');
    else if (t === 'about') history.replaceState(null, '', '#about');
    else if (selectedApp) history.replaceState(null, '', `#${selectedApp}`);
    else history.replaceState(null, '', location.pathname);
    if (isMobile) {
      setNavOpen(false);
      setSidebarOpen(t === 'apps');
      requestAnimationFrame(() => {
        if (t === 'apps') sidebarSearchRef.current?.focus();
        else mainRef.current?.focus();
      });
    }
  }

  function handleSidebarTouchStart(e: React.TouchEvent) {
    swipeStartX.current = e.touches[0].clientX;
    swipeStartY.current = e.touches[0].clientY;
  }

  function handleSidebarTouchEnd(e: React.TouchEvent) {
    if (swipeStartX.current === null || swipeStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - swipeStartX.current;
    const dy = e.changedTouches[0].clientY - swipeStartY.current;
    swipeStartX.current = null;
    swipeStartY.current = null;
    if (dx < -50 && Math.abs(dy) < Math.abs(dx) / 2) {
      setSidebarOpen(false);
      catalogToggleRef.current?.focus();
    }
  }

  return (
    <>
      <KeyboardShortcutsModal
        open={activeHelpDialog !== null}
        welcome={activeHelpDialog === 'welcome'}
        onClose={closeHelpDialog}
      />

      {/* Header */}
      <header className="app-header">
        <div className="app-header__left">
        {isMobile && (
          <Button
            ref={navToggleRef}
            appearance="subtle"
            className="header-icon-btn"
            icon={<NavigationRegular />}
            onClick={() => {
              setSidebarOpen(false);
              if (!navOpen) {
                setNavOpen(true);
                requestAnimationFrame(() => navRef.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus());
              } else {
                setNavOpen(false);
              }
            }}
            aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={navOpen}
            aria-controls="primary-navigation"
          />
        )}
          <span className="app-header__title">Evergreen Workbench</span>
        </div>
        <div className="app-header__right">
          {tab === 'apps' && (
            <Button
              ref={catalogToggleRef}
              appearance="subtle"
              className="header-icon-btn"
              icon={<PanelLeftRegular />}
              onClick={() => {
                setNavOpen(false);
                if (isMobile && !sidebarOpen) {
                  requestAnimationFrame(() => sidebarSearchRef.current?.focus());
                }
                setSidebarOpen((open) => !open);
              }}
              aria-label={sidebarOpen ? 'Hide application list' : 'Show application list'}
              aria-expanded={sidebarOpen}
              aria-controls="application-list"
              title={sidebarOpen ? 'Hide application list' : 'Show application list'}
            />
          )}
          {appData && (
            <GlobalSearch apps={allApps} onSelect={handleGlobalSearchSelect} />
          )}
          <Button
            appearance="subtle"
            className="header-icon-btn"
            icon={<QuestionCircleRegular />}
            onClick={() => setActiveHelpDialog('help')}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
          />
          <ThemeToggle />
        </div>
      </header>

      {/* Body */}
      <div className="app-body">
        {isMobile && navOpen && (
          <div className="sidebar-backdrop" onClick={() => {
            setNavOpen(false);
            navToggleRef.current?.focus();
          }} aria-hidden="true" />
        )}
        <nav
          ref={navRef}
          id="primary-navigation"
          className={`primary-nav${navExpanded ? ' primary-nav--expanded' : ''}${navOpen ? ' primary-nav--open' : ''}`}
          data-active-tab={tab}
          aria-label="Main navigation"
          inert={isMobile && !navOpen}
        >
          {!isMobile && (
            <Button
              appearance="subtle"
              className="primary-nav__item primary-nav__toggle"
              icon={<NavigationRegular />}
              onClick={() => setNavExpanded((expanded) => !expanded)}
              aria-label={navExpanded ? 'Collapse navigation' : 'Expand navigation'}
              aria-expanded={navExpanded}
              aria-controls="primary-navigation"
              title={navExpanded ? 'Collapse navigation' : 'Expand navigation'}
            />
          )}
          {NAV_TABS.map((item) => (
            <Button
              key={item.id}
              appearance="subtle"
              className={`primary-nav__item${tab === item.id ? ' primary-nav__item--selected' : ''}`}
              icon={tab === item.id ? item.selectedIcon : item.icon}
              aria-current={tab === item.id ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
              onClick={() => handleTabChange(item.id)}
            >
              <span className="primary-nav__label">{item.label}</span>
            </Button>
          ))}
        </nav>
        {isMobile && sidebarOpen && tab === 'apps' && (
          <div
            className="sidebar-backdrop"
            onClick={() => {
              setSidebarOpen(false);
              catalogToggleRef.current?.focus();
            }}
            aria-hidden="true"
          />
        )}

        {tab === 'apps' && (
          <aside
            id="application-list"
            className={`sidebar${sidebarOpen ? ' sidebar--open' : ' sidebar--closed'}${isMobile ? ' sidebar--mobile' : ''}`}
            aria-label="Application list"
            inert={!sidebarOpen}
            onTouchStart={isMobile ? handleSidebarTouchStart : undefined}
            onTouchEnd={isMobile ? handleSidebarTouchEnd : undefined}
          >
            {loading ? (
              <div className="empty-state">
                <Spinner size="medium" label="Loading applications…" />
              </div>
            ) : error ? (
              <div className="empty-state">
                <span className="empty-state__title">Error loading data</span>
                <span className="empty-state__subtitle">{error}</span>
              </div>
            ) : (
              <AppsSidebar
                apps={filteredApps}
                selectedApp={selectedApp}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectApp={handleSelectApp}
                totalCount={allApps.length}
                favourites={favourites}
                onToggleFavourite={handleToggleFavourite}
                searchRef={sidebarSearchRef}
                lastUpdatedFilterHours={lastUpdatedFilterHours}
                onLastUpdatedFilterChange={handleLastUpdatedFilterChange}
              />
            )}
          </aside>
        )}

        <main ref={mainRef} id="main-content" tabIndex={-1} className={`main-content${!sidebarOpen || isMobile || tab !== 'apps' ? ' main-content--expanded' : ''}`}>
          {tab === 'apps' && (
            <>
              {loading ? (
                <div className="empty-state" style={{ flex: 1 }}>
                  <Spinner size="medium" />
                </div>
              ) : selectedEntry ? (
                <ErrorBoundary key={selectedEntry.name} label="AppDetails">
                  <AppDetails
                    key={selectedEntry.name}
                    appName={selectedEntry.name}
                    displayName={selectedEntry.displayName}
                    link={selectedEntry.link}
                    versions={selectedEntry.versions}
                    lastUpdated={selectedEntry.lastUpdated}
                    winget={selectedEntry.winget}
                    onBack={isMobile ? () => {
                      setSidebarOpen(true);
                      requestAnimationFrame(() => sidebarSearchRef.current?.focus());
                    } : undefined}
                    base={base}
                  />
                </ErrorBoundary>
              ) : (
                <div className="empty-state empty-state--onboarding" style={{ flex: 1 }}>
                  <div className="onboarding-panel" role="status" aria-live="polite">
                    <span className="onboarding-panel__eyebrow">Welcome to Evergreen Workbench</span>
                    <BoxRegular aria-hidden="true" className="empty-state__icon" />
                    <h2 className="empty-state__title">Track the latest app versions with confidence.</h2>
                    <p className="empty-state__subtitle">
                      Browse the catalog, pin the apps you care about, and jump straight to the
                      version history you need.
                    </p>

                    <div className="onboarding-panel__steps" aria-label="Onboarding steps">
                      <div className="onboarding-step">
                        <span className="onboarding-step__index">1</span>
                        <div>
                          <strong>Pin apps</strong>
                          <small>Keep your most important workloads at the top.</small>
                        </div>
                      </div>
                      <div className="onboarding-step">
                        <span className="onboarding-step__index">2</span>
                        <div>
                          <strong>Filter and sort</strong>
                          <small>Focus on recent updates and the app details that matter most.</small>
                        </div>
                      </div>
                      <div className="onboarding-step">
                        <span className="onboarding-step__index">3</span>
                        <div>
                          <strong>Press / to search</strong>
                          <small>Find any app instantly and start from the first relevant result.</small>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'dashboard' && (
            <ErrorBoundary label="DashboardPage">
              <DashboardPage
                apps={allApps}
                totalVersionCount={appData?.meta.versionCount ?? 0}
                onSelectApp={handleGlobalSearchSelect}
                recentThresholdHours={recentThresholdHours}
              />
            </ErrorBoundary>
          )}

          {tab === 'about' && (
            <AboutPage
              appCount={appData?.meta.appCount ?? 0}
              versionCount={appData?.meta.versionCount ?? 0}
              generatedAt={appData?.meta.generatedAt ?? ''}
            />
          )}
        </main>
      </div>
      
      <Toast message={toast} onDismiss={dismissToast} />
    </>
  );
}
