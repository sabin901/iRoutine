import type { Metadata } from 'next'
import './globals.css'
import { ErrorBoundaryWrapper } from '@/components/error-boundary-wrapper'
import { ToastProvider } from '@/contexts/toast-context'

export const metadata: Metadata = {
  title: 'iRoutine — Find your rhythm',
  description: 'A calm place for your plans, time and money. See what matters today, and take it one step at a time.',
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-5 focus:py-3 focus:text-indigo-700">Skip to content</a>
        <ErrorBoundaryWrapper>
          <ToastProvider>
            {children}
          </ToastProvider>
        </ErrorBoundaryWrapper>
      </body>
    </html>
  )
}
