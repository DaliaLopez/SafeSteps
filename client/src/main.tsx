import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { LocationsProvider } from './providers/LocationsProvider'
import { GeolocationProvider } from './providers/GeolocationProvider'
import { FeedbackProvider } from './providers/FeedbackProvider'
import App from './App'
import 'leaflet/dist/leaflet.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LocationsProvider>
          <GeolocationProvider>
            <FeedbackProvider>
              <App />
            </FeedbackProvider>
          </GeolocationProvider>
        </LocationsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)
