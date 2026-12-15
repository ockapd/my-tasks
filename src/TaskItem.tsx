import { useRef, useState } from 'react'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { MAX_LENGTH, type Task } from './tasks'

interface TaskItemProps {
  task: Task
  onEdit: (text: string) => void
  onToggle: () => void
  onRemove: () => void
}

export function TaskItem({ task, onEdit, onToggle, onRemove }: TaskItemProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const row = useRef<HTMLLIElement>(null)

  function finish() {
    setDraft(null)
    requestAnimationFrame(() => editButton.current?.focus())
  }

  function remove() {
    // Animate a non-interactive snapshot so deletion and focus move immediately.
    const element = row.current
    if (
      typeof element?.animate === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const { top, left, width } = element.getBoundingClientRect()
      const ghost = element.cloneNode(true) as HTMLElement
      ghost.inert = true
      ghost.style.cssText = `position:fixed;background:var(--paper);top:${top}px;left:${left}px;width:${width}px;pointer-events:none`
      document.body.append(ghost)
      const animation = ghost.animate(
        [{ opacity: 1 }, { opacity: 0, transform: 'translateX(12px)' }],
        160,
      )
      animation.onfinish = animation.oncancel = () => ghost.remove()
    }
    onRemove()
  }

  return (
    <li ref={row} className="task" data-completed={task.completed}>
      {draft === null ? (
        <>
          <label>
            <input type="checkbox" checked={task.completed} onChange={onToggle} />
            <span className="check">
              <Check size={15} strokeWidth={3} />
            </span>
            <span className="text">
              <span>{task.text}</span>
            </span>
          </label>
          <button
            ref={editButton}
            className="icon"
            title="Редактировать"
            aria-label={`Редактировать задачу «${task.text}»`}
            onClick={() => setDraft(task.text)}
          >
            <Pencil />
          </button>
          <button
            className="icon danger"
            title="Удалить"
            aria-label={`Удалить задачу «${task.text}»`}
            onClick={remove}
          >
            <Trash2 />
          </button>
        </>
      ) : (
        <form
          className="editor"
          onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim()) return
            if (draft.trim() !== task.text) onEdit(draft.trim())
            finish()
          }}
        >
          <input
            autoFocus
            aria-label="Текст задачи"
            value={draft}
            maxLength={MAX_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={(event) => event.target.select()}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.nativeEvent.isComposing) finish()
            }}
          />
          <button
            className="icon confirm"
            disabled={!draft.trim()}
            aria-label="Сохранить"
            title="Сохранить"
          >
            <Check />
          </button>
          <button
            type="button"
            className="icon"
            aria-label="Отменить редактирование"
            title="Отменить редактирование"
            onClick={finish}
          >
            <X />
          </button>
        </form>
      )}
    </li>
  )
}
