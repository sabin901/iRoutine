'use client'

import { ReactNode, createContext, useContext, useEffect, useState } from 'react'
import { ensureDemoWorkspaceSeeded } from '@/lib/demo-data'
import { clearPreviewSession } from '@/lib/env'

const WorkspaceContext = createContext<string | null>(null)

export function useWorkspaceStorage() {
  const owner = useContext(WorkspaceContext)
  const key = (name: string) => {
    if (!owner) throw new Error('Workspace is not ready')
    return owner === 'demo' ? name : `iroutine:${owner}:${name}`
  }
  return {
    getItem: (name: string) => typeof window === 'undefined' ? null : localStorage.getItem(key(name)),
    setItem: (name: string, value: string) => localStorage.setItem(key(name), value),
  }
}

export function DemoWorkspaceProvider({ children, preview = false, userId }: {
  children: ReactNode; preview?: boolean; userId: string
}) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (preview) ensureDemoWorkspaceSeeded()
    else clearPreviewSession()
    setReady(true)
  }, [preview, userId])
  if (!ready) return <p role="status" className="p-6">Loading your workspace…</p>
  return <WorkspaceContext.Provider key={preview ? 'demo' : userId} value={preview ? 'demo' : userId}>{children}</WorkspaceContext.Provider>
}
