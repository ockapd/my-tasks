import { useEffect, useState } from 'react'
import { readTasks, save, TASKS_KEY } from './storage'
import type { Task } from './tasks'

const UNDO_MS = 5000

// A deleted task keeps its position in memory only, until its own deadline.
type Entry = Task & { expiresAt?: number }

function activeTasks(entries: Entry[]) {
  return entries.filter((entry) => entry.expiresAt === undefined)
}

export function useTasks() {
  const [initial] = useState(readTasks)
  const [entries, setEntries] = useState<Entry[]>(initial.tasks)
  const [damaged, setDamaged] = useState(initial.damaged)
  const [failed, setFailed] = useState(initial.blocked)
  const tasks = activeTasks(entries)
  const pending = entries.length - tasks.length
  const nextExpiry = entries.reduce(
    (time, entry) => Math.min(time, entry.expiresAt ?? Infinity),
    Infinity,
  )

  useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return
    const timer = window.setTimeout(
      () => {
        const now = Math.max(nextExpiry, Date.now())
        setEntries((current) => current.filter((item) => !item.expiresAt || item.expiresAt > now))
      },
      Math.max(0, nextExpiry - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [nextExpiry])

  // Persist user actions only. Mounting or expiring an undo never writes to disk.
  function commit(next: Entry[]) {
    setEntries(next)
    if (initial.blocked) return
    const saved = save(TASKS_KEY, JSON.stringify(activeTasks(next)))
    setFailed(!saved)
    if (saved) setDamaged(false)
  }

  function add(text: string) {
    commit([{ id: crypto.randomUUID(), text, completed: false }, ...entries])
  }

  function update(id: string, patch: Partial<Pick<Task, 'text' | 'completed'>>) {
    commit(entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)))
  }

  function remove(id: string) {
    const expiresAt = Date.now() + UNDO_MS
    commit(entries.map((entry) => (entry.id === id ? { ...entry, expiresAt } : entry)))
  }

  function undo() {
    const now = Date.now()
    const restored = entries.filter((entry) => entry.expiresAt && entry.expiresAt > now)
    if (restored.length) {
      commit(
        entries
          .filter((entry) => !entry.expiresAt || entry.expiresAt > now)
          .map(({ id, text, completed }) => ({ id, text, completed })),
      )
    }
    return restored
  }

  return { tasks, pending, add, update, remove, undo, failed, damaged }
}
