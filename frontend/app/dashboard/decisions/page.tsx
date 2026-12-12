'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { apiRequest } from '@/lib/api'
import { isDemoMode } from '@/lib/env'

type Row = { id: string; name: string; [key: string]: string | number | boolean | null }
type Group = 'accounts' | 'events' | 'commitments' | 'opportunities'
type Workspace = Record<Group, Row[]> & { timezone: string; minimum_buffer_cents: number; minimum_rest_hours: number; maximum_weekly_work_hours: number }
type Saved = { revision: number; state: Workspace }
type Forecast = { final_cents: number; minimum_cents: number; feasible: boolean; first_shortfall: string | null; warnings: string[]; days: { date: string; balance_cents: number; minimum_cents: number; shortfall_cents: number; account_shortfall: boolean }[] }
type Receipt = { id: string; revision: number; created_at: string; inputs: { evaluation: { start: string; deadline: string } }; stale: boolean; result: { status: string; baseline: Forecast; alternatives: { names: string[]; additional_minutes: number; forecast: Forecast }[]; evaluated_combinations: number; rejected_schedule_combinations: number; baseline_conflicts: string[]; assumptions: string[]; excluded: { id: string; reason: string }[] } }
const dollars = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
const cents = (text: string) => {
  if (!/^-?\d+(\.\d{1,2})?$/.test(text)) throw new Error('Enter money with at most two decimal places.')
  const [whole, fraction = ''] = text.replace('-', '').split('.')
  return (Number(whole) * 100 + Number(fraction.padEnd(2, '0'))) * (text.startsWith('-') ? -1 : 1)
}
const labels: Record<Group, string> = { accounts: 'Cash accounts', events: 'Payments & obligations', commitments: 'Fixed commitments', opportunities: 'Available actions' }
const empty: Workspace = { accounts: [], events: [], commitments: [], opportunities: [], timezone: 'America/Chicago', minimum_buffer_cents: 0, minimum_rest_hours: 8, maximum_weekly_work_hours: 48 }

export default function DecisionsPage() {
  const [saved, setSaved] = useState<Saved>({ revision: 0, state: empty })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [editor, setEditor] = useState<{ group: Group; row?: Row } | null>(null)
  const [preview, setPreview] = useState<(Saved & { added: number; skipped: number }) | null>(null)
  const [start, setStart] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [deadline, setDeadline] = useState(format(new Date(Date.now() + 30 * 86400000), 'yyyy-MM-dd'))
  const demo = isDemoMode()

  async function save(state: Workspace, revision = saved.revision) {
    const result = await apiRequest<Saved>('/api/decisions/workspace', { method: 'PUT', body: JSON.stringify({ revision, state }) })
    setSaved(result)
    setPreview(null)
    return result
  }
  async function action(work: () => Promise<void>) {
    setBusy(true); setError('')
    try { await work() } catch (e) { setError(e instanceof Error ? e.message : 'Request failed') }
    finally { setBusy(false) }
  }
  async function submitRecord(form: FormData) {
    if (!editor) return
    const get = (key: string) => String(form.get(key) || '')
    const group = editor.group
    const row: Row = { id: editor.row?.id || crypto.randomUUID(), name: get('name') }
    if (group === 'accounts') Object.assign(row, { currency: 'USD', opening_date: get('opening_date'), opening_cents: cents(get('opening_cents')) })
    if (group === 'events') Object.assign(row, { account_id: get('account_id'), kind: get('kind'), amount_cents: cents(get('amount_cents')), on: get('on'), state: get('state'), evidence: get('evidence'), to_account_id: get('kind') === 'transfer' ? get('to_account_id') : null, import_key: editor.row?.import_key || null })
    if (group === 'commitments' || group === 'opportunities') Object.assign(row, { start: new Date(get('start')).toISOString(), end: new Date(get('end')).toISOString(), work: group === 'opportunities' || get('work') === 'true' })
    if (group === 'opportunities') Object.assign(row, { account_id: get('account_id'), available: get('available') === 'true', net_cents: cents(get('net_cents')), cost_cents: cents(get('cost_cents')), cost_on: get('cost_on'), paid_on: get('paid_on'), travel_minutes: Number(get('travel_minutes')), evidence: get('evidence') })
    const rows = editor.row ? saved.state[group].map(r => r.id === row.id ? row : r) : [...saved.state[group], row]
    await save({ ...saved.state, [group]: rows }); setEditor(null)
  }
  const input = (key: string, label: string, type = 'text', fallback = '') => {
    const value = editor?.row?.[key] ?? fallback
    const rendered = key.endsWith('_cents') && typeof value === 'number' ? (value / 100).toFixed(2) : type === 'datetime-local' && value ? format(new Date(String(value)), "yyyy-MM-dd'T'HH:mm") : String(value)
    return <label className="block text-sm font-medium text-slate-700" key={key}>{label}<input autoFocus={key === 'name'} required name={key} type={type} defaultValue={rendered} maxLength={160} className="input mt-1 w-full" /></label>
  }
  const select = (key: string, label: string, options: { value: string; label: string }[], fallback?: string) => <label className="block text-sm font-medium text-slate-700" key={key}>{label}<select aria-label={label} required={key !== 'to_account_id'} name={key} defaultValue={String(editor?.row?.[key] ?? fallback ?? options[0]?.value ?? '')} className="input mt-1 w-full">{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
  const accountOptions = saved.state.accounts.map(a => ({ value: a.id, label: a.name }))
  const evidence = () => select('evidence', 'Amount evidence', [{ value: 'user_estimate', label: 'My estimate' }, { value: 'user_confirmed', label: 'I confirmed this amount' }])


  useEffect(() => {
    if (demo) { setLoading(false); return }
    apiRequest<Saved>('/api/decisions/workspace').then(async data => { setSaved(data); if (data.revision) { const receipts = await apiRequest<{ id: string }[]>('/api/decisions/receipts'); if (receipts.length) setReceipt(await apiRequest<Receipt>(`/api/decisions/receipts/${receipts[0].id}`)) } }).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [demo])


  if (demo) return <section className="card p-8 space-y-4"><h1 className="text-2xl font-semibold">Deadline planning</h1><p>Build a dated cash forecast and compare actions against your commitments. This workflow saves private financial records to your account.</p><p>The sample tracker contains synthetic data. No sample balances are treated as your money.</p><Link href="/auth/signup" className="btn-primary inline-block">Create an account</Link></section>
  if (loading) return <p role="status">Loading your financial workspace…</p>
  const stale = receipt && (receipt.stale || receipt.revision !== saved.revision)
  const recordEditor = (editor && <section className="mt-5 rounded-xl border border-sky-200 bg-sky-50/40 p-4" aria-label="Record editor"><h2 className="text-lg font-semibold mb-4">{editor.row ? 'Edit' : 'Add'} {labels[editor.group].toLowerCase()}</h2><form key={`${editor.group}-${editor.row?.id}`} className="grid gap-4 sm:grid-cols-2" onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); void action(() => submitRecord(data)) }}>
      {input('name', 'Name')}
      {editor.group === 'accounts' && <>{input('opening_cents', 'Opening balance (USD)', 'text', '0.00')}{input('opening_date', 'Opening date', 'date', start)}</>}
      {editor.group === 'events' && <>{select('account_id', 'Account', accountOptions)}{select('kind', 'Type', ['income', 'expense', 'transfer'].map(value => ({ value, label: value })))}{input('amount_cents', 'Amount (USD)', 'text')}{input('on', 'Available / due date', 'date', start)}{select('state', 'Status', ['expected', 'actual', 'cancelled'].map(value => ({ value, label: value })))}{evidence()}{select('to_account_id', 'Destination account (transfers only)', [{ value: '', label: 'Not a transfer' }, ...accountOptions])}<p className="text-sm text-slate-600 sm:col-span-2">When an expected payment arrives, edit this same record to actual and correct its amount/date. Do not add a second payment for the same money.</p></>}
      {(editor.group === 'commitments' || editor.group === 'opportunities') && <>{input('start', 'Start (your browser timezone)', 'datetime-local')}{input('end', 'End (your browser timezone)', 'datetime-local')}</>}
      {editor.group === 'commitments' && select('work', 'Counts toward work/rest limits', [{ value: 'false', label: 'No — class, appointment or other commitment' }, { value: 'true', label: 'Yes — work' }])}
      {editor.group === 'opportunities' && <>{select('account_id', 'Deposit account', accountOptions)}{select('available', 'Availability', [{ value: 'false', label: 'Unconfirmed — do not consider' }, { value: 'true', label: 'I confirmed this action is available' }])}{input('net_cents', 'Net money received (USD)')}{input('paid_on', 'Payment available date', 'date')}{input('cost_cents', 'Additional cash cost (USD)', 'text', '0.00')}{input('cost_on', 'Cost payment date', 'date', start)}{input('travel_minutes', 'Travel minutes each way', 'number', '0')}{evidence()}</>}
      <div className="flex gap-3 sm:col-span-2"><button disabled={busy} className="btn-primary" type="submit">{busy ? 'Saving…' : 'Save record'}</button><button className="btn-secondary" type="button" onClick={() => setEditor(null)}>Cancel</button></div>
    </form></section>)


  return <div className="space-y-6 pb-12">
    <header><Link href="/dashboard/finances" className="text-sm text-sky-700">← Finances</Link><h1 className="mt-3 text-3xl font-semibold text-slate-950">Plan a deadline</h1><p className="mt-2 text-slate-600">See when cash becomes available, find shortfalls, and compare actions you can actually take.</p></header>
    {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800"><p>{error}</p><button className="underline mt-2" onClick={() => window.location.reload()}>Reload saved records</button></div>}
    <div className="rounded-xl bg-sky-50 p-4 text-sm text-sky-950">USD cash planning. Opening balances are measured before that day’s entries. Keep amounts already included in a balance out of the payment list. Future net pay is your estimate or confirmed amount; iRoutine does not calculate withholding here.</div>
    {(Object.keys(labels) as Group[]).map(group => <section className="card p-5" key={group}>
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{labels[group]}</h2><button disabled={busy || (group !== 'accounts' && group !== 'commitments' && !saved.state.accounts.length)} className="btn-secondary" onClick={() => setEditor({ group })}>Add {group === 'accounts' ? 'account' : group === 'events' ? 'payment' : group === 'commitments' ? 'commitment' : 'action'}</button></div>
      {group === 'opportunities' && <p className="mt-2 text-sm text-slate-600">Only actions you mark available enter the comparison. Include travel each way and the date net pay arrives. Adding an action never books or accepts work.</p>}
      {!saved.state[group].length && <p className="py-5 text-sm text-slate-500">No records yet.</p>}
      <ul className="divide-y divide-slate-100">{saved.state[group].map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{row.name}</p><p className="text-sm text-slate-600">{group === 'accounts' ? `${dollars(Number(row.opening_cents))} • ${row.opening_date}` : group === 'events' ? `${dollars(Number(row.amount_cents))} • ${row.kind} • ${row.on} • ${row.state}` : `${format(new Date(String(row.start)), 'PP p')} – ${format(new Date(String(row.end)), 'PP p')}${group === 'opportunities' ? ` • ${row.available ? 'Available' : 'Unconfirmed'} • paid ${row.paid_on}` : ''}`}</p></div><div className="flex gap-3"><button disabled={busy} className="text-sm text-sky-700" onClick={() => setEditor({ group, row })}>Edit <span className="sr-only">{row.name}</span></button><button disabled={busy} className="text-sm text-red-700" onClick={() => { if (window.confirm(`Delete ${row.name}? This changes future calculations.`)) void action(async () => { await save({ ...saved.state, [group]: saved.state[group].filter(r => r.id !== row.id) }) }) }}>Delete <span className="sr-only">{row.name}</span></button></div></li>)}</ul>
      {editor?.group === group && recordEditor}
    </section>)}
    <details className="card p-5"><summary className="font-semibold cursor-pointer">Work, rest & cash limits</summary><p className="my-3 text-sm text-slate-500">Optional adjustments. Defaults: no cash buffer, 8 hours of rest, and up to 48 work hours a week.</p><form key={saved.revision} className="grid gap-4 sm:grid-cols-2" onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); void action(async () => { await save({ ...saved.state, timezone: String(data.get('timezone')), minimum_buffer_cents: cents(String(data.get('buffer'))), minimum_rest_hours: Number(data.get('rest')), maximum_weekly_work_hours: Number(data.get('hours')) }) }) }}>
      <label className="text-sm">Minimum cash buffer (USD)<input className="input mt-1 w-full" name="buffer" required defaultValue={(saved.state.minimum_buffer_cents / 100).toFixed(2)} /></label>
      <label className="text-sm">Minimum rest between work blocks (hours)<input className="input mt-1 w-full" name="rest" type="number" min="0" max="24" required defaultValue={saved.state.minimum_rest_hours} /></label>
      <label className="text-sm">Maximum work + travel in seven days (hours)<input className="input mt-1 w-full" name="hours" type="number" min="1" max="168" required defaultValue={saved.state.maximum_weekly_work_hours} /></label>
      <label className="text-sm">Calendar timezone<input className="input mt-1 w-full" name="timezone" required defaultValue={saved.state.timezone} /></label>
      <button className="btn-secondary justify-self-start" disabled={busy}>Save limits</button>
    </form></details>
    <details className="card p-5"><summary className="font-semibold cursor-pointer">Import payments from CSV</summary><p className="text-sm text-slate-600 my-3">Required columns: external_id,name,date,amount,kind,state. Dates use YYYY-MM-DD; amount is USD; kind is income or expense; state is expected, actual or cancelled. Use the same source name and external IDs when importing again. Review before saving.</p><form className="grid gap-3 sm:grid-cols-2" onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); void action(async () => { const file = data.get('file') as File; if (file.size > 250000) throw new Error('Use a CSV file smaller than 250 KB.'); setPreview(await apiRequest('/api/decisions/imports/preview', { method: 'POST', body: JSON.stringify({ account_id: data.get('account'), source: data.get('source'), csv_text: await file.text() }) })) }) }}><label className="text-sm">Account<select required name="account" className="input w-full">{accountOptions.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}</select></label><label className="text-sm">Source name<input required name="source" className="input w-full" placeholder="My bank statement" /></label><label className="text-sm">CSV file<input required name="file" type="file" accept=".csv,text/csv" className="block mt-2" /></label><button disabled={busy || !accountOptions.length} className="btn-secondary">Preview import</button></form>{preview && <div className="mt-4 rounded-lg bg-slate-50 p-4"><p>{preview.added} new payments; {preview.skipped} already imported.</p><ul className="max-h-64 overflow-auto my-3 text-sm">{preview.state.events.filter(e => !saved.state.events.some(old => old.id === e.id)).map(e => <li key={e.id}>{e.name} • {e.on} • {e.kind} • {dollars(Number(e.amount_cents))}</li>)}</ul><button className="btn-primary" disabled={busy} onClick={() => void action(async () => { await save(preview.state, preview.revision) })}>Confirm import</button></div>}</details>
    <section className="card p-5"><h2 className="text-lg font-semibold">Compare a deadline</h2><p className="text-sm text-slate-600 mt-2">Up to 60 days and 12 candidate actions. All recorded combinations are checked against your cash, schedule, travel and work/rest limits.</p><form className="mt-4 flex flex-wrap items-end gap-4" onSubmit={event => { event.preventDefault(); void action(async () => { setReceipt(await apiRequest('/api/decisions/evaluate', { method: 'POST', body: JSON.stringify({ revision: saved.revision, start, deadline }) })) }) }}><label className="text-sm">Forecast starts<input required className="input block mt-1" type="date" value={start} onChange={e => setStart(e.target.value)} /></label><label className="text-sm">Deadline<input required className="input block mt-1" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></label><button className="btn-primary" disabled={busy || !saved.state.accounts.length}>{busy ? 'Working…' : 'Calculate & compare'}</button></form></section>
    {receipt && <section className="card p-5 space-y-5" aria-label="Decision receipt"><div><h2 className="text-xl font-semibold">Your decision receipt</h2><p className="text-sm text-slate-500">Saved {new Date(receipt.created_at).toLocaleString()} • record version {receipt.revision} • {receipt.inputs.evaluation.start} to {receipt.inputs.evaluation.deadline}</p></div>{stale && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-900">Your inputs changed. This receipt is out of date. Calculate again before relying on it.</p>}<div className="grid gap-4 sm:grid-cols-2"><div><p className="text-sm text-slate-500">Baseline at deadline</p><p className="text-2xl font-semibold">{dollars(receipt.result.baseline.final_cents)}</p></div><div><p className="text-sm text-slate-500">Lowest projected cash</p><p className="text-2xl font-semibold">{dollars(receipt.result.baseline.minimum_cents)}</p></div></div><p>{receipt.result.baseline.feasible ? 'No cash shortfall in the baseline under these inputs.' : `Baseline first falls short on ${receipt.result.baseline.first_shortfall}.`}</p><ul className="list-disc pl-5 text-sm text-amber-900">{[...receipt.result.baseline.warnings, ...receipt.result.baseline_conflicts].map(w => <li key={w}>{w}</li>)}</ul><h3 className="font-semibold">Action comparisons</h3>{receipt.result.alternatives.map((a, i) => <div key={i} className="rounded-xl border border-slate-200 p-4"><h4 className="font-medium">{a.names.join(' + ') || 'Keep current commitments'}</h4><p className="text-sm mt-1">{a.forecast.feasible ? 'No projected cash shortage' : 'Still has a projected shortage'} • {dollars(a.forecast.final_cents)} at deadline • {dollars(a.forecast.minimum_cents)} lowest cash • {(a.additional_minutes / 60).toFixed(1)} additional hours including travel</p><ul className="mt-2 text-sm text-slate-600">{a.forecast.warnings.map(w => <li key={w}>{w}</li>)}</ul></div>)}{receipt.result.status === 'no_feasible_recorded_combination' && <p className="text-amber-900">No recorded combination satisfies all constraints. This does not mean no real-world solution exists; review missing opportunities, dates and commitments.</p>}<p className="text-sm text-slate-600">Checked {receipt.result.evaluated_combinations} combinations; rejected {receipt.result.rejected_schedule_combinations} for schedule/rest limits; excluded {receipt.result.excluded.length} unconfirmed or out-of-window actions.</p><details><summary className="font-medium cursor-pointer">Daily baseline & assumptions</summary><div className="overflow-x-auto"><table className="w-full text-sm my-4"><thead><tr><th className="text-left p-2">Date</th><th>Closing cash</th><th>Lowest cash</th><th>Shortfall</th></tr></thead><tbody>{receipt.result.baseline.days.map(d => <tr key={d.date} className="border-t"><td className="p-2">{d.date}</td><td className="text-center">{dollars(d.balance_cents)}</td><td className="text-center">{dollars(d.minimum_cents)}</td><td className="text-center">{d.account_shortfall ? 'An account is negative' : dollars(d.shortfall_cents)}</td></tr>)}</tbody></table></div><ul className="list-disc pl-5 text-sm">{receipt.result.assumptions.map(a => <li key={a}>{a}</li>)}</ul></details><button className="btn-secondary" onClick={() => { const url = URL.createObjectURL(new Blob([JSON.stringify({ ...receipt, stale: Boolean(stale), current_revision: saved.revision, exported_at: new Date().toISOString() }, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `iroutine-receipt-${receipt.id}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }}>Download receipt & inputs</button></section>}
  </div>
}
