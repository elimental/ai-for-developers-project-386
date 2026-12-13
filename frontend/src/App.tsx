import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import MeetingTypesPage from './pages/MeetingTypesPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/meeting-types" element={<MeetingTypesPage />} />
    </Routes>
  )
}

export default App
