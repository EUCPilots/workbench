import { useState, useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import {
  Button,
  Checkbox,
  Select,
  Input,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
  MenuItemLink,
  MenuItemCheckbox,
  Popover,
  PopoverTrigger,
  PopoverSurface,
} from '@fluentui/react-components';
import {
  ArrowLeftRegular,
  CopyRegular,
  InfoRegular,
  RssRegular,
  BoxRegular,
  CheckmarkRegular,
  ArrowSortUpRegular,
  ArrowSortDownRegular,
  ArrowSortRegular,
  MoreHorizontalRegular,
} from '@fluentui/react-icons';
import type { AppVersion, AppRecord } from '../lib/appData';

interface AppDetailsProps extends Omit<AppRecord, 'name'> {
  appName: string;
  onBack?: () => void;
  base: string;
}

function WinGetPackages({ mapping }: { mapping: NonNullable<AppRecord['winget']> }) {
  const [copyResult, setCopyResult] = useState<{ message: string; fallback?: string }>();

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyResult({ message: `${label} copied.` });
    } catch {
      setCopyResult({ message: `Could not copy ${label.toLowerCase()}. Select and copy the text below.`, fallback: text });
    }
  }

  return (
    <section className="winget-packages" aria-labelledby="winget-packages-title">
      <h2 id="winget-packages-title">WinGet packages</h2>
      {mapping.packages.length === 0 ? (
        <p>{mapping.match === 'override' ? 'No equivalent package recorded.' : 'No package match found.'}</p>
      ) : (
        <>
          {mapping.match === 'medium' && (
            <p>Possible match. Verify the package and edition before using it.</p>
          )}
          <ul className="winget-packages__list">
            {mapping.packages.map(({ id, name, publisher, architectures }) => {
              const inspectCommand = `winget show --id ${id} --exact --source winget`;
              return (
                <li className="winget-packages__item" key={id}>
                  <div className="winget-packages__identity">
                    <strong>{name}</strong>
                    <code>{id}</code>
                    <p>{publisher}{architectures.length > 0 && ` · ${architectures.join(', ')}`}</p>
                  </div>
                  <div className="winget-packages__actions">
                    <Button appearance="subtle" size="small" aria-label={`Copy package ID: ${id}`}
                      onClick={() => void copy(id, 'Package ID')}>Copy package ID</Button>
                    <Button appearance="subtle" size="small" aria-label={`Copy inspect command: ${id}`}
                      onClick={() => void copy(inspectCommand, 'Inspect command')}>Copy inspect command</Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="winget-packages__feedback" role="status">{copyResult?.message}</div>
          {copyResult?.fallback && <code>{copyResult.fallback}</code>}
        </>
      )}
    </section>
  );
}

const DROPDOWN_FILTER_COLS = new Set([
  'Release', 'Channel', 'ImageType', 'InstallerType', 'Stream',
  'Type', 'Architecture', 'Platform', 'BundleType', 'LTS', 'Edition',
  'Ring', 'Language', 'Throttle', 'Track', 'Product'
]);

function exportToCSV(rows: AppVersion[], filename: string) {
  const allKeys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const header = allKeys.join(',');
  const body = rows
    .map((r) =>
      allKeys
        .map((k) => {
          const val = r[k] ?? '';
          const str = String(val);
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        })
        .join(',')
    )
    .join('\n');
  const csv = `${header}\n${body}`;
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  } catch {
    return null;
  }
}

function loadSavedArchitectures(name: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(`columnFilters__${name}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return new Set(parsed.archs);
  } catch {
    return null;
  }
}

function saveArchitectures(name: string, archs: Set<string>) {
  try {
    localStorage.setItem(`columnFilters__${name}`, JSON.stringify({ archs: Array.from(archs) }));
  } catch { /* ignore */ }
}

function loadHiddenColumns(name: string): Set<string> {
  try {
    const raw = localStorage.getItem(`hiddenColumns__${name}`);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveHiddenColumns(name: string, hidden: Set<string>) {
  try {
    localStorage.setItem(`hiddenColumns__${name}`, JSON.stringify(Array.from(hidden)));
  } catch { /* ignore */ }
}

function initArchitectures(name: string, archs: string[]): Set<string> {
  const saved = loadSavedArchitectures(name);
  if (saved) return new Set(archs.filter((a) => saved.has(a)));
  return new Set(archs);
}

export default function AppDetails({ appName, displayName, link, versions, lastUpdated, winget, onBack, base }: AppDetailsProps) {
  const feedUrl = `${base}feeds/${appName}.xml`;
  const formattedUpdated = formatDate(lastUpdated);
  const headerRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const titleMeasureRef = useRef<HTMLSpanElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const overflowButtonRef = useRef<HTMLButtonElement>(null);
  const [headerOverflow, setHeaderOverflow] = useState(false);
  const [titleTruncated, setTitleTruncated] = useState(false);
  const [wingetTarget, setWingetTarget] = useState<HTMLElement | null>(null);
  const [wingetOpen, setWingetOpen] = useState(false);
  const [commandCopyError, setCommandCopyError] = useState(false);

  useLayoutEffect(() => {
    const header = headerRef.current;
    const title = titleRef.current;
    const titleMeasure = titleMeasureRef.current;
    const actions = actionsRef.current;
    if (!header || !title || !titleMeasure || !actions) return;

    const measure = () => {
      const style = getComputedStyle(header);
      const gap = parseFloat(style.columnGap) || 0;
      const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const backWidth = backRef.current?.getBoundingClientRect().width ?? 0;
      const titleWidth = titleMeasure.getBoundingClientRect().width;
      const requiredWidth = padding + backWidth + titleWidth + actions.getBoundingClientRect().width
        + gap * (backRef.current ? 2 : 1);
      setHeaderOverflow(requiredWidth > header.clientWidth);
      setTitleTruncated(titleWidth > title.clientWidth + 0.5);
    };

    const observer = new ResizeObserver(measure);
    [header, title, titleMeasure, actions, backRef.current].forEach((element) => {
      if (element) observer.observe(element);
    });
    measure();
    return () => observer.disconnect();
  }, [displayName, appName, link, formattedUpdated, winget, Boolean(onBack)]);

  useEffect(() => {
    setWingetOpen(false);
  }, [headerOverflow, appName]);

  const architectures = useMemo(() => {
    const set = new Set<string>();
    versions.forEach((v) => {
      if (v.Architecture) set.add(v.Architecture);
    });
    return Array.from(set).sort();
  }, [versions]);

  const [selectedArchitectures, setSelectedArchitectures] = useState<Set<string>>(
    () => initArchitectures(appName, architectures)
  );

  useEffect(() => {
    setSelectedArchitectures(initArchitectures(appName, architectures));
    setHiddenColumns(loadHiddenColumns(appName));
    setColumnSearch({});
    setCopiedCmd(false);
    setCommandCopyError(false);
  }, [appName, architectures]);

  const filteredVersions = useMemo(() => {
    return versions.filter((v) => {
      const arch = v.Architecture ?? '';
      const archMatch = architectures.length === 0 || selectedArchitectures.has(arch) || (!arch && selectedArchitectures.size === 0);
      return archMatch;
    });
  }, [versions, selectedArchitectures, architectures]);

  function toggleArch(arch: string) {
    setSelectedArchitectures((prev) => {
      const next = new Set(prev);
      if (next.has(arch)) next.delete(arch);
      else next.add(arch);
      saveArchitectures(appName, next);
      return next;
    });
  }

  function clearFilters() {
    const archs = new Set(architectures);
    setSelectedArchitectures(archs);
    saveArchitectures(appName, archs);
  }

  const columns = useMemo(() => {
    const ordered: string[] = [];
    const seen = new Set<string>();
    versions.forEach((v) =>
      Object.keys(v).forEach((k) => {
        if (!seen.has(k)) { seen.add(k); ordered.push(k); }
      })
    );
    return ordered;
  }, [versions]);

  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(() => loadHiddenColumns(appName));

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns.has(c)),
    [columns, hiddenColumns]
  );

  const dropdownOptions = useMemo(() => {
    const opts: Record<string, string[]> = {};
    for (const col of columns) {
      if (!DROPDOWN_FILTER_COLS.has(col)) continue;
      const values = new Set<string>();
      filteredVersions.forEach((v) => {
        const val = v[col] != null ? String(v[col]) : '';
        if (val) values.add(val);
      });
      opts[col] = Array.from(values).sort();
    }
    return opts;
  }, [columns, filteredVersions]);

  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [columnSearch, setColumnSearch] = useState<Record<string, string>>({});
  const [copiedRow, setCopiedRow] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const copyErrorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedCmdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedRowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyErrorTimer.current) clearTimeout(copyErrorTimer.current);
      if (copiedCmdTimer.current) clearTimeout(copiedCmdTimer.current);
      if (copiedRowTimer.current) clearTimeout(copiedRowTimer.current);
    };
  }, []);

  function handleSort(col: string) {
    if (sortCol === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  }

  function handleColumnSearch(col: string, value: string) {
    setColumnSearch((prev) => ({ ...prev, [col]: value }));
  }

  function clearAllSearch() {
    setColumnSearch({});
  }

  const columnFilteredVersions = useMemo(() => {
    return filteredVersions.filter((v) =>
      columns.every((col) => {
        const term = (columnSearch[col] ?? '').trim();
        if (!term) return true;
        const cellVal = v[col] != null ? String(v[col]) : '';
        if (DROPDOWN_FILTER_COLS.has(col)) {
          return cellVal === term;
        }
        return cellVal.toLowerCase().includes(term.toLowerCase());
      })
    );
  }, [filteredVersions, columnSearch, columns]);

  const hasColumnSearch = useMemo(
    () => Object.values(columnSearch).some((v) => v.trim() !== ''),
    [columnSearch]
  );

  const sortedVersions = useMemo(() => {
    if (!sortCol) return columnFilteredVersions;
    return [...columnFilteredVersions].sort((a, b) => {
      const av = String(a[sortCol] ?? '');
      const bv = String(b[sortCol] ?? '');
      const an = parseFloat(av);
      const bn = parseFloat(bv);
      let cmp = !isNaN(an) && !isNaN(bn) ? an - bn : av.localeCompare(bv);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [columnFilteredVersions, sortCol, sortDir]);

  function showCopyError() {
    setCopyError(true);
    if (copyErrorTimer.current) clearTimeout(copyErrorTimer.current);
    copyErrorTimer.current = setTimeout(() => setCopyError(false), 2500);
  }

  async function copyEvergreenCommand() {
    const cmd = `Get-EvergreenApp -Name ${appName}`;
    try {
      await navigator.clipboard.writeText(cmd);
      setCommandCopyError(false);
      setCopiedCmd(true);
      if (copiedCmdTimer.current) clearTimeout(copiedCmdTimer.current);
      copiedCmdTimer.current = setTimeout(() => setCopiedCmd(false), 1500);
    } catch {
      setCopiedCmd(false);
      setCommandCopyError(true);
    }
  }

  function copyRowUri(uri: string, rowKey: string) {
    navigator.clipboard.writeText(uri).then(() => {
      setCopiedRow(rowKey);
      if (copiedRowTimer.current) clearTimeout(copiedRowTimer.current);
      copiedRowTimer.current = setTimeout(() => setCopiedRow(null), 1500);
    }).catch(showCopyError);
  }

  return (
    <div className="details-panel">
      <div className="details-panel__header" ref={headerRef}>
        {onBack && (
          <div ref={backRef}>
            <Button
              appearance="subtle"
              icon={<ArrowLeftRegular />}
              onClick={onBack}
              aria-label="Back to app list"
            />
          </div>
        )}
        <div className="details-panel__title" ref={titleRef}>
          <span className="details-panel__title-measure" ref={titleMeasureRef} aria-hidden="true">{displayName}</span>
          {titleTruncated ? (
            <Popover withArrow openOnHover positioning="below-start">
              <PopoverTrigger disableButtonEnhancement>
                <button className="details-panel__title-text details-panel__title-button" aria-label={`${displayName} (show full name)`}>
                  {displayName}
                </button>
              </PopoverTrigger>
              <PopoverSurface className="details-panel__title-popover">{displayName}</PopoverSurface>
            </Popover>
          ) : (
            <span className="details-panel__title-text">{displayName}</span>
          )}
        </div>
        <div
          ref={actionsRef}
          className={`details-panel__actions${headerOverflow ? ' details-panel__actions--measuring' : ''}`}
          inert={headerOverflow}
          aria-hidden={headerOverflow || undefined}
        >
          <button
            className={`ps-copy-btn${copiedCmd ? ' ps-copy-btn--copied' : ''}`}
            onClick={copyEvergreenCommand}
            title={`Copy: Get-EvergreenApp -Name ${appName}`}
            aria-label="Copy Evergreen PowerShell command"
          >
            <CopyRegular aria-hidden="true" className="ps-copy-btn__icon" style={{ width: 13, height: 13 }} />
            <code className="ps-copy-btn__label">
              <span className={copiedCmd ? 'ps-copy-btn__original--hidden' : undefined}>{`Get-EvergreenApp -Name ${appName}`}</span>
              {copiedCmd && <span className="ps-copy-btn__feedback">Copied!</span>}
            </code>
          </button>
          {formattedUpdated && (
            <span className="details-panel__updated">Updated {formattedUpdated}</span>
          )}
          <a
            className="feed-subscribe-btn"
            href={feedUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`RSS feed for ${displayName}`}
            aria-label={`RSS feed for ${displayName}`}
          >
            <RssRegular aria-hidden="true" style={{ width: 13, height: 13 }} />
            <span className="feed-subscribe-btn__label">RSS</span>
          </a>
          {link && (
            <a
              className="details-panel__about-btn"
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              title={`About ${displayName}`}
              aria-label={`About ${displayName}`}
            >
              <InfoRegular aria-hidden="true" style={{ width: 13, height: 13 }} />
              About App
            </a>
          )}
          {winget && (
            <button
              className="winget-trigger-btn"
              title={`WinGet packages for ${displayName}`}
              aria-label={`WinGet packages for ${displayName}${winget.packages.length > 0 ? ` (${winget.packages.length})` : ''}`}
              aria-haspopup="dialog"
              aria-expanded={wingetOpen && !headerOverflow}
              onClick={(event) => {
                setWingetTarget(event.currentTarget);
                setWingetOpen((open) => !open);
              }}
            >
              <BoxRegular aria-hidden="true" style={{ width: 13, height: 13 }} />
              <span className="winget-trigger-btn__label">
                WinGet{winget.packages.length > 0 ? ` (${winget.packages.length})` : ''}
              </span>
            </button>
          )}
        </div>
        {headerOverflow && (
          <Menu positioning="below-end">
            <MenuTrigger disableButtonEnhancement>
              <Button ref={overflowButtonRef} appearance="subtle" icon={<MoreHorizontalRegular />} aria-label="More app options" />
            </MenuTrigger>
            <MenuPopover>
              {formattedUpdated && <div className="details-panel__menu-metadata">Updated {formattedUpdated}</div>}
              <MenuList>
                <MenuItem icon={<CopyRegular />} onClick={copyEvergreenCommand}>Copy Get-EvergreenApp</MenuItem>
                <MenuItemLink icon={<RssRegular />} href={feedUrl} target="_blank" rel="noopener noreferrer">RSS feed</MenuItemLink>
                {link && <MenuItemLink icon={<InfoRegular />} href={link} target="_blank" rel="noopener noreferrer">About app</MenuItemLink>}
                {winget && (
                  <MenuItem icon={<BoxRegular />} onClick={() => {
                    setWingetTarget(overflowButtonRef.current);
                    setWingetOpen(true);
                  }}>
                    WinGet packages{winget.packages.length > 0 ? ` (${winget.packages.length})` : ''}
                  </MenuItem>
                )}
              </MenuList>
            </MenuPopover>
          </Menu>
        )}
        {winget && (
          <Popover withArrow trapFocus open={wingetOpen} onOpenChange={(event, data) => {
            setWingetOpen(data.open);
            if (!data.open && 'key' in event && event.key === 'Escape') {
              requestAnimationFrame(() => wingetTarget?.focus());
            }
          }}
            positioning={{ target: wingetTarget, position: 'below', align: 'end' }}>
            <PopoverSurface className="winget-flyout" aria-labelledby="winget-packages-title">
              <WinGetPackages mapping={winget} />
            </PopoverSurface>
          </Popover>
        )}
      </div>

      <div className="details-panel__body">
        {headerOverflow && copiedCmd && (
          <div className="copy-success-notice" role="status">Get-EvergreenApp command copied.</div>
        )}
        {commandCopyError && (
          <div className="copy-error-notice" role="alert">
            Could not copy the command. Select and copy: <code>{`Get-EvergreenApp -Name ${appName}`}</code>
          </div>
        )}
        {/* Filters */}
        {architectures.length > 0 && (
          <div className="filter-section">
            <div className="filter-group">
              <span className="filter-group__label">Architecture</span>
              <div className="filter-group__options">
                {architectures.map((arch) => (
                  <Checkbox
                    key={arch}
                    label={arch}
                    checked={selectedArchitectures.has(arch)}
                    onChange={() => toggleArch(arch)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {copyError && (
          <div className="copy-error-notice" role="alert">
            Copy failed — select the text manually to copy.
          </div>
        )}

        {/* Results bar */}
        <div className="results-bar">
          <span className="results-bar__count">
            Showing {sortedVersions.length} of {versions.length}
          </span>
          <div className="results-bar__actions">
            {hasColumnSearch && (
              <Button appearance="outline" size="small" onClick={clearAllSearch}>
                Clear search
              </Button>
            )}
            {architectures.length > 0 && (
              <Button appearance="outline" size="small" onClick={clearFilters}>
                Clear filters
              </Button>
            )}

            {/* Column visibility picker */}
            <Menu>
              <MenuTrigger disableButtonEnhancement>
                <Button appearance="outline" size="small" aria-haspopup="listbox">
                  Columns{hiddenColumns.size > 0 ? ` (${hiddenColumns.size} hidden)` : ''}
                </Button>
              </MenuTrigger>
              <MenuPopover>
                <MenuList
                  checkedValues={{ columns: columns.filter((c) => !hiddenColumns.has(c)) }}
                  onCheckedValueChange={(_e, { checkedItems }) => {
                    const next = new Set(columns.filter((c) => !checkedItems.includes(c)));
                    setHiddenColumns(next);
                    saveHiddenColumns(appName, next);
                  }}
                >
                  {columns.map((col) => (
                    <MenuItemCheckbox key={col} name="columns" value={col}>
                      {col}
                    </MenuItemCheckbox>
                  ))}
                </MenuList>
              </MenuPopover>
            </Menu>

            <Button
              appearance="primary"
              className="brand-action"
              size="small"
              onClick={() => exportToCSV(sortedVersions, appName)}
            >
              Export to CSV
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="table-wrapper">
          <table className="version-table">
            <thead>
              <tr>
                {visibleColumns.map((col) => (
                  <th
                    key={col}
                    aria-sort={sortCol === col ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      className="th-sort-btn"
                      onClick={() => handleSort(col)}
                      title={`Sort by ${col}`}
                    >
                      <span>{col}</span>
                      <span className="sort-icon">
                        {sortCol === col
                          ? (sortDir === 'asc'
                              ? <ArrowSortUpRegular aria-hidden="true" style={{ width: 12, height: 12 }} />
                              : <ArrowSortDownRegular aria-hidden="true" style={{ width: 12, height: 12 }} />)
                          : <ArrowSortRegular aria-hidden="true" style={{ width: 12, height: 12 }} />}
                      </span>
                    </button>
                    {DROPDOWN_FILTER_COLS.has(col) && dropdownOptions[col]?.length ? (
                      <Select
                        size="small"
                        value={columnSearch[col] ?? ''}
                        onChange={(_e, data) => handleColumnSearch(col, data.value)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Filter ${col}`}
                        style={{ width: '100%' }}
                      >
                        <option value="">All</option>
                        {dropdownOptions[col].map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        size="small"
                        placeholder="Filter…"
                        value={columnSearch[col] ?? ''}
                        onChange={(_e, data) => handleColumnSearch(col, data.value)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Search ${col}`}
                        style={{ width: '100%' }}
                      />
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedVersions.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length} style={{ textAlign: 'center', padding: '24px', color: 'var(--colorNeutralForeground3)' }}>
                    No results match the current filters.
                  </td>
                </tr>
              ) : (
                sortedVersions.map((v, i) => {
                  const rowUri = columns
                    .map((col) => v[col])
                    .find((val): val is string => typeof val === 'string' && /^https?:\/\//i.test(val));
                  const trKey = [
                    v.Version,
                    v.Architecture,
                    v.URI ?? '',
                    v.Type ?? '',
                    v.Language ?? '',
                    String(v.Release ?? ''),
                    String(v.Date ?? ''),
                    String(v.Size ?? ''),
                  ].join('|') || String(i);
                  const isCopied = copiedRow === rowUri;
                  return (
                    <tr
                      key={trKey}
                      className={[
                        rowUri ? 'version-table__row--has-uri' : '',
                        isCopied ? 'version-table__row--copied' : '',
                      ].filter(Boolean).join(' ')}
                      onClick={rowUri ? () => copyRowUri(rowUri, rowUri) : undefined}
                      title={rowUri ? (isCopied ? 'Copied!' : 'Click to copy URI') : undefined}
                    >
                      {visibleColumns.map((col) => {
                        const raw = v[col];
                        const strVal = raw != null ? String(raw) : '';
                        const isUrl = typeof raw === 'string' && /^https?:\/\//i.test(raw);
                        return (
                          <td key={col} className={isUrl ? 'uri-cell' : ''} title={isUrl && !isCopied ? strVal : undefined}>
                            {isUrl && isCopied ? (
                              <span className="uri-copy-badge">
                                <CheckmarkRegular aria-hidden="true" style={{ width: 12, height: 12 }} />
                                Copied
                              </span>
                            ) : isUrl ? (
                              <a
                                href={strVal}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {strVal}
                              </a>
                            ) : (
                              strVal
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
