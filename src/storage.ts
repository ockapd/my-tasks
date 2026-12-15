import { MAX_LENGTH, type Task } from './tasks'

export type Theme = 'light' | 'dark'
export const TASKS_KEY = 'moi-zadachi.tasks.v1'
export const THEME_KEY = 'moi-zadachi.theme'

function isTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    !!value.id.trim() &&
    'text' in value &&
    typeof value.text === 'string' &&
    !!value.text.trim() &&
    value.text.length <= MAX_LENGTH &&
    'completed' in value &&
    typeof value.completed === 'boolean'
  )
}

export function readTasks(): { tasks: Task[]; damaged: boolean; blocked: boolean } {
  let raw: string | null
  try {
    raw = localStorage.getItem(TASKS_KEY)
  } catch {
    // Don't overwrite data we couldn't read, even if writes are allowed.
    return { tasks: [], damaged: false, blocked: true }
  }
  if (raw === null) return { tasks: [], damaged: false, blocked: false }

  try {
    const data: unknown = JSON.parse(raw)
    if (Array.isArray(data)) {
      const tasks: Task[] = []
      const ids = new Set<string>()
      for (const item of data) {
        if (!isTask(item) || ids.has(item.id)) continue
        ids.add(item.id)
        tasks.push({ id: item.id, text: item.text.trim(), completed: item.completed })
      }
      return { tasks, damaged: tasks.length !== data.length, blocked: false }
    }
  } catch {
    // Malformed JSON and an unexpected root type share the same recovery path.
  }
  return { tasks: [], damaged: true, blocked: false }
}

export function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
