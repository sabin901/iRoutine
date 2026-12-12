import { loadMonthTransactions, monthBounds, summarizeMonth } from '../finance-summary'
import type { Transaction, Budget } from '../types'

const transaction = (date: string, amount: number, type = 'expense') => ({ date, amount, type, category: 'Food' } as Transaction)
it('counts more than 50 transactions but excludes neighboring months', () => {
  const rows = Array.from({ length: 65 }, () => transaction('2026-12-10', 0.10))
  rows.push(transaction('2026-11-30', 999), transaction('2027-01-01', 999))
  const summary = summarizeMonth(rows, [], new Date(2026, 11, 31))
  expect(summary.total_expenses).toBe(6.5)
  expect(summary.transaction_count).toBe(65)
})
it('handles leap months, December rollover and zero budgets', () => {
  expect(monthBounds(new Date(2026, 11, 31))).toEqual({ start: '2026-12-01', end: '2027-01-01' })
  expect(monthBounds(new Date(2028, 1, 29))).toEqual({ start: '2028-02-01', end: '2028-03-01' })
  const summary = summarizeMonth([transaction('2026-12-10', 10)], [
    { month: '2026-12-01', category: 'Food', amount: 0 } as Budget,
    { month: '2026-11-01', category: 'Food', amount: 100 } as Budget,
  ], new Date(2026, 11, 1))
  expect(summary.budget_status).toHaveLength(1)
  expect(summary.budget_status[0].percentage).toBe(0)
})
it('exhausts paginated responses even when the server caps page size', async () => {
  const query: any = {}
  for (const method of ['select', 'eq', 'gte', 'lt', 'order']) query[method] = jest.fn(() => query)
  query.range = jest.fn().mockResolvedValueOnce({ data: [transaction('2026-12-10', 1)] })
    .mockResolvedValueOnce({ data: [transaction('2026-12-11', 2)] }).mockResolvedValueOnce({ data: [] })
  const client: any = { from: () => query }
  expect(await loadMonthTransactions(client, 'owner', '2026-12-01', '2027-01-01')).toHaveLength(2)
  expect(query.eq).toHaveBeenCalledWith('user_id', 'owner')
  expect(query.lt).toHaveBeenCalledWith('date', '2027-01-01')
  expect(query.range.mock.calls.map((call: number[]) => call[0])).toEqual([0, 1, 2])
  query.range.mockResolvedValue({ error: new Error('unavailable') })
  await expect(loadMonthTransactions(client, 'owner', '2026-12-01', '2027-01-01')).rejects.toThrow('unavailable')
})
