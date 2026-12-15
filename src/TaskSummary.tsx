import { filters, type Filter } from './tasks'

export function Progress({ total, done }: { total: number; done: number }) {
  const percent = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="progress">
      <div className="summary">
        <strong>Прогресс</strong>
        <span>
          Выполнено {done} из {total}
        </span>
        <b>{percent}%</b>
      </div>
      <div role="progressbar" aria-label="Прогресс выполнения" aria-valuenow={percent}>
        <div style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

interface FilterProps {
  value: Filter
  counts: Record<Filter, number>
  onSelect: (filter: Filter) => void
}

export function Filters({ value, counts, onSelect }: FilterProps) {
  return (
    <div className="filters" role="group" aria-label="Фильтр задач">
      {(Object.keys(filters) as Filter[]).map((key) => (
        <button key={key} aria-pressed={key === value} onClick={() => onSelect(key)}>
          {filters[key]}
          <span aria-hidden="true">{counts[key]}</span>
        </button>
      ))}
    </div>
  )
}

const emptyStates = {
  all: ['Пока нет задач', 'Добавьте первую задачу, чтобы начать'],
  active: ['Нет активных задач', 'Здесь появятся задачи, которые ещё предстоит выполнить'],
  completed: ['Нет выполненных задач', 'Отметьте задачу галочкой, чтобы увидеть её здесь'],
}

export function EmptyState({ filter }: { filter: Filter }) {
  const [title, subtitle] = emptyStates[filter]
  return (
    <div className="empty" key={filter}>
      <img src={`${import.meta.env.BASE_URL}inbox.svg`} width="176" height="128" alt="" />
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  )
}
