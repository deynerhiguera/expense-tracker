import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Plus, X, Check } from 'lucide-react';
import { useCategoriesStore } from '../../stores/categoriesStore';

interface CategorySelectProps {
  value: string;
  onChange: (name: string) => void;
  placeholder?: string;
  className?: string;
}

const COLOR_SWATCHES = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444',
  '#ec4899', '#06b6d4', '#6366f1', '#14b8a6', '#71717a',
];

const ICON_OPTIONS = ['💼', '🌱', '🏠', '🏍️', '💳', '🎬', '🛒', '🍔', '✈️', '📚', '💊', '⚡'];

export const CategorySelect: React.FC<CategorySelectProps> = ({
  value,
  onChange,
  placeholder = 'select a category',
  className = '',
}) => {
  const { categories, fetchCategories, createCategory } = useCategoriesStore();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLOR_SWATCHES[0]);
  const [newIcon, setNewIcon] = useState(ICON_OPTIONS[0]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: 0 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (categories.length === 0) fetchCategories();
  }, [categories.length, fetchCategories]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setCreating(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setCreating(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const update = () => {
      const r = triggerRef.current!.getBoundingClientRect();
      setPanelPos({ top: r.bottom + 4, left: r.left, width: r.width });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, creating]);

  useEffect(() => {
    if (creating) inputRef.current?.focus();
  }, [creating]);

  const selected = categories.find(
    (c) => c.name.toLowerCase() === (value || '').toLowerCase()
  );

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError('name is required');
      return;
    }
    const exists = categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setCreateError('category already exists');
      return;
    }
    setCreatingBusy(true);
    setCreateError(null);
    try {
      const created = await createCategory({
        name: trimmed,
        icon: newIcon,
        color: newColor,
      });
      onChange(created.name);
      setOpen(false);
      setCreating(false);
      setNewName('');
      setNewColor(COLOR_SWATCHES[0]);
      setNewIcon(ICON_OPTIONS[0]);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'failed to create');
    } finally {
      setCreatingBusy(false);
    }
  };

  const panel = (
    <div
      ref={panelRef}
      style={{
        position: 'fixed',
        top: panelPos.top,
        left: panelPos.left,
        width: panelPos.width,
        zIndex: 9999,
      }}
      className="bg-white border border-zinc-200 rounded-md shadow-lg max-h-72 overflow-y-auto"
    >
      {!creating && (
        <>
          <ul className="py-1">
            {categories.length === 0 && (
              <li className="px-3 py-2 mono text-xs text-zinc-400">
                // no categories yet — create one below
              </li>
            )}
            {categories.map((c) => {
              const id = c.id ?? c._id ?? '';
              const active =
                c.name.toLowerCase() === (value || '').toLowerCase();
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(c.name);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-left mono text-xs hover:bg-[color:var(--accent-soft)] ${
                      active ? 'bg-[color:var(--accent-soft)]' : ''
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded inline-flex items-center justify-center text-xs shrink-0"
                      style={{
                        background: c.color + '33',
                        color: c.color,
                      }}
                    >
                      {c.icon}
                    </span>
                    <span
                      className="capitalize"
                      style={
                        active
                          ? { color: 'var(--accent-strong)' }
                          : undefined
                      }
                    >
                      {c.name}
                    </span>
                    {active && (
                      <Check
                        size={12}
                        style={{ color: 'var(--accent)', marginLeft: 'auto' }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="w-full flex items-center gap-2 px-3 py-2 text-left mono text-xs hover:bg-[color:var(--accent-soft)]"
              style={{ color: 'var(--accent-strong)' }}
            >
              <Plus size={13} />
              new category
            </button>
          </div>
        </>
      )}

      {creating && (
        <div className="p-3 space-y-3 mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500 uppercase tracking-wider">
              new category
            </span>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-zinc-400 hover:text-zinc-700"
            >
              <X size={13} />
            </button>
          </div>

          <input
            ref={inputRef}
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setCreateError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
              if (e.key === 'Escape') setCreating(false);
            }}
            placeholder="category name"
            className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent"
          />

          <div>
            <span className="block text-zinc-500 uppercase tracking-wider mb-1">
              icon
            </span>
            <div className="flex flex-wrap gap-1">
              {ICON_OPTIONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setNewIcon(ic)}
                  className={`w-7 h-7 rounded border text-sm flex items-center justify-center transition-colors ${
                    newIcon === ic
                      ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)]'
                      : 'border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-zinc-500 uppercase tracking-wider mb-1">
              color
            </span>
            <div className="flex flex-wrap gap-1">
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    newColor === c
                      ? 'ring-2 ring-offset-1 ring-zinc-900 scale-110'
                      : 'hover:scale-110'
                  }`}
                  style={{ background: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          {createError && (
            <div className="text-rose-600">// {createError}</div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="flex-1 px-2 py-1.5 text-xs border border-zinc-200 rounded hover:bg-zinc-50"
            >
              cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={creatingBusy}
              className="flex-1 px-2 py-1.5 text-xs text-white rounded disabled:opacity-50 flex items-center justify-center gap-1 transition-colors"
              style={{ backgroundColor: 'var(--accent)' }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent)')}
            >
              <Check size={11} />
              {creatingBusy ? 'saving…' : 'create'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`mono w-full flex items-center gap-2 px-3 py-2 text-sm border rounded-md bg-white transition-colors ${
          open
            ? 'border-[color:var(--accent)] ring-2'
            : 'border-zinc-300 hover:border-zinc-400'
        }`}
        style={open ? { boxShadow: '0 0 0 2px var(--accent-glow)' } : undefined}
      >
        {selected ? (
          <>
            <span
              className="w-5 h-5 rounded inline-flex items-center justify-center text-xs shrink-0"
              style={{ background: selected.color + '33', color: selected.color }}
            >
              {selected.icon}
            </span>
            <span className="text-zinc-900">{selected.name}</span>
          </>
        ) : value ? (
          <span className="text-zinc-900">{value}</span>
        ) : (
          <span className="text-zinc-400">{placeholder}</span>
        )}
        <ChevronDown
          size={14}
          className={`ml-auto text-zinc-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && createPortal(panel, document.body)}
    </div>
  );
};