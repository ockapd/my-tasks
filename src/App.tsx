import { useLayoutEffect, useRef, useState } from 'react'
import { CircleDashed, Plus, Trash2, Undo2 } from 'lucide-react'
import { Header } from './Header'
import { TaskItem } from './TaskItem'
import { EmptyState, Filters, Progress } from './TaskSummary'
import { readTheme, save, THEME_KEY } from './storage'
import { matchesFilter, MAX_LENGTH, remainingText, deletedText, type Filter } from './tasks'
import { useTasks } from './useTasks'

export default function App() {
  const { tasks, add, update, remove, undo, pending, damaged, failed } = useTasks()
  const [filter, setFilter] = useState<Filter>('all')
  const [theme, setTheme] = useState(readTheme)
  const [themeFailed, setThemeFailed] = useState(false)
  const composer = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const nextFocus = useRef<number | null>(null)
  const undoFocused = useRef(false)

  const visible = tasks.filter((task) => matchesFilter(task, filter))
  const done = tasks.filter((task) => task.completed).length
  const remaining = tasks.length - done

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useLayoutEffect(() => {
    if (!pending && undoFocused.current) {
      composer.current?.focus()
      undoFocused.current = false
    }
    if (nextFocus.current === null) return
    const items = list.current?.querySelectorAll<HTMLInputElement>('input')
    const index = Math.min(nextFocus.current, (items?.length ?? 0) - 1)
    const target = items?.[index] ?? composer.current
    target?.focus()
    nextFocus.current = null
  })

  function switchTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    setThemeFailed(!save(THEME_KEY, next))
  }

  function restore() {
    const restored = undo()
    if (restored.some((task) => !matchesFilter(task, filter))) setFilter('all')
    composer.current?.focus()
  }

  return (
    <main
      onKeyDown={(event) => {
        const field = event.target
        if (
          field instanceof HTMLInputElement &&
          field.type === 'text' &&
          (field !== composer.current || field.value)
        )
          return
        if (
          pending &&
          (event.ctrlKey || event.metaKey) &&
          !event.shiftKey &&
          event.code === 'KeyZ'
        ) {
          event.preventDefault()
          restore()
        }
      }}
    >
      <Header theme={theme} onSwitch={switchTheme} />
      <section className="panel" aria-label="Список задач">
        <Progress total={tasks.length} done={done} />
        {(failed || themeFailed || damaged) && (
          <p role="alert">
            {failed || themeFailed
              ? 'Хранилище браузера недоступно. Изменения могут не сохраниться.'
              : 'Данные повреждены. При следующем изменении сохранятся только доступные задачи.'}
          </p>
        )}
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault()
            const field = composer.current
            if (!field) return
            field.focus()
            const text = field.value.trim()
            if (!text) return
            add(text)
            if (filter === 'completed') setFilter('all')
            field.value = ''
          }}
        >
          <input
            ref={composer}
            type="text"
            maxLength={MAX_LENGTH}
            aria-label="Новая задача"
            placeholder="Что нужно сделать?"
          />
          <button className="add" aria-label="Добавить задачу">
            <Plus size={20} />
            <span>Добавить</span>
          </button>
        </form>
        <Filters
          value={filter}
          onSelect={setFilter}
          counts={{ all: tasks.length, active: remaining, completed: done }}
        />
        {visible.length ? (
          <ul ref={list} key={filter}>
            {visible.map((task, index) => (
              <TaskItem
                key={task.id}
                task={task}
                onEdit={(value) => update(task.id, { text: value })}
                onToggle={() => {
                  if (filter !== 'all') nextFocus.current = index
                  update(task.id, { completed: !task.completed })
                }}
                onRemove={() => {
                  nextFocus.current = index
                  remove(task.id)
                }}
              />
            ))}
          </ul>
        ) : (
          <EmptyState filter={filter} />
        )}
        <footer>
          <span role="status">
            <CircleDashed size={16} />
            {remainingText(remaining)}
          </span>
        </footer>
      </section>
      <div aria-live="polite" aria-atomic="true">
        {pending > 0 && (
          <div className="toast">
            <Trash2 size={18} />
            <span>{deletedText(pending)}</span>
            <button
              onClick={restore}
              aria-keyshortcuts="Control+z Meta+z"
              onFocus={() => {
                undoFocused.current = true
              }}
              onBlur={() => {
                undoFocused.current = false
              }}
            >
              <Undo2 size={17} />
              Отменить
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
