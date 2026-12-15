import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import type { Theme } from './storage'

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function today() {
  const date = dateFormat.format(new Date())
  return date.charAt(0).toUpperCase() + date.slice(1)
}

export function Header({ theme, onSwitch }: { theme: Theme; onSwitch: () => void }) {
  const [date, setDate] = useState(today)
  useEffect(() => {
    const interval = window.setInterval(() => setDate(today()), 60_000)
    return () => clearInterval(interval)
  }, [])

  const dark = theme === 'dark'
  const label = dark ? 'Включить светлую тему' : 'Включить тёмную тему'
  return (
    <header>
      <img src={`${import.meta.env.BASE_URL}icon.svg`} width="52" height="52" alt="" />
      <div>
        <h1>Мои задачи</h1>
        <p>{date}</p>
      </div>
      <button className="icon theme" aria-label={label} title={label} onClick={onSwitch}>
        {dark ? <Sun /> : <Moon />}
      </button>
    </header>
  )
}
