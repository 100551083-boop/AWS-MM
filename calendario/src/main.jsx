import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { cargarIdioma, cargarTema } from './datos.js'

document.documentElement.dataset.tema = cargarTema()
document.documentElement.lang = cargarIdioma()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
