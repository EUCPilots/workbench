import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import AppsSidebar from './AppsSidebar';

describe('application list accessibility', () => {
  it('exposes the selected app and its pin action as keyboard-accessible controls', () => {
    const html = renderToStaticMarkup(
      <AppsSidebar
        apps={[
          { name: 'first', displayName: 'First app', lastUpdated: null },
          { name: 'second', displayName: 'Second app', lastUpdated: null },
        ]}
        selectedApp="first"
        searchQuery=""
        onSearchChange={vi.fn()}
        onSelectApp={vi.fn()}
        totalCount={2}
        favourites={new Set()}
        onToggleFavourite={vi.fn()}
        lastUpdatedFilterHours={null}
        onLastUpdatedFilterChange={vi.fn()}
      />
    );

    expect(html).toMatch(/<button[^>]*tabindex="0"[^>]*aria-current="true"[^>]*>First app<\/button>/);
    expect(html).toMatch(/<button[^>]*tabindex="-1"[^>]*>Second app<\/button>/);
    expect(html).toMatch(/<button[^>]*tabindex="0"[^>]*aria-label="Pin First app"/);
    expect(html).not.toContain('role="listbox"');
  });
});
