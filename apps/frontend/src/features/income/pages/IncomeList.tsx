import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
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
import { AddIncomeModal } from '../../../components/modals/AddIncomeModal';
import { useIncomeStore } from '../../../stores/incomeStore';
import { formatCurrency, formatDate } from '../../../utils/format';
import {
  presetToRange,
  rangeContains,
  type DateRangeValue,
} from '../../../utils/dateRange';

export const IncomeList: React.FC = () => {
  const { incomes, fetchIncomes, deleteIncome } = useIncomeStore();
  const [showModal, setShowModal] = useState(false);
  const [query, setQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>(DEFAULT_DATE_RANGE);

  useEffect(() => {
    fetchIncomes();
  }, [fetchIncomes]);

  const range = useMemo(
    () => presetToRange(dateRange.preset, dateRange.custom),
    [dateRange]
  );

  const filtered = useMemo(() => {
    return incomes
      .filter((i) => rangeContains(range, i.date))
      .filter((i) =>
        query ? i.source.toLowerCase().includes(query.toLowerCase()) : true
      )
      .sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
  }, [incomes, query, range]);

  const total = filtered.reduce((s, i) => s + i.amount, 0);
  const avg = filtered.length > 0 ? total / filtered.length : 0;
  const max = filtered.reduce((m, i) => Math.max(m, i.amount), 0);

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!window.confirm('Delete this income entry?')) return;
    await deleteIncome(id);
  };

  const filtersActive = !!query || dateRange.preset !== 'this-month';
  const resetFilters = () => {
    setQuery('');
    setDateRange(DEFAULT_DATE_RANGE);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <Badge variant="emerald">~/income</Badge>
          <h1 className="mono text-3xl font-bold text-zinc-900 tracking-tight mt-1">
            All income
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {filtered.length} of {incomes.length} entries
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            <Plus size={13} />
            <span>new income</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat
          label="filtered total"
          value={formatCurrency(total)}
          hint={`${filtered.length} rows`}
          accent="emerald"
        />
        <Stat
          label="average"
          value={formatCurrency(avg)}
          hint="per entry"
          accent="sky"
        />
        <Stat
          label="largest"
          value={formatCurrency(max)}
          hint="single entry"
          accent="violet"
        />
      </div>

      <Card
        title="// income.json"
        subtitle="sortable, searchable"
        actions={
          <div className="flex items-center gap-2">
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
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mono text-xs text-zinc-400">
              <span style={{ color: 'var(--accent)' }}>{'/**'}</span> no income yet{' '}
              <span style={{ color: 'var(--accent)' }}>{'**/'}</span>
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
              { width: '110px', align: 'left' },
              { width: 'auto', align: 'left' },
              { width: '170px', align: 'right' },
              { width: '100px', align: 'right' },
            ]}
          >
            <TableHeader>
              <Th>date</Th>
              <Th>source</Th>
              <Th align="right">amount</Th>
              <Th align="right">actions</Th>
            </TableHeader>
            <tbody>
              {filtered.map((i) => {
                const id = i.id ?? i._id ?? '';
                return (
                  <Tr key={id}>
                    <Td>
                      <span className="mono text-xs text-zinc-500 whitespace-nowrap">
                        {formatDate(i.date)}
                      </span>
                    </Td>
                    <Td truncate>
                      <span className="font-medium text-zinc-900">
                        {i.source}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="font-semibold text-emerald-600 tabular-nums whitespace-nowrap">
                        +{formatCurrency(i.amount)}
                      </span>
                    </Td>
                    <Td align="right">
                      <button
                        onClick={() => handleDelete(id)}
                        className="mono text-xs text-zinc-400 hover:text-rose-600 inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 size={11} />
                        delete
                      </button>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <AddIncomeModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </div>
  );
};
