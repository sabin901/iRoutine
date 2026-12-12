export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="iroutine-brand" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0EA5E9" />
            <stop offset="0.55" stopColor="#14B8A6" />
            <stop offset="1" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#020617" />
        <path d="M17 43V24c0-3.3 2.7-6 6-6h6c10 0 18 8 18 18v7h-9v-7c0-5-4-9-9-9h-3v16h-9Z" fill="url(#iroutine-brand)" />
        <path d="M25 43V31h9v12h-9Z" fill="#E0F2FE" />
        <path d="M38 18h9v9h-9z" fill="#67E8F9" />
      </svg>
      <span className={`text-xl font-semibold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>iRoutine</span>
    </span>
  )
}
