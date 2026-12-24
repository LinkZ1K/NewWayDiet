import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Login from './Login'
import Iniatialpage from './Iniatialpage'
import './index.css'

const caminho =
  window.location.pathname.replace(/\/+$/, '') || '/'

function selecionarPagina() {
  switch (caminho) {
    case '/login':
      return <Login />

    case '/initialpage':
      return <Iniatialpage />

    default:
      return <App />
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {selecionarPagina()}
  </React.StrictMode>
)