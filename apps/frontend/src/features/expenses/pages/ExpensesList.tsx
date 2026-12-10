import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Filter,
  Trash2,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';
import {
  Card,
  Button,
  Table,
  TableHeader,
  Th,
  Td,
  Tr,
  Badge,
  Stat,
  DateRangeFilter,
  DEFAULT_DATE_RANGE,
} from '../../../components/ui';
import { AddExpenseModal } from '../../../components/modals/AddExpenseModal';
import { useExpenseStore } from '../../../stores/expenseStore';
import { useCategoriesStore } from '../../../stores/categoriesStore';
import { useDebtsStore } from '../../../stores/debtsStore';
import { openInstallments } from '../../../utils/installments';
import { InstallmentsToPay } from '../components/InstallmentsToPay';
import { formatCurrency, formatDate } from '../../../utils/format';
import { localDateKey, todayKey } from '../../../utils/dates';
import {
  presetToRange,
  rangeContains,
  type DateRangeValue,
} from '../../../utils/dateRange';

type SortKey = 'date' | 'description' | 'category' | 'amount' | 'paid';
type SortDir = 'asc' | 'desc';

const accentColor = (name: string) => {
  const palette = [
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
    'bg-pink-100 text-pink-700',
    'bg-indigo-100 text-indigo-700',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i)) % palette.length;
  return palette[hash];
};

export const ExpensesList: React.FC = () => {
  const { expenses, fetchExpenses, deleteExpense, updateExpense } = useExpenseStore();
  const { categories, fetchCategories } = useCategoriesStore();
  const { debts, fetchDebts } = useDebtsStore();
  const [showModal, setShowModal] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [paidFilter, setPaidFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>(DEFAULT_DATE_RANGE);
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    fetchExpenses();
    fetchCategories();
    fetchDebts().catch(() => undefined);
  }, [fetchExpenses, fetchCategories, fetchDebts]);

  const range = useMemo(
    () => presetToRange(dateRange.preset, dateRange.custom),
    [dateRange]
  );

  const installments = useMemo(() => openInstallments(debts, range), [debts, range]);

  // Prefer the categories from the store; fall back to whatever's in expenses
  // (covers legacy data where the category isn't in the categories collection).
  const categoryOptions = useMemo(() => {
    const fromStore = categories.map((c) => c.name);
    const fromExpenses = Array.from(new Set(expenses.map((e) => e.category)));
    const all = Array.from(new Set([...fromStore, ...fromExpenses]));
    return all.sort((a, b) => a.localeCompare(b));
  }, [categories, expenses]);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (!rangeContains(range, e.date)) return false;
      if (categoryFilter && e.category !== categoryFilter) return false;
      if (paidFilter !== 'all' && Boolean(e.paid) !== (paidFilter === 'paid'))
        return false;
      if (query) {
        const q = query.toLowerCase();
        if (
          !e.description.toLowerCase().includes(q) &&
          !e.category.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [expenses, query, categoryFilter, paidFilter, range]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let av: any = (a as any)[sortKey];
      let bv: any = (b as any)[sortKey];
      if (sortKey === 'date') {
        av = new Date(av).getTime();
        bv = new Date(bv).getTime();
      }
      if (typeof av === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? av - bv : bv - av;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setSortDir(key === 'paid' ? 'desc' : 'desc');
    }
  };

  const handleTogglePaid = async (e: {
    id?: string;
    _id?: string;
    paid?: boolean;
    debtId?: string;
  }) => {
    const id = e.id ?? e._id;
    if (!id) return;
    // For a debt installment the backend pays (or un-pays) the installment
    // too; the store then refreshes the debts.
    await updateExpense(id, { paid: !e.paid });
  };

  const today = todayKey();
  // An installment still unpaid after its due day.
  const isOverdue = (e: { paid?: boolean; debtId?: string; date: string }) =>
    Boolean(e.debtId) && !e.paid && localDateKey(e.date) < today;

  const total = sorted.reduce((s, e) => s + e.amount, 0);
  const avg = sorted.length > 0 ? total / sorted.length : 0;
  const max = sorted.reduce((m, e) => Math.max(m, e.amount), 0);

  const SortIndicator = ({ k }: { k: SortKey }) =>
    sortKey === k ? (
      sortDir === 'asc' ? (
        <ChevronUp size={11} className="inline ml-1" />
      ) : (
        <ChevronDown size={11} className="inline ml-1" />
      )
    ) : null;

  const handleDelete = async (id?: string) => {
    const realId = id;
    if (!realId) return;
    if (!window.confirm('Delete this expense? This cannot be undone.')) return;
    await deleteExpense(realId);
  };

  const filtersActive =
    !!query ||
    !!categoryFilter ||
    paidFilter !== 'all' ||
    dateRange.preset !== 'this-month';

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('');
    setPaidFilter('all');
    setDateRange(DEFAULT_DATE_RANGE);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <Badge variant="violet">~/expenses</Badge>
          <h1 className="mono text-3xl font-bold text-zinc-900 tracking-tight mt-1">
            All expenses
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {filtered.length} of {expenses.length} transactions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={13} />
            <span>new expense</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat
          label="filtered total"
          value={formatCurrency(total)}
          hint={`${sorted.length} rows`}
          accent="rose"
        />
        <Stat
          label="average"
          value={formatCurrency(avg)}
          hint="per expense"
          accent="sky"
        />
        <Stat
          label="largest"
          value={formatCurrency(max)}
          hint="single transaction"
          accent="violet"
        />
      </div>

      <InstallmentsToPay open={installments} />

      <Card
        title="// expenses.json"
        subtitle="sortable, searchable, filterable"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-white border border-zinc-200 rounded-md p-0.5">
              {(['all', 'paid', 'unpaid'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPaidFilter(p)}
                  className={`mono text-[11px] px-2.5 py-1 rounded transition-colors ${
                    paidFilter === p
                      ? p === 'paid'
                        ? 'bg-emerald-600 text-white'
                        : p === 'unpaid'
                        ? 'bg-rose-600 text-white'
                        : 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                type="text"
                placeholder="search…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="mono text-xs pl-7 pr-2 py-1.5 border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent w-40"
              />
            </div>
            <div className="relative">
              <Filter
                size={13}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
              />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mono text-xs pl-7 pr-2 py-1.5 border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] appearance-none bg-white cursor-pointer"
              >
                <option value="">all categories</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {filtersActive && (
              <button
                onClick={resetFilters}
                className="mono text-[11px] text-zinc-500 hover:text-rose-600 underline underline-offset-2"
              >
                reset
              </button>
            )}
          </div>
        }
        noPadding
      >
        {sorted.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mono text-xs text-zinc-400">
              <span style={{ color: 'var(--accent)' }}>{'/**'}</span> no matching
              expenses <span style={{ color: 'var(--accent)' }}>{'**/'}</span>
            </div>
            {filtersActive && (
              <button
                onClick={resetFilters}
                className="mono text-xs mt-3 underline underline-offset-2 hover:opacity-80"
                style={{ color: 'var(--accent-strong)' }}
              >
                clear filters
              </button>
            )}
          </div>
        ) : (
          <Table
            columns={[
              { width: '12%', align: 'left' },
              { width: '25%', align: 'left' },
              { width: '15%', align: 'left' },
              { width: '24%', align: 'right' },
              { width: '13%', align: 'center' },
              { width: '11%', align: 'right' },
            ]}
          >
            <TableHeader>
                <Th>
                  <button
                    onClick={() => toggleSort('date')}
                    className="flex items-center hover:text-zinc-900"
                  >
                    date
                    <SortIndicator k="date" />
                  </button>
                </Th>
                <Th>
                  <button
                    onClick={() => toggleSort('description')}
                    className="flex items-center hover:text-zinc-900"
                  >
                    description
                    <SortIndicator k="description" />
                  </button>
                </Th>
                <Th>
                  <button
                    onClick={() => toggleSort('category')}
                    className="flex items-center hover:text-zinc-900"
                  >
                    category
                    <SortIndicator k="category" />
                  </button>
                </Th>
                <Th align="right">
                  <button
                    onClick={() => toggleSort('amount')}
                    className="flex items-center hover:text-zinc-900 ml-auto"
                  >
                    amount
                    <SortIndicator k="amount" />
                  </button>
                </Th>
                <Th align="center">
                  <button
                    onClick={() => toggleSort('paid')}
                    className="flex items-center justify-center mx-auto hover:text-zinc-900"
                  >
                    status
                    <SortIndicator k="paid" />
                  </button>
                </Th>
                <Th align="right" className="pr-4">actions</Th>
            </TableHeader>
            <tbody>
              {sorted.map((e) => {
                const id = e.id ?? e._id ?? '';
                const isPaid = Boolean(e.paid);
                const overdue = isOverdue(e);
                return (
                  <Tr key={id}>
                    <Td>
                      <span
                        className={`mono text-xs whitespace-nowrap inline-flex items-center gap-1 ${
                          overdue ? 'text-rose-600 font-semibold' : 'text-zinc-500'
                        }`}
                      >
                        {overdue && <AlertTriangle size={11} />}
                        {formatDate(e.date)}
                      </span>
                    </Td>
                    <Td truncate>
                      <span
                        className={`font-medium ${isPaid ? 'text-zinc-500' : 'text-zinc-900'}`}
                      >
                        {e.description}
                      </span>
                    </Td>
                    <Td>
                      <span className={`pill whitespace-nowrap ${accentColor(e.category)}`}>
                        {e.category}
                      </span>
                      {e.debtId && (
                        <span className="pill whitespace-nowrap bg-zinc-100 text-zinc-600 ml-1">
                          debt
                        </span>
                      )}
                    </Td>
                    <Td align="right">
                      <span
                        className={`font-semibold tabular-nums whitespace-nowrap ${
                          isPaid ? 'text-zinc-400 line-through' : 'text-rose-600'
                        }`}
                      >
                        -{formatCurrency(e.amount)}
                      </span>
                    </Td>
                    <Td align="center">
                      <button
                        onClick={() => handleTogglePaid(e)}
                        className="inline-flex items-center gap-1"
                        title={
                          e.debtId
                            ? `Debt installment — also marks it ${isPaid ? 'unpaid' : 'paid'} on the debts page`
                            : undefined
                        }
                      >
                        <span
                          className={`pill ${
                            isPaid ? 'pill-positive' : 'pill-negative'
                          } capitalize`}
                        >
                          {isPaid ? 'paid' : 'unpaid'}
                        </span>
                        {overdue && (
                          <span className="pill bg-rose-600 text-white">overdue</span>
                        )}
                      </button>
                    </Td>
                    <Td align="right" className="pr-4">
                      {e.debtId ? (
                        // Lives as long as the installment: edit the debt instead.
                        <span
                          className="mono text-[11px] text-zinc-300"
                          title="Debt installment — edit or delete the debt on the debts page"
                        >
                          —
                        </span>
                      ) : (
                        <button
                          onClick={() => handleDelete(id)}
                          className="mono text-xs text-zinc-400 hover:text-rose-600 inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 size={11} />
                          delete
                        </button>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <AddExpenseModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </div>
  );
};
