import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import UploadPage from './pages/UploadPage.jsx'
import AnnotationPage from './pages/AnnotationPage.jsx'
import SummaryPage from './pages/SummaryPage.jsx'

function App() {
  return (
    <div className="app-container">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/annotate" element={<AnnotationPage />} />
          <Route path="/summary" element={<SummaryPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
