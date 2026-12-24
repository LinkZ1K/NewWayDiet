import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App'
import Login from './Login'
import Iniatialpage from './Iniatialpage'
import RedefinirSenha from './RedefinirSenha'

import './index.css'

// IDENTIFICAR A ROTA ATUAL

const caminho =
  window.location.pathname.replace(/\/+$/, '') || '/'

// SELECIONAR A PÁGINA

function selecionarPagina() {
  switch (caminho) {

    // SITE INSTITUCIONAL
    case '/':
      return <App />

    // LOGIN E CADASTRO
    case '/login':
      return <Login />

    // REDEFINIÇÃO DE SENHA
    case '/redefinir-senha':
      return <RedefinirSenha />

    // ÁREA DO NUTRICIONISTA
    case '/initialpage':
      return <Iniatialpage />

    // OUTRAS ROTAS
    default:
      return <App />
  }
}

// INICIALIZAR SMARTDIET

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    {selecionarPagina()}
  </React.StrictMode>
)