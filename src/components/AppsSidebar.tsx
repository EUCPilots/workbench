import { useMemo, useEffect, useRef, memo } from 'react';
import { Button, ToggleButton, SearchBox } from '@fluentui/react-components';
import { StarRegular, StarFilled } from '@fluentui/react-icons';

function isRecent(lastUpdated: string | null, thresholdMs: number): boolean {
  if (!lastUpdated) return false;
  try {
    return Date.now() - new Date(lastUpdated).getTime() <= thresholdMs;
  } catch {
    return false;
  }
}

const THRESHOLD_PRESETS = [
  { label: '24h', hours: 24 },
  { label: '48h', hours: 48 },
  { label: '72h', hours: 72 },
  { label: '1w', hours: 168 },
  { label: 'All', hours: null },
];

interface AppItem {
  name: string;
  displayName: string;
  lastUpdated: string | null;
}

interface AppsSidebarProps {
  apps: AppItem[];
  selectedApp: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectApp: (name: string, keepOpen?: boolean) => void;
  totalCount: number;
  favourites: Set<string>;
  onToggleFavourite: (name: string) => void;
  searchRef?: React.RefObject<HTMLInputElement | null>;
  lastUpdatedFilterHours: number | null;
  onLastUpdatedFilterChange: (h: number | null) => void;
}

interface AppListItemProps {
  app: AppItem;
  isActive: boolean;
  isFav: boolean;
  onSelect: (name: string) => void;
  onToggleFavourite: (name: string) => void;
  thresholdMs: number | null;
}

const AppListItem = memo(function AppListItem({ app, isActive, isFav, onSelect, onToggleFavourite, thresholdMs }: AppListItemProps) {
  const recent = thresholdMs !== null && isRecent(app.lastUpdated, thresholdMs);
  return (
    <li
      data-name={app.name}
      className={`app-list__item${isActive ? ' app-list__item--active' : ''}`}
      title={recent ? `${app.displayName} — updated recently` : app.displayName}
    >
      <button
        type="button"
        className="app-list__item-name"
        tabIndex={isActive ? 0 : -1}
        aria-current={isActive ? 'true' : undefined}
        onClick={() => onSelect(app.name)}
      >
        {app.displayName}
      </button>
      <span className="app-list__item-actions">
        {recent && (
          <span className="app-list__badge" aria-label="Updated recently" title="Updated in the selected timeframe" />
        )}
        <Button
          appearance="subtle"
          size="small"
          icon={isFav ? <StarFilled aria-hidden="true" /> : <StarRegular aria-hidden="true" />}
          className={`app-list__star${isFav ? ' app-list__star--active' : ''}`}
          onClick={(e) => { e.stopPropagation(); onToggleFavourite(app.name); }}
          tabIndex={isActive ? 0 : -1}
          aria-label={isFav ? `Unpin ${app.displayName}` : `Pin ${app.displayName}`}
          title={isFav ? 'Remove from pinned' : 'Pin to top'}
        />
      </span>
    </li>
  );
});

export default function AppsSidebar({
  apps,
  selectedApp,
  searchQuery,
  onSearchChange,
  onSelectApp,
  totalCount,
  favourites,
  onToggleFavourite,
  searchRef,
  lastUpdatedFilterHours,
  onLastUpdatedFilterChange,
}: AppsSidebarProps) {
  const thresholdMs = lastUpdatedFilterHours === null ? null : lastUpdatedFilterHours * 3600 * 1000;
  const listRef = useRef<HTMLUListElement>(null);

  const { pinned, rest } = useMemo(() => {
    const pinned = apps.filter((a) => favourites.has(a.name));
    const rest = apps.filter((a) => !favourites.has(a.name));
    return { pinned, rest };
  }, [apps, favourites]);

  useEffect(() => {
    if (!selectedApp || !listRef.current) return;
    const el = listRef.current.querySelector(
      `[data-name="${CSS.escape(selectedApp)}"]`
    ) as HTMLElement | null;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedApp]);

  function renderItem(app: AppItem) {
    return (
      <AppListItem
        key={app.name}
        app={app}
        isActive={selectedApp === app.name}
        isFav={favourites.has(app.name)}
        onSelect={onSelectApp}
        onToggleFavourite={onToggleFavourite}
        thresholdMs={thresholdMs}
      />
    );
  }

  function handleListKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
    if (!event.currentTarget.contains(event.target as Node) ||
        !(event.target as HTMLElement).classList.contains('app-list__item-name')) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;

    event.preventDefault();
    const ordered = [...pinned, ...rest];
    const index = ordered.findIndex((app) => app.name === selectedApp);
    const nextIndex = event.key === 'Home' ? 0
      : event.key === 'End' ? ordered.length - 1
      : Math.max(0, Math.min(ordered.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    const next = ordered[nextIndex];
    if (!next) return;
    onSelectApp(next.name, true);
    requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLButtonElement>(
        `[data-name="${CSS.escape(next.name)}"] .app-list__item-name`
      )?.focus();
    });
  }

  return (
    <div className="apps-panel">
      <p className="apps-panel__count" id="apps-list-label">
        <span>Applications</span>
        <span>{apps.length.toLocaleString()} of {totalCount.toLocaleString()}</span>
      </p>

      <div className="apps-panel__search">
        <SearchBox
          ref={searchRef}
          placeholder="Search..."
          value={searchQuery}
          onChange={(_e, data) => onSearchChange(data.value)}
          aria-label="Search applications"
          style={{ width: '100%' }}
        />
      </div>

      <ul
        ref={listRef}
        className="app-list"
        aria-labelledby="apps-list-label"
        onKeyDown={handleListKeyDown}
      >
        {pinned.length > 0 && (
          <>
            {pinned.map(renderItem)}
            <li className="app-list__divider" role="separator" aria-hidden="true" />
          </>
        )}
        {rest.map(renderItem)}
      </ul>

      <div className="apps-panel__settings">
        <span className="apps-panel__settings-label">Recent:</span>
        <div className="apps-panel__settings-presets">
          {THRESHOLD_PRESETS.map(({ label, hours }) => (
            <ToggleButton
              key={label}
              size="small"
              checked={lastUpdatedFilterHours === hours}
              onClick={() => onLastUpdatedFilterChange(hours)}
              title={hours === null ? 'Show all applications' : `Show apps updated in the last ${label}`}
            >
              {label}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
