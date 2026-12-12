import Link from 'next/link'
export default function PrivacyPage() {
  return <main className="mx-auto max-w-3xl px-6 py-12 space-y-6 text-slate-700">
    <Link href="/" className="text-indigo-700">← iRoutine</Link>
    <h1 className="text-3xl font-semibold text-slate-950">Your data in iRoutine</h1>
    <p>This notice describes the implemented application. Hosting-specific retention, operator contact details and the production privacy policy must be confirmed before public launch.</p>
    <h2 className="text-xl font-semibold">What is stored</h2>
    <p>Your account uses Supabase authentication. Your saved activity, spending, planning and reflection records are stored in the project database. Financial planning saves versioned records and calculation receipts so previous results can be reproduced. Daily plans and reviews are currently saved separately on your browser, scoped to your account; they do not sync between devices.</p>
    <h2 className="text-xl font-semibold">Calculations and optional AI</h2>
    <p>Deadline forecasts and action comparisons run in the application backend. They do not use an AI model, connect to your bank, execute payments or accept work. The optional existing AI insight feature sends an activity/interruption summary to the configured model endpoint when enabled. Keep it disabled until you have reviewed the provider and its data handling.</p>
    <h2 className="text-xl font-semibold">Access, export and deletion</h2>
    <p>Settings includes a complete account-data download and permanent account deletion. Deletion removes active database records through account ownership links. Backups, hosting logs and downloaded copies may have separate retention; those deployment policies must be verified. Clearing browser data removes local-only plans and reviews.</p>
    <h2 className="text-xl font-semibold">Sample data and estimates</h2>
    <p>The public sample workspace uses synthetic browser-local records. Financial forecasts are conditional on the inputs you provide. Confirm balances, pay dates, costs and available actions before making a commitment.</p>
  </main>
}
