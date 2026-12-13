import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import GuestFlow from './prototype/GuestFlow'
import AdminPage from './prototype/AdminPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/meeting-types" element={<GuestFlow />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  )
}

export default App
