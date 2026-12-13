import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'

function renderApp(initialPath = '/') {
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Главная страница', () => {
  it('показывает название сервиса', () => {
    renderApp()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Календарь звонков' }),
    ).toBeInTheDocument()
  })

  it('описывает три шага', () => {
    renderApp()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Как это работает' }),
    ).toBeInTheDocument()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'Выберите тип встречи',
      'Выберите свободное время',
      'Укажите имя и email',
    ])
  })

  it('содержит ссылку на каталог типов встреч', () => {
    renderApp()
    expect(
      screen.getByRole('link', { name: 'Выбрать тип встречи' }),
    ).toHaveAttribute('href', '/meeting-types')
  })

  it('по ссылке открывает заглушку каталога', () => {
    renderApp()
    fireEvent.click(
      screen.getByRole('link', { name: 'Выбрать тип встречи' }),
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'Типы встреч' }),
    ).toBeInTheDocument()
  })
})

describe('Заглушка каталога', () => {
  it('ссылка «На главную» возвращает на главную', () => {
    renderApp('/meeting-types')
    fireEvent.click(screen.getByRole('link', { name: 'На главную' }))
    expect(
      screen.getByRole('heading', { level: 1, name: 'Календарь звонков' }),
    ).toBeInTheDocument()
  })
})
