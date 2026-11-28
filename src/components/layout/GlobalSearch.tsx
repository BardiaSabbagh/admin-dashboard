import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Package, Search, ShoppingCart, User as UserIcon } from 'lucide-react';
import { searchService, type SearchResult } from '@/services/searchService';
import { queryKeys } from '@/services/api/queryKeys';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/utils/cn';

const GROUPS = [
  { key: 'users', label: 'Users', icon: UserIcon },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'products', label: 'Products', icon: Package },
] as const;

function isTypingTarget(el: EventTarget | null) {
  const node = el as HTMLElement | null;
  return !!node && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.tagName === 'SELECT' || node.isContentEditable);
}

/** Header search across users, orders and products. Press "/" to focus. */
export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const listId = useId();
  const debounced = useDebouncedValue(query.trim(), 200);

  const { data, isFetching } = useQuery({
    queryKey: queryKeys.search(debounced),
    queryFn: () => searchService.global(debounced),
    enabled: debounced.length >= 2,
    staleTime: 10_000,
  });

  const flat = useMemo<SearchResult[]>(() => (data ? [...data.users, ...data.orders, ...data.products] : []), [data]);

  useEffect(() => setActive(0), [debounced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !isTypingTarget(e.target) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, []);

  const go = (result: SearchResult) => {
    navigate(result.link);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(0, flat.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      const target = flat[active];
      if (target) {
        e.preventDefault();
        go(target);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const showPanel = open && query.trim().length >= 2;
  const activeId = flat[active] ? `${listId}-${flat[active]?.type}-${flat[active]?.id}` : undefined;

  return (
    <div ref={rootRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel ? activeId : undefined}
          aria-label="Search users, orders and products"
          placeholder="Search users, orders, products…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-10 w-full rounded-lg border border-border bg-surface-muted/60 pl-9 pr-10 text-sm text-fg placeholder:text-fg-muted focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-fg-muted sm:block">
          /
        </kbd>
      </div>

      {showPanel && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 z-50 mt-2 max-h-[70vh] animate-scale-in overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-pop"
        >
          {isFetching && !data && (
            <div className="flex items-center gap-2 px-3 py-6 text-sm text-fg-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Searching…
            </div>
          )}
          {data && flat.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-fg-muted">No results for “{debounced}”.</p>
          )}
          {data &&
            GROUPS.map(({ key, label, icon: Icon }) => {
              const items = data[key];
              if (!items.length) return null;
              return (
                <div key={key} role="group" aria-label={label} className="py-1">
                  <p className="px-3 pb-1 pt-1.5 text-label">{label}</p>
                  {items.map((r) => {
                    const index = flat.indexOf(r);
                    return (
                      <div
                        key={r.id}
                        id={`${listId}-${r.type}-${r.id}`}
                        role="option"
                        aria-selected={index === active}
                        onMouseEnter={() => setActive(index)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => go(r)}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2',
                          index === active ? 'bg-surface-muted' : 'hover:bg-surface-muted/60',
                        )}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-fg-muted">
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-fg">{r.title}</span>
                          <span className="block truncate text-xs text-fg-muted">{r.subtitle}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
