import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'

import App from './App'
import Login from './Login'
import Iniatialpage from './Iniatialpage'
import RedefinirSenha from './RedefinirSenha'

import './index.css'

// ==========================================
// PAGINAS COM CARREGAMENTO DINAMICO
// ==========================================

const Financeiro = lazy(
  () => import('./components/financeiro/Financeiro')
)

// ==========================================
// IDENTIFICAR A ROTA ATUAL
// ==========================================

const caminho =
  window.location.pathname.replace(/\/+$/, '') || '/'

// ==========================================
// SELECIONAR A PAGINA
// ==========================================

function selecionarPagina() {
  switch (caminho) {

    // SITE INSTITUCIONAL
    case '/':
      return <App />

    // LOGIN E CADASTRO
    case '/login':
      return <Login />

    // REDEFINICAO DE SENHA
    case '/redefinir-senha':
      return <RedefinirSenha />

    // AREA DO NUTRICIONISTA
    case '/initialpage':
      return <Iniatialpage />

    // GESTAO FINANCEIRA
    case '/financas':
      return (
        <Suspense
          fallback={
            <div
              role="status"
              style={{
                padding: '48px',
                textAlign: 'center'
              }}
            >
              Carregando Minhas Finanças...
            </div>
          }
        >
          <Financeiro />
        </Suspense>
      )

    // OUTRAS ROTAS
    default:
      return <App />
  }
}

// ==========================================
// INICIALIZAR SMARTDIET
// ==========================================

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    {selecionarPagina()}
  </React.StrictMode>
)