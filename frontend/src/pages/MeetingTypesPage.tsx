import { Link } from 'react-router-dom'

function MeetingTypesPage() {
  return (
    <main className="page">
      <h1>Типы встреч</h1>
      <p className="lead">
        Скоро здесь появится список встреч, на которые можно записаться
      </p>
      <Link className="link" to="/">
        На главную
      </Link>
    </main>
  )
}

export default MeetingTypesPage
