import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from './Input';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Debounce in ms before onChange fires. */
  debounce?: number;
  className?: string;
  label?: string;
}

/** Debounced search field with a clear button. */
export function SearchInput({ value, onChange, placeholder = 'Search…', debounce = 250, className, label }: SearchInputProps) {
  const [local, setLocal] = useState(value);

  useEffect(() => setLocal(value), [value]);

  useEffect(() => {
    if (local === value) return;
    const t = setTimeout(() => onChange(local), debounce);
    return () => clearTimeout(t);
  }, [local, value, debounce, onChange]);

  return (
    <div className={className}>
      <Input
        type="search"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        leftIcon={<Search className="h-4 w-4" />}
        className="[&::-webkit-search-cancel-button]:hidden"
        rightSlot={
          local ? (
            <button
              type="button"
              onClick={() => {
                setLocal('');
                onChange('');
              }}
              className="rounded p-1 text-fg-muted hover:text-fg"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
