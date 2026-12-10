import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button, Input } from '@fluentui/react-components';
import { SearchRegular, HistoryRegular, AppGenericRegular, DismissRegular } from '@fluentui/react-icons';
import type { AppRecord, AppVersion } from '../lib/appData';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface SearchMatch {
  field: string;
  value: string;
}

interface AppResult {
  appName: string;
  displayName: string;
  matches: SearchMatch[];
}

interface GlobalSearchProps {
  apps: Pick<AppRecord, 'name' | 'displayName' | 'versions' | 'winget'>[];
  onSelect: (appName: string) => void;
}

const VERSION_FIELDS: Array<{ key: keyof AppVersion; label: string }> = [
  { key: 'Version', label: 'Version' },
  { key: 'URI', label: 'URI' },
  { key: 'Language', label: 'Language' },
  { key: 'Architecture', label: 'Architecture' },
  { key: 'Type', label: 'Type' },
];

const MAX_APP_RESULTS = 8;
const MAX_VERSION_MATCHES = 2;

const HISTORY_KEY = 'searchHistory';
const MAX_HISTORY = 8;

function loadHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(history: string[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch { /* ignore */ }
}

export default function GlobalSearch({ apps, onSelect }: GlobalSearchProps) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setInputValue('');
      setQuery('');
      setActiveIndex(0);
      setShowAll(false);
      setSearchHistory(loadHistory());
      requestAnimationFrame(() => inputRef.current?.focus());
      document.body.classList.add('search-open');
    } else {
      document.body.classList.remove('search-open');
    }
    return () => {
      document.body.classList.remove('search-open');
      if (open) previousFocusRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    const id = setTimeout(() => setQuery(inputValue), 200);
    return () => clearTimeout(id);
  }, [inputValue]);

  const appsWithLower = useMemo(
    () => apps.map((a) => ({ ...a, lowerName: a.name.toLowerCase(), lowerDisplayName: a.displayName.toLowerCase() })),
    [apps]
  );

  const allResults = useMemo<AppResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const out: AppResult[] = [];

    for (const app of appsWithLower) {
      const nameMatch = app.lowerDisplayName.includes(q) || app.lowerName.includes(q);

      const packages = app.winget?.packages ?? [];
      const packageMatch = packages.find(({ id }) => id.toLowerCase() === q)
        ?? packages.find(({ id }) => id.toLowerCase().includes(q));
      const versionMatches: SearchMatch[] = [];
      for (let i = 0; i < app.versions.length; i++) {
        if (versionMatches.length >= MAX_VERSION_MATCHES) break;
        const v = app.versions[i];
        for (const { key, label } of VERSION_FIELDS) {
          const val = String(v[key] ?? '');
          if (val && val.toLowerCase().includes(q)) {
            versionMatches.push({ field: label, value: val });
            break;
          }
        }
      }

      const matches = packageMatch
        ? [{ field: 'WinGet ID', value: packageMatch.id }, ...versionMatches]
        : versionMatches;
      if (nameMatch || matches.length > 0) {
        out.push({ appName: app.name, displayName: app.displayName, matches });
      }
    }

    return out;
  }, [appsWithLower, query]);

  const results = useMemo(
    () => inputValue === query ? (showAll ? allResults : allResults.slice(0, MAX_APP_RESULTS)) : [],
    [allResults, showAll, inputValue, query]
  );
  const hiddenCount = inputValue === query ? allResults.length - results.length : 0;

  const flatItems: Array<{ appName: string }> = useMemo(
    () => results.map((r) => ({ appName: r.appName })),
    [results]
  );

  const handleSelect = useCallback((appName: string) => {
    const q = inputValue.trim();
    if (q) {
      const next = [q, ...searchHistory.filter((h) => h !== q)].slice(0, MAX_HISTORY);
      setSearchHistory(next);
      saveHistory(next);
    }
    setOpen(false);
    onSelect(appName);
  }, [inputValue, searchHistory, onSelect]);

  function applyHistoryQuery(q: string) {
    setInputValue(q);
  }

  function removeHistoryEntry(q: string, e: React.MouseEvent) {
    e.stopPropagation();
    const next = searchHistory.filter((h) => h !== q);
    setSearchHistory(next);
    saveHistory(next);
  }

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, Math.max(flatItems.length - 1, 0)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (flatItems[activeIndex]) handleSelect(flatItems[activeIndex].appName);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    },
    [flatItems, activeIndex, handleSelect]
  );

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-index="${activeIndex}"]`) as HTMLElement | null;
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  useEffect(() => {
    setActiveIndex(0);
    setShowAll(false);
  }, [allResults]);

  function highlightMatch(text: string, q: string) {
    if (!q) return <>{text}</>;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return <>{text}</>;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="search-highlight">{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  }

  function handleOverlayKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Tab' || !modalRef.current) return;
    const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) { e.preventDefault(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  return (
    <>
      <Button
        appearance="subtle"
        icon={<SearchRegular />}
        onClick={() => setOpen(true)}
        aria-label="Open global search"
        title="Search (Ctrl+K)"
        className="global-search-trigger"
      >
        <span className="global-search-trigger__label">Search</span>
        <kbd className="global-search-trigger__kbd">Ctrl K</kbd>
      </Button>
      {open && createPortal(
    <div
      className="global-search-overlay dialog-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
      onKeyDown={handleOverlayKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-title"
      aria-label="Global search"
    >
      <div className="global-search-modal" ref={modalRef}>
        <div className="global-search-header">
          <h2 id="global-search-title" className="global-search-title">Search applications</h2>
        </div>
        <div className="global-search-input-row">
          <Input
            ref={inputRef}
            contentBefore={<SearchRegular aria-hidden="true" style={{ width: 16, height: 16 }} />}
            contentAfter={
              inputValue ? (
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<DismissRegular style={{ width: 14, height: 14 }} />}
                  onClick={() => { setInputValue(''); setQuery(''); }}
                  aria-label="Clear search"
                  className="global-search-clear"
                />
              ) : (
                <kbd className="global-search-esc">Esc</kbd>
              )
            }
            className="global-search-input"
            placeholder="Search apps, versions, WinGet IDs…"
            value={inputValue}
            onChange={(_e, data) => setInputValue(data.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-label="Search apps, versions, and WinGet IDs"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls={results.length > 0 ? 'global-search-results' : undefined}
            aria-activedescendant={results[activeIndex] ? `global-search-result-${activeIndex}` : undefined}
            style={{ width: '100%' }}
          />
        </div>

        {inputValue.trim() === '' && searchHistory.length === 0 && (
          <div className="global-search-hint">
            Search across all apps, version data, and WinGet package IDs
          </div>
        )}

        {inputValue.trim() === '' && searchHistory.length > 0 && (
          <div className="global-search-history">
            <div className="global-search-history__header">Recent searches</div>
            <ul className="global-search-history__list">
              {searchHistory.map((h) => (
                <li key={h} className="global-search-history__item">
                  <button type="button" className="global-search-history__apply" onClick={() => { applyHistoryQuery(h); inputRef.current?.focus(); }}>
                    <HistoryRegular aria-hidden="true" style={{ width: 12, height: 12 }} />
                    <span className="global-search-history__text">{h}</span>
                  </button>
                  <button
                    className="global-search-history__remove"
                    onClick={(e) => removeHistoryEntry(h, e)}
                    aria-label={`Remove "${h}" from history`}
                  >
                    <DismissRegular aria-hidden="true" style={{ width: 12, height: 12 }} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {inputValue.trim() !== '' && inputValue === query && results.length === 0 && (
          <div className="global-search-empty" role="status">
            No results for <strong>"{inputValue}"</strong>
          </div>
        )}
        {inputValue.trim() !== '' && inputValue !== query && (
          <div className="global-search-hint" role="status">Searching…</div>
        )}

        {results.length > 0 && (
          <ul
            id="global-search-results"
            className="global-search-results"
            ref={listRef}
            role="listbox"
          >
            {results.map((result, idx) => (
              <li
                key={result.appName}
                id={`global-search-result-${idx}`}
                data-index={idx}
                className={`global-search-result${activeIndex === idx ? ' global-search-result--active' : ''}`}
                role="option"
                aria-selected={activeIndex === idx}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(result.appName)}
              >
                <div className="global-search-result__name">
                  <AppGenericRegular aria-hidden="true" className="global-search-result__icon" style={{ width: 13, height: 13 }} />
                  {highlightMatch(result.displayName, query.trim())}
                </div>

                {result.matches.length > 0 && (
                  <ul className="global-search-matches">
                    {result.matches.map((m, mi) => (
                      <li key={mi} className="global-search-match">
                        <span className="global-search-match__field">{m.field}</span>
                        <span className="global-search-match__value">
                          {m.field === 'URI'
                            ? highlightMatch(
                                m.value.length > 60 ? '…' + m.value.slice(-57) : m.value,
                                query.trim()
                              )
                            : highlightMatch(m.value, query.trim())}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}

        {hiddenCount > 0 && (
          <button className="global-search-show-more" onClick={() => setShowAll(true)}>
            Show {hiddenCount} more result{hiddenCount !== 1 ? 's' : ''}
          </button>
        )}

        {results.length > 0 && (
          <div className="global-search-footer">
            <span><kbd>↑↓</kbd> navigate</span>
            <span><kbd>↵</kbd> select</span>
            <span><kbd>Esc</kbd> close</span>
          </div>
        )}
      </div>
    </div>,
        document.body
      )}
    </>
  );
}
