import { ensureDemoWorkspaceSeeded } from '../demo-data'

describe('demo workspace preservation', () => {
  beforeEach(() => localStorage.clear())
  it('seeds a fresh workspace', () => {
    ensureDemoWorkspaceSeeded()
    expect(JSON.parse(localStorage.getItem('routine_activities')!)).not.toHaveLength(0)
  })
  it('preserves empty collections and unrelated edits', () => {
    ensureDemoWorkspaceSeeded()
    localStorage.setItem('routine_activities', '[]')
    localStorage.setItem('routine_profile', '{"name":"Sabin"}')
    ensureDemoWorkspaceSeeded()
    expect(localStorage.getItem('routine_activities')).toBe('[]')
    expect(localStorage.getItem('routine_profile')).toBe('{"name":"Sabin"}')
  })
  it('preserves older and partial workspaces', () => {
    localStorage.setItem('routine_transactions', '[]')
    ensureDemoWorkspaceSeeded()
    expect(localStorage.getItem('routine_activities')).toBeNull()
    localStorage.setItem('routine_demo_seeded_version', '2')
    ensureDemoWorkspaceSeeded()
    expect(localStorage.getItem('routine_demo_seeded_version')).toBe('2')
  })
})
