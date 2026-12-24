import { useState } from 'react'
import './Login.css'

function Login() {
  const [mostrarSenha, setMostrarSenha] = useState(false)

  return (
    <div className="login-page">
      <header className="login-header">
        <a href="/" className="login-logo">
          <span>✳</span> Smart<span>Diet</span>
        </a>

        <a href="/" className="login-back">
          Voltar ao site
        </a>
      </header>

      <main className="login-main">
        <div className="login-container">
          <div className="login-intro">
            <span className="login-badge">
              ÁREA DO PROFISSIONAL
            </span>

            <h1>Bem-vindo à SmartDiet</h1>

            <p>
              Ciência, tecnologia e gestão conectadas
              à sua rotina profissional.
            </p>
          </div>

          <div className="login-card">
            <h2>Acesse sua conta</h2>

            <p>
              Entre com suas credenciais para acessar
              a plataforma.
            </p>

            <form onSubmit={(event) => event.preventDefault()}>
              <div className="login-field">
                <label htmlFor="email">E-mail</label>

                <input
                  id="email"
                  type="email"
                  placeholder="seuemail@exemplo.com"
                  autoComplete="email"
                  disabled
                />
              </div>

              <div className="login-field">
                <label htmlFor="senha">Senha</label>

                <div className="password-wrapper">
                  <input
                    id="senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    placeholder="Digite sua senha"
                    autoComplete="current-password"
                    disabled
                  />

                  <button
                    type="button"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                    disabled
                    aria-label={
                      mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'
                    }
                  >
                    {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              <div className="login-options">
                <span>Autenticação em preparação</span>
                <span>Esqueci minha senha</span>
              </div>

              <button
                type="submit"
                className="login-submit"
                disabled
              >
                Entrar
              </button>
            </form>

            <div className="login-notice" role="status">
              Estamos preparando o acesso seguro à SmartDiet.
              O login estará disponível após a integração
              com nosso serviço de autenticação.
            </div>
          </div>

          <p className="login-footer">
            © {new Date().getFullYear()} SmartDiet.
            Plataforma em desenvolvimento.
          </p>
        </div>
      </main>
    </div>
  )
}

export default Login
