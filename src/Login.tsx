import { useState, type FormEvent } from 'react'
import { supabase } from './Lib/supabase'
import './Login.css'

type Perfil = 'paciente' | 'nutricionista'
type Modo = 'login' | 'cadastro' | 'recuperar'

export default function Login() {
  const [modo, setModo] = useState<Modo>('login')
  const [perfil, setPerfil] = useState<Perfil>('nutricionista')

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [cpf, setCpf] = useState('')
  const [crn, setCrn] = useState('')
  const [nascimento, setNascimento] = useState('')

  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [cadastroConcluido, setCadastroConcluido] = useState(false)

  function mudarModo(novoModo: Modo) {
    setModo(novoModo)
    setErro('')
    setSucesso('')
    setSenha('')
    setConfirmarSenha('')
  }

  function destinoPorPerfil(tipo: Perfil) {
    return tipo === 'nutricionista'
      ? '/initialpage'
      : '/paciente'
  }

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    setSucesso('')
    setCarregando(true)

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha
        })

      if (error) throw error

      if (!data.user) {
        throw new Error('Não foi possível identificar sua conta.')
      }

      const { data: cadastro, error: perfilErro } =
        await supabase
          .from('perfis')
          .select('tipo')
          .eq('id', data.user.id)
          .single()

      if (perfilErro || !cadastro) {
        await supabase.auth.signOut()
        throw new Error(
          'Perfil não encontrado. Entre em contato com o suporte.'
        )
      }

      if (cadastro.tipo !== perfil) {
        await supabase.auth.signOut()
        throw new Error(
          `Esta conta não está cadastrada como ${perfil}.`
        )
      }

      window.location.replace(destinoPorPerfil(cadastro.tipo))
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível realizar o login.'
      )
    } finally {
      setCarregando(false)
    }
  }

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (senha.length < 8) {
      setErro('A senha precisa ter pelo menos 8 caracteres.')
      return
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas informadas não coincidem.')
      return
    }

    if (cpf.replace(/\D/g, '').length !== 11) {
      setErro('Informe um CPF com 11 dígitos.')
      return
    }

    if (perfil === 'nutricionista' && !crn.trim()) {
      setErro('Informe seu registro CRN.')
      return
    }

    if (perfil === 'paciente' && !nascimento) {
      setErro('Informe sua data de nascimento.')
      return
    }

    setCarregando(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            nome: nome.trim(),
            tipo: perfil,
            cpf: cpf.replace(/\D/g, ''),
            crn: perfil === 'nutricionista' ? crn.trim() : null,
            nascimento: perfil === 'paciente' ? nascimento : null
          }
        }
      })

      if (error) throw error

      if (!data.user) {
        throw new Error('Não foi possível criar sua conta.')
      }

      setSenha('')
      setConfirmarSenha('')
      setCadastroConcluido(true)
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Erro ao cadastrar usuário.'
      )
    } finally {
      setCarregando(false)
    }
  }

  async function recuperarSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    setSucesso('')
    setCarregando(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/redefinir-senha`
        }
      )

      if (error) throw error

      setSucesso(
        'Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.'
      )
    } catch {
      setErro('Não foi possível solicitar a recuperação de senha.')
    } finally {
      setCarregando(false)
    }
  }

  if (cadastroConcluido) {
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

        <section
          className="sd-login-card"
          style={{ textAlign: 'center' }}
        >

          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: '50%',
              background: '#e5f8ef',
              color: '#159b78',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 36,
              margin: '0 auto 25px'
            }}
          >
            ✓
          </div>

          <h2>Cadastro realizado!</h2>

          <p className="sd-card-description">
            Sua conta na SmartDiet foi criada.
          </p>

          <div className="sd-message sd-success">
            Enviamos um e-mail de confirmação para:
            <br />
            <strong>{email}</strong>
          </div>

          <p
            style={{
              color: '#78898e',
              fontSize: 14,
              lineHeight: '24px',
              marginBottom: 25
            }}
          >
            Confirme seu endereço de e-mail para
            ativar sua conta.
            <br />
            Depois, retorne à SmartDiet para fazer login.
          </p>

          <button
            type="button"
            className="sd-submit-button"
            onClick={() => {
              setCadastroConcluido(false)
              mudarModo('login')
            }}
          >
            Ir para o login
          </button>

        </section>

        <footer className="sd-login-footer">
          © 2026 SmartDiet.
          Plataforma em desenvolvimento.
        </footer>

      </main>
    </div>
  )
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
        <div className="sd-login-intro">
          <span className="sd-access-badge">
            ÁREA DE ACESSO
          </span>

          <h1>Bem-vindo à SmartDiet</h1>

          <p>
            Ciência, tecnologia e gestão conectadas à sua
            jornada de saúde.
          </p>
        </div>

        <section className="sd-login-card">
          <h2>
            {modo === 'login' && 'Acesse sua conta'}
            {modo === 'cadastro' && 'Crie sua conta'}
            {modo === 'recuperar' && 'Recuperar senha'}
          </h2>

          <p className="sd-card-description">
            {modo === 'login' &&
              'Entre com suas credenciais para acessar a plataforma.'}

            {modo === 'cadastro' &&
              'Preencha seus dados para começar a utilizar a SmartDiet.'}

            {modo === 'recuperar' &&
              'Informe seu e-mail para receber as instruções.'}
          </p>

          {modo !== 'recuperar' && (
            <div className="sd-profile-section">
              <label className="sd-field-label">
                Tipo de usuário
              </label>

              <div className="sd-profile-options">
                <button
                  type="button"
                  className={
                    perfil === 'paciente'
                      ? 'sd-profile-option active'
                      : 'sd-profile-option'
                  }
                  aria-pressed={perfil === 'paciente'}
                  onClick={() => setPerfil('paciente')}
                >
                  <span className="sd-profile-symbol">♡</span>
                  Paciente
                </button>

                <button
                  type="button"
                  className={
                    perfil === 'nutricionista'
                      ? 'sd-profile-option active'
                      : 'sd-profile-option'
                  }
                  aria-pressed={perfil === 'nutricionista'}
                  onClick={() => setPerfil('nutricionista')}
                >
                  <span className="sd-profile-symbol">✳</span>
                  Nutricionista
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={
              modo === 'login'
                ? entrar
                : modo === 'cadastro'
                  ? cadastrar
                  : recuperarSenha
            }
          >
            {modo === 'cadastro' && (
              <>
                <div className="sd-form-group">
                  <label htmlFor="nome">Nome completo</label>
                  <input
                    id="nome"
                    type="text"
                    placeholder="Digite seu nome completo"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="sd-form-group">
                  <label htmlFor="cpf">CPF</label>
                  <input
                    id="cpf"
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value)}
                    maxLength={14}
                    required
                  />
                </div>

                {perfil === 'nutricionista' && (
                  <div className="sd-form-group">
                    <label htmlFor="crn">
                      Registro profissional (CRN)
                    </label>
                    <input
                      id="crn"
                      type="text"
                      placeholder="Ex.: CRN-3 12345"
                      value={crn}
                      onChange={(e) => setCrn(e.target.value)}
                      required
                    />
                  </div>
                )}

                {perfil === 'paciente' && (
                  <div className="sd-form-group">
                    <label htmlFor="nascimento">
                      Data de nascimento
                    </label>
                    <input
                      id="nascimento"
                      type="date"
                      value={nascimento}
                      onChange={(e) => setNascimento(e.target.value)}
                      required
                    />
                  </div>
                )}
              </>
            )}

            <div className="sd-form-group">
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            {modo !== 'recuperar' && (
              <div className="sd-form-group">
                <label htmlFor="senha">Senha</label>

                <div className="sd-password-field">
                  <input
                    id="senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    placeholder="Digite sua senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    autoComplete={
                      modo === 'cadastro'
                        ? 'new-password'
                        : 'current-password'
                    }
                    minLength={modo === 'cadastro' ? 8 : undefined}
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
            )}

            {modo === 'cadastro' && (
              <div className="sd-form-group">
                <label htmlFor="confirmar">
                  Confirmar senha
                </label>
                <input
                  id="confirmar"
                  type={mostrarSenha ? 'text' : 'password'}
                  placeholder="Confirme sua senha"
                  value={confirmarSenha}
                  onChange={(e) =>
                    setConfirmarSenha(e.target.value)
                  }
                  autoComplete="new-password"
                  required
                />
              </div>
            )}

            {modo === 'login' && (
              <div className="sd-login-extras">
                <span>Acesso seguro</span>

                <button
                  type="button"
                  onClick={() => mudarModo('recuperar')}
                >
                  Esqueci minha senha
                </button>
              </div>
            )}

            {erro && (
              <div className="sd-message sd-error" role="alert">
                {erro}
              </div>
            )}

            {sucesso && (
              <div className="sd-message sd-success" role="status">
                {sucesso}
              </div>
            )}

            <button
              type="submit"
              className="sd-submit-button"
              disabled={carregando}
            >
              {carregando
                ? 'Aguarde...'
                : modo === 'login'
                  ? 'Entrar'
                  : modo === 'cadastro'
                    ? 'Criar minha conta'
                    : 'Enviar instruções'}
            </button>
          </form>

          <div className="sd-form-footer">
            {modo === 'login' && (
              <p>
                Ainda não possui uma conta?
                <button
                  type="button"
                  onClick={() => mudarModo('cadastro')}
                >
                  Cadastre-se gratuitamente
                </button>
              </p>
            )}

            {modo !== 'login' && (
              <button
                type="button"
                onClick={() => mudarModo('login')}
              >
                Já tenho uma conta. Fazer login
              </button>
            )}
          </div>
        </section>

        <footer className="sd-login-footer">
          © 2026 SmartDiet. Plataforma em desenvolvimento.
        </footer>
      </main>
    </div>
  )
}