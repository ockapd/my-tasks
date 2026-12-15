export interface Task {
  id: string
  text: string
  completed: boolean
}

export const MAX_LENGTH = 200
export const filters = {
  all: 'Все',
  active: 'Активные',
  completed: 'Выполненные',
}
export type Filter = keyof typeof filters

export function matchesFilter(task: Task, filter: Filter) {
  return filter === 'all' || task.completed === (filter === 'completed')
}

function taskCount(count: number) {
  const last = count % 10
  const pair = count % 100
  let noun = 'задач'
  if (pair < 11 || pair > 14) {
    if (last === 1) noun = 'задача'
    if (last >= 2 && last <= 4) noun = 'задачи'
  }
  return `${count} ${noun}`
}

function singular(count: number) {
  return count % 10 === 1 && count % 100 !== 11
}

export function deletedText(count: number) {
  if (count === 1) return 'Задача удалена'
  const verb = singular(count) ? 'Удалена' : 'Удалено'
  return `${verb} ${taskCount(count)}`
}

export function remainingText(count: number) {
  const verb = singular(count) ? 'Осталась' : 'Осталось'
  return `${verb} ${taskCount(count)}`
}
