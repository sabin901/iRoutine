import { format } from 'date-fns'
import type { Budget, FinancialSummary, Transaction } from './types'
import type { createClient } from './supabase/client'

export function monthBounds(today = new Date()) {
  return {
    start: format(new Date(today.getFullYear(), today.getMonth(), 1), 'yyyy-MM-dd'),
    end: format(new Date(today.getFullYear(), today.getMonth() + 1, 1), 'yyyy-MM-dd'),
  }
}

// Fetch independently of the recent-transaction list and exhaust server pages.
export async function loadMonthTransactions(client: ReturnType<typeof createClient>, userId: string, start: string, end: string) {
  const rows: Transaction[] = []
  let offset = 0
  while (true) {
    const { data, error } = await client.from('transactions').select('*')
      .eq('user_id', userId).gte('date', start).lt('date', end)
      .order('id', { ascending: true }).range(offset, offset + 499)
    if (error) throw error
    if (!data?.length) return rows
    rows.push(...data)
    offset += data.length
  }
}

export function summarizeMonth(transactions: Transaction[], budgets: Budget[], today = new Date()): FinancialSummary {
  const { start, end } = monthBounds(today)
  const rows = transactions.filter(t => t.date >= start && t.date < end)
  const expense: Record<string, number> = {}
  const income: Record<string, number> = {}
  for (const row of rows) {
    const bucket = row.type === 'expense' ? expense : income
    bucket[row.category] = (bucket[row.category] || 0) + Math.round(Number(row.amount) * 100)
  }
  const total = (bucket: Record<string, number>) => Object.values(bucket).reduce((a, b) => a + b, 0)
  const totalIncome = total(income)
  const totalExpenses = total(expense)
  const dollars = (bucket: Record<string, number>) => Object.fromEntries(Object.entries(bucket).map(([key, cents]) => [key, cents / 100]))
  return {
    month: start, total_income: totalIncome / 100, total_expenses: totalExpenses / 100,
    net_savings: (totalIncome - totalExpenses) / 100,
    expense_by_category: dollars(expense), income_by_category: dollars(income),
    transaction_count: rows.length,
    budget_status: budgets.filter(b => b.month === start).map(b => {
      const budget = Math.round(Number(b.amount) * 100)
      const spent = expense[b.category] || 0
      return { category: b.category, budget: budget / 100, spent: spent / 100,
        remaining: (budget - spent) / 100, percentage: budget > 0 ? Math.round(spent / budget * 100) : 0 }
    }),
  }
}
