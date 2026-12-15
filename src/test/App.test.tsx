import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from '../App'
import { TASKS_KEY, THEME_KEY } from '../storage'
import { remainingText } from '../tasks'

const input = () => screen.getByRole('textbox', { name: 'Новая задача' })
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const checkbox = (name: string) => screen.getByRole('checkbox', { name })
const stored = () => JSON.parse(localStorage.getItem(TASKS_KEY) ?? 'null') as unknown

function setup() {
  const user = userEvent.setup()
  const view = render(<App />)
  async function add(text: string) {
    await user.type(input(), text + '{Enter}')
  }
  return { user, add, ...view }
}

it('добавляет кнопкой, обрезает пробелы, очищает и фокусирует поле', async () => {
  const { user } = setup()
  await user.type(input(), '  Купить хлеб  ')
  await user.click(button('Добавить задачу'))
  expect(checkbox('Купить хлеб')).not.toBeChecked()
  expect(stored()).toEqual([{ id: expect.any(String), text: 'Купить хлеб', completed: false }])
  expect(input()).toHaveValue('')
  expect(input()).toHaveFocus()
})

it('добавляет по Enter и ограничивает ввод 200 символами', async () => {
  const { user } = setup()
  await user.click(input())
  await user.paste('я'.repeat(205))
  await user.keyboard('{Enter}')
  expect(checkbox('я'.repeat(200))).toBeInTheDocument()
  expect(input()).toHaveFocus()
})

it.each(['', '   '])('отклоняет значение «%s» и с клавиатуры, и по кнопке', async (value) => {
  const { user, add } = setup()
  await add(value)
  await user.click(button('Добавить задачу'))
  expect(screen.queryByRole('checkbox')).toBeNull()
  expect(screen.getByText('Пока нет задач')).toBeVisible()
  expect(stored()).toBeNull()
})

it('меняет статус в обе стороны и пересчитывает прогресс и остаток', async () => {
  const { user, add } = setup()
  await add('А')
  await add('Б')
  await user.click(checkbox('А'))
  expect(checkbox('А')).toBeChecked()
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
  expect(screen.getByRole('status')).toHaveTextContent('Осталась 1 задача')
  await user.keyboard(' ')
  expect(checkbox('А')).not.toBeChecked()
  expect(screen.getByRole('status')).toHaveTextContent('Осталось 2 задачи')
})

it('удаляет сразу и восстанавливает в исходном порядке вместе со статусом', async () => {
  const { user, add } = setup()
  await add('А')
  await add('Б')
  await user.click(checkbox('Б'))
  const before = stored()
  await user.click(button(/Удалить задачу «Б»/))
  expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  expect(checkbox('А')).toHaveFocus()
  expect(stored()).toHaveLength(1)
  await user.click(button('Отменить'))
  expect(checkbox('Б')).toBeChecked()
  expect(stored()).toEqual(before)
})

it('возвращает несколько удалений и сохраняет добавленные после них задачи', async () => {
  const { user, add } = setup()
  await add('А')
  await add('Б')
  await user.click(button(/Удалить задачу «А»/))
  await user.click(button(/Удалить задачу/))
  expect(input()).toHaveFocus()
  await add('В')
  await user.click(button('Отменить'))
  expect(screen.getAllByRole('checkbox')).toEqual([checkbox('В'), checkbox('Б'), checkbox('А')])
})

it('отсчитывает пять секунд отдельно для каждой операции', () => {
  vi.useFakeTimers()
  localStorage.setItem(
    TASKS_KEY,
    JSON.stringify(
      ['А', 'Б'].map((id) => ({
        id,
        text: id,
        completed: false,
      })),
    ),
  )
  render(<App />)
  fireEvent.click(button(/Удалить задачу «А»/))
  act(() => vi.advanceTimersByTime(3000))
  fireEvent.click(button(/Удалить задачу/))
  act(() => vi.advanceTimersByTime(1999))
  expect(screen.getByText('Удалено 2 задачи')).toBeVisible()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.getByText('Задача удалена')).toBeVisible()
  fireEvent.click(button('Отменить'))
  expect(screen.getAllByRole('checkbox')).toEqual([checkbox('Б')])
})

it('редактирует по Enter, отменяет по Escape и восстанавливает фокус', async () => {
  const { user, add } = setup()
  await add('Черновик')
  await user.click(button(/Редактировать/))
  await user.keyboard('  Новая версия  {Enter}')
  expect(checkbox('Новая версия')).toBeVisible()
  await waitFor(() => expect(button(/Редактировать/)).toHaveFocus())
  await user.click(button(/Редактировать/))
  await user.keyboard('   {Enter}')
  expect(button('Сохранить')).toBeDisabled()
  await user.keyboard('{Escape}')
  expect(checkbox('Новая версия')).toBeInTheDocument()
})

it('показывает все три выборки, корректные заглушки и новую задачу после смены фильтра', async () => {
  const { user, add } = setup()
  await user.click(button('Активные'))
  expect(screen.getByText('Нет активных задач')).toBeVisible()
  await add('А')
  await add('Б')
  await user.click(checkbox('А'))
  expect(screen.getAllByRole('checkbox')).toEqual([checkbox('Б')])
  await user.click(button('Все'))
  expect(screen.getAllByRole('checkbox')).toHaveLength(2)
  await user.click(button('Выполненные'))
  expect(screen.getAllByRole('checkbox')).toEqual([checkbox('А')])
  await user.click(checkbox('А'))
  expect(screen.getByText('Нет выполненных задач')).toBeVisible()
  expect(input()).toHaveFocus()
  await add('В')
  expect(button('Все')).toHaveAttribute('aria-pressed', 'true')
  expect(checkbox('В')).toBeInTheDocument()
})

it('сохраняет порядок, id и статусы при повторном открытии без записи при запуске', async () => {
  const { user, add, unmount } = setup()
  await add('А')
  await add('Б')
  await user.click(checkbox('А'))
  const before = stored()
  unmount()
  const spy = vi.spyOn(Storage.prototype, 'setItem')
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  expect(spy).not.toHaveBeenCalled()
  expect(screen.getAllByRole('checkbox')).toEqual([checkbox('Б'), checkbox('А')])
  expect(checkbox('А')).toBeChecked()
  expect(stored()).toEqual(before)
})

it.each(['{', 'null', '{}'])('обрабатывает некорректный JSON или структуру %s', async (raw) => {
  localStorage.setItem(TASKS_KEY, raw)
  const { add } = setup()
  expect(screen.getByRole('alert')).toHaveTextContent('повреждены')
  expect(localStorage.getItem(TASKS_KEY)).toBe(raw)
  await add('А')
  expect(stored()).toHaveLength(1)
})

it('оставляет валидные записи и исключает повторяющиеся id', () => {
  const task = { id: '1', text: 'А', completed: true }
  localStorage.setItem(
    TASKS_KEY,
    JSON.stringify([null, task, task, {}, { ...task, id: '2', text: ' ' }]),
  )
  setup()
  expect(screen.getAllByRole('checkbox')).toEqual([checkbox('А')])
  expect(screen.getByRole('alert')).toBeVisible()
})

it.each(['getItem', 'setItem'] as const)('работает в памяти при ошибке %s', async (method) => {
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('Недоступно')
  })
  const { add } = setup()
  await add('А')
  expect(checkbox('А')).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('могут не сохраниться')
})

it('различает задачи с одинаковым текстом', async () => {
  const { user, add } = setup()
  await add('Дело')
  await add('Дело')
  const [first, second] = screen.getAllByRole('checkbox')
  await user.click(first!)
  expect(first).toBeChecked()
  expect(second).not.toBeChecked()
  await user.click(screen.getAllByRole('button', { name: /Удалить/ })[1]!)
  expect(checkbox('Дело')).toBeChecked()
})

it('восстанавливает тему при повторном открытии', async () => {
  const { user, unmount } = setup()
  await user.click(button(/тёмную тему/))
  expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  unmount()
  render(<App />)
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  await user.click(button(/светлую тему/))
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
})

it.each([
  [0, 'Осталось 0 задач'],
  [1, 'Осталась 1 задача'],
  [4, 'Осталось 4 задачи'],
  [11, 'Осталось 11 задач'],
  [12, 'Осталось 12 задач'],
  [21, 'Осталась 21 задача'],
  [102, 'Осталось 102 задачи'],
  [114, 'Осталось 114 задач'],
] as const)('склоняет счётчик для %i', (count, expected) => {
  expect(remainingText(count)).toBe(expected)
})

it('убирает уведомление по таймеру и переводит фокус с исчезнувшей кнопки в поле', () => {
  vi.useFakeTimers()
  localStorage.setItem(TASKS_KEY, JSON.stringify([{ id: '1', text: 'А', completed: false }]))
  render(<App />)
  fireEvent.click(button(/Удалить задачу/))
  button('Отменить').focus()
  act(() => vi.advanceTimersByTime(5000))
  expect(screen.queryByRole('button', { name: 'Отменить' })).toBeNull()
  expect(input()).toHaveFocus()
  expect(stored()).toEqual([])
})

it('позволяет отменить удаление с клавиатуры и не мешает редактированию', async () => {
  const { user, add } = setup()
  await add('А')
  await user.click(button(/Удалить задачу/))
  await user.type(input(), 'Черновик')
  expect(fireEvent.keyDown(input(), { code: 'KeyZ', ctrlKey: true })).toBe(true)
  expect(screen.queryByRole('checkbox')).toBeNull()
  await user.clear(input())
  await user.keyboard('{Control>}[KeyZ]{/Control}')
  expect(checkbox('А')).toBeInTheDocument()
})

it('не записывает задачи при ошибке первоначального чтения', async () => {
  const write = vi.spyOn(Storage.prototype, 'setItem')
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Нет доступа')
  })
  const { add } = setup()
  await add('Временная задача')
  expect(write).not.toHaveBeenCalled()
})

it('показывает предупреждение, когда не удаётся сохранить выбранную тему', async () => {
  const { user } = setup()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Нет места')
  })
  await user.click(button(/тёмную тему/))
  expect(screen.getByRole('alert')).toHaveTextContent('могут не сохраниться')
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
})
