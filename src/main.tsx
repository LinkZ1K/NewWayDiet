import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Login from './Login'
import './index.css'

const caminho = window.location.pathname.replace(/\/+$/, '') || '/'

const pagina =
  caminho === '/login'
    ? <Login />
    : <App />

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {pagina}
  </React.StrictMode>
)