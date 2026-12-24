import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './Lib/supabase'
import './Login.css'

export default function RedefinirSenha() {
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const [carregando, setCarregando] = useState(false)
  const [verificando, setVerificando] = useState(true)
  const [autorizado, setAutorizado] = useState(false)
  const [sucesso, setSucesso] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function verificarRecuperacao() {
      try {
        const parametros = new URLSearchParams(
          window.location.search
        )

        const codigo = parametros.get('code')
        const tokenHash = parametros.get('token_hash')
        const tipo = parametros.get('type')

        if (codigo) {
          const { error } = await supabase.auth.exchangeCodeForSession(
            codigo
          )

          if (error) throw error

          if (ativo) setAutorizado(true)
          return
        }

        if (tokenHash && tipo === 'recovery') {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery'
          })

          if (error) throw error

          if (ativo) setAutorizado(true)
          return
        }

        const { data, error } = await supabase.auth.getSession()

        if (error) throw error

        if (data.session) {
          if (ativo) setAutorizado(true)
        } else {
          if (ativo) {
            setErro(
              'Link inválido ou expirado. Solicite uma nova recuperação de senha.'
            )
          }
        }
      } catch {
        if (ativo) {
          setErro(
            'Não foi possível validar o link. Solicite uma nova recuperação.'
          )
        }
      } finally {
        if (ativo) setVerificando(false)
      }
    }

    void verificarRecuperacao()

    return () => {
      ativo = false
    }
  }, [])

  async function redefinir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')

    if (!autorizado) {
      setErro('A recuperação de senha não foi autorizada.')
      return
    }

    if (senha.length < 8) {
      setErro('A senha deve ter pelo menos 8 caracteres.')
      return
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas não coincidem.')
      return
    }

    setCarregando(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password: senha
      })

      if (error) throw error

      setSucesso(true)
      setSenha('')
      setConfirmarSenha('')

      await supabase.auth.signOut()
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar a senha.'
      )
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="sd-login-page">

      <header className="sd-login-header">
        <a href="/" className="sd-logo">
          <span className="sd-logo-icon">✳</span>
          Smart<span>Diet</span>
        </a>

        <a href="/" className="sd-back-link">
          Voltar ao site
        </a>
      </header>

      <main className="sd-login-main">

        <section className="sd-login-card">

          {verificando ? (
            <>
              <h2>Verificando acesso...</h2>
              <p className="sd-card-description">
                Aguarde enquanto validamos seu link.
              </p>
            </>
          ) : sucesso ? (
            <>
              <h2>Senha atualizada!</h2>

              <div className="sd-message sd-success">
                Sua senha foi redefinida com sucesso.
              </div>

              <p className="sd-card-description">
                Agora você pode acessar sua conta SmartDiet
                utilizando a nova senha.
              </p>

              <a
                href="/login"
                className="sd-submit-button"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none'
                }}
              >
                Ir para o login
              </a>
            </>
          ) : autorizado ? (
            <>
              <h2>Redefinir senha</h2>

              <p className="sd-card-description">
                Escolha uma nova senha para sua conta SmartDiet.
              </p>

              <form onSubmit={redefinir}>

                <div className="sd-form-group">
                  <label htmlFor="novaSenha">
                    Nova senha
                  </label>

                  <div className="sd-password-field">
                    <input
                      id="novaSenha"
                      type={mostrarSenha ? 'text' : 'password'}
                      placeholder="Digite sua nova senha"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      className="sd-show-password"
                      onClick={() => setMostrarSenha(!mostrarSenha)}
                    >
                      {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                </div>

                <div className="sd-form-group">
                  <label htmlFor="confirmarNovaSenha">
                    Confirmar nova senha
                  </label>

                  <input
                    id="confirmarNovaSenha"
                    type={mostrarSenha ? 'text' : 'password'}
                    placeholder="Confirme sua nova senha"
                    value={confirmarSenha}
                    onChange={(e) =>
                      setConfirmarSenha(e.target.value)
                    }
                    autoComplete="new-password"
                    required
                  />
                </div>

                {erro && (
                  <div className="sd-message sd-error" role="alert">
                    {erro}
                  </div>
                )}

                <button
                  type="submit"
                  className="sd-submit-button"
                  disabled={carregando}
                >
                  {carregando
                    ? 'Atualizando...'
                    : 'Salvar nova senha'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h2>Link de recuperação inválido</h2>

              <div className="sd-message sd-error" role="alert">
                {erro || 'Não foi possível validar o link.'}
              </div>

              <a
                href="/login"
                className="sd-submit-button"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none'
                }}
              >
                Voltar ao login
              </a>
            </>
          )}

        </section>

        <footer className="sd-login-footer">
          © 2026 SmartDiet. Plataforma em desenvolvimento.
        </footer>

      </main>
    </div>
  )
}