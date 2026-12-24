import { useState, type FormEvent } from 'react'
import { supabase } from './Lib/supabase'
import './Login.css'

type Perfil = 'paciente' | 'nutricionista'
type Modo = 'login' | 'cadastro' | 'recuperar'

type Sexo =
  | ''
  | 'feminino'
  | 'masculino'
  | 'outro'
  | 'prefiro_nao_informar'

// MASCARA DE CPF

function formatarCPF(valor: string) {
  const numeros = valor.replace(/\D/g, '').slice(0, 11)

  return numeros
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

// VALIDACAO DOS DIGITOS VERIFICADORES DO CPF

function cpfValido(valor: string) {
  const cpf = valor.replace(/\D/g, '')

  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false
  }

  for (let tamanho = 9; tamanho < 11; tamanho++) {
    let soma = 0

    for (let i = 0; i < tamanho; i++) {
      soma += Number(cpf[i]) * (tamanho + 1 - i)
    }

    const resto = (soma * 10) % 11
    const digito = resto === 10 ? 0 : resto

    if (digito !== Number(cpf[tamanho])) {
      return false
    }
  }

  return true
}

// MASCARA DE TELEFONE

function formatarTelefone(valor: string) {
  const numeros = valor.replace(/\D/g, '').slice(0, 11)

  if (numeros.length <= 2) {
    return numeros.length
      ? `(${numeros}`
      : ''
  }

  const ddd = numeros.slice(0, 2)
  const restante = numeros.slice(2)

  if (restante.length <= 4) {
    return `(${ddd}) ${restante}`
  }

  if (numeros.length <= 10) {
    return `(${ddd}) ${restante.slice(0, 4)}-${restante.slice(4)}`
  }

  return `(${ddd}) ${restante.slice(0, 5)}-${restante.slice(5)}`
}

// MASCARA DE CRN
// EXEMPLO: CRN-3/12345.6

function formatarCRN(valor: string) {
  const numeros = valor.replace(/\D/g, '').slice(0, 10)

  if (!numeros) return ''

  const regiao = numeros.slice(0, 1)
  const registro = numeros.slice(1, 9)
  const digito = numeros.slice(9, 10)

  let resultado = `CRN-${regiao}`

  if (registro) {
    resultado += `/${registro}`
  }

  if (digito) {
    resultado += `.${digito}`
  }

  return resultado
}

export default function Login() {

  // CONTROLE DE TELAS

  const [modo, setModo] = useState<Modo>('login')
  const [perfil, setPerfil] = useState<Perfil>('nutricionista')

  // DADOS PESSOAIS

  const [primeiroNome, setPrimeiroNome] = useState('')
  const [sobrenome, setSobrenome] = useState('')
  const [cpf, setCpf] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [telefone, setTelefone] = useState('')
  const [sexo, setSexo] = useState<Sexo>('')

  // DADOS PROFISSIONAIS

  const [crn, setCrn] = useState('')

  // CREDENCIAIS

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')

  // CONTROLES

  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)

  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [cadastroConcluido, setCadastroConcluido] = useState(false)

  // ALTERAR MODO

  function mudarModo(novoModo: Modo) {
    setModo(novoModo)
    setErro('')
    setSucesso('')
    setSenha('')
    setConfirmarSenha('')
    setMostrarSenha(false)
    setCadastroConcluido(false)
  }

  // REDIRECIONAMENTO

  function destinoPorPerfil(tipo: Perfil) {
    return tipo === 'nutricionista'
      ? '/initialpage'
      : '/paciente'
  }

  // LOGIN

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setErro('')
    setSucesso('')
    setCarregando(true)

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: senha
        })

      if (error) throw error

      if (!data.user) {
        throw new Error('Não foi possível identificar sua conta.')
      }

      const { data: cadastro, error: perfilErro } =
        await supabase
          .from('PerfisCadastrados')
          .select('tipo')
          .eq('id', data.user.id)
          .maybeSingle()

      if (perfilErro) {
        console.error('Erro ao consultar perfil:', perfilErro)

        await supabase.auth.signOut()

        throw new Error(
          'Não foi possível consultar seu perfil. Tente novamente.'
        )
      }

      if (!cadastro) {
        await supabase.auth.signOut()

        throw new Error(
          'Seu cadastro existe, mas o perfil ainda não foi configurado.'
        )
      }

      if (
        cadastro.tipo !== 'paciente' &&
        cadastro.tipo !== 'nutricionista'
      ) {
        await supabase.auth.signOut()

        throw new Error('Tipo de usuário inválido.')
      }

      if (cadastro.tipo !== perfil) {
        await supabase.auth.signOut()

        throw new Error(
          `Esta conta está cadastrada como ${cadastro.tipo}.`
        )
      }

      window.location.replace(
        destinoPorPerfil(cadastro.tipo)
      )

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

  // CADASTRO

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setErro('')
    setSucesso('')

    if (!primeiroNome.trim()) {
      setErro('Informe seu nome.')
      return
    }

    if (!sobrenome.trim()) {
      setErro('Informe seu sobrenome.')
      return
    }

    if (!cpfValido(cpf)) {
      setErro('Informe um CPF válido.')
      return
    }

    if (!nascimento) {
      setErro('Informe sua data de nascimento.')
      return
    }

    const dataNascimento = new Date(`${nascimento}T12:00:00`)

    if (
      Number.isNaN(dataNascimento.getTime()) ||
      dataNascimento > new Date()
    ) {
      setErro('Informe uma data de nascimento válida.')
      return
    }

    const telefoneLimpo = telefone.replace(/\D/g, '')

    if (
      telefoneLimpo.length !== 10 &&
      telefoneLimpo.length !== 11
    ) {
      setErro('Informe um telefone válido com DDD.')
      return
    }

    if (!sexo) {
      setErro('Selecione uma opção no campo sexo.')
      return
    }

    if (
      perfil === 'nutricionista' &&
      crn.replace(/\D/g, '').length < 4
    ) {
      setErro('Informe seu registro profissional CRN.')
      return
    }

    if (senha.length < 8) {
      setErro('A senha precisa ter pelo menos 8 caracteres.')
      return
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas informadas não coincidem.')
      return
    }

    setCarregando(true)

    try {
      const nomeCompleto =
        `${primeiroNome.trim()} ${sobrenome.trim()}`

      const { data, error } =
        await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password: senha,

          options: {
            emailRedirectTo:
              `${window.location.origin}/login`,

            data: {
              nome: nomeCompleto,
              primeiro_nome: primeiroNome.trim(),
              sobrenome: sobrenome.trim(),
              tipo: perfil,
              cpf: cpf.replace(/\D/g, ''),
              nascimento,
              telefone: telefoneLimpo,
              sexo,

              crn:
                perfil === 'nutricionista'
                  ? crn.trim()
                  : null
            }
          }
        })

      if (error) throw error

      if (!data.user) {
        throw new Error(
          'Não foi possível concluir a solicitação de cadastro.'
        )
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

  // RECUPERAR SENHA

  async function recuperarSenha(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    setErro('')
    setSucesso('')
    setCarregando(true)

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase(),
          {
            redirectTo:
              `${window.location.origin}/redefinir-senha`
          }
        )

      if (error) throw error

      setSucesso(
        'Se este e-mail estiver cadastrado, você receberá ' +
        'um link para redefinir sua senha.'
      )

    } catch (error) {
      console.error('Erro de recuperação:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível solicitar a recuperação.'
      )
    } finally {
      setCarregando(false)
    }
  }

  // CONFIRMAÇÃO DE CADASTRO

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

            <h2>Cadastro solicitado!</h2>

            <p className="sd-card-description">
              Recebemos sua solicitação de cadastro na SmartDiet.
            </p>

            <div className="sd-message sd-success">
              Verifique seu e-mail:
              <br />
              <strong>{email}</strong>
            </div>

            <p className="sd-card-description">
              Se a confirmação por e-mail estiver habilitada,
              siga as instruções recebidas para ativar sua conta.
              Depois, faça login na SmartDiet.
            </p>

            <button
              type="button"
              className="sd-submit-button"
              onClick={() => mudarModo('login')}
            >
              Ir para o login
            </button>

          </section>

          <footer className="sd-login-footer">
            © 2026 SmartDiet. Plataforma em desenvolvimento.
          </footer>

        </main>
      </div>
    )
  }

  // TELA PRINCIPAL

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
            Ciência, tecnologia e gestão conectadas
            à sua jornada de saúde.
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

                <div className="sd-name-grid">

                  <div className="sd-form-group">
                    <label htmlFor="primeiroNome">
                      Nome
                    </label>

                    <input
                      id="primeiroNome"
                      type="text"
                      placeholder="Seu nome"
                      value={primeiroNome}
                      onChange={(e) =>
                        setPrimeiroNome(e.target.value)
                      }
                      autoComplete="given-name"
                      required
                    />
                  </div>

                  <div className="sd-form-group">
                    <label htmlFor="sobrenome">
                      Sobrenome
                    </label>

                    <input
                      id="sobrenome"
                      type="text"
                      placeholder="Seu sobrenome"
                      value={sobrenome}
                      onChange={(e) =>
                        setSobrenome(e.target.value)
                      }
                      autoComplete="family-name"
                      required
                    />
                  </div>

                </div>

                <div className="sd-form-group">
                  <label htmlFor="cpf">CPF</label>

                  <input
                    id="cpf"
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={(e) =>
                      setCpf(formatarCPF(e.target.value))
                    }
                    maxLength={14}
                    required
                  />
                </div>

                <div className="sd-form-group">
                  <label htmlFor="nascimento">
                    Data de nascimento
                  </label>

                  <input
                    id="nascimento"
                    type="date"
                    value={nascimento}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) =>
                      setNascimento(e.target.value)
                    }
                    required
                  />
                </div>

                <div className="sd-form-group">
                  <label htmlFor="telefone">
                    Telefone com DDD
                  </label>

                  <input
                    id="telefone"
                    type="tel"
                    inputMode="tel"
                    placeholder="(11) 99999-9999"
                    value={telefone}
                    onChange={(e) =>
                      setTelefone(formatarTelefone(e.target.value))
                    }
                    autoComplete="tel"
                    maxLength={15}
                    required
                  />
                </div>

                <div className="sd-form-group">
                  <label htmlFor="sexo">
                    Sexo
                  </label>

                  <select
                    id="sexo"
                    className="sd-select"
                    value={sexo}
                    onChange={(e) =>
                      setSexo(e.target.value as Sexo)
                    }
                    required
                  >
                    <option value="">
                      Selecione uma opção
                    </option>

                    <option value="feminino">
                      Feminino
                    </option>

                    <option value="masculino">
                      Masculino
                    </option>

                    <option value="outro">
                      Outro
                    </option>

                    <option value="prefiro_nao_informar">
                      Não quero me identificar
                    </option>
                  </select>
                </div>

                {perfil === 'nutricionista' && (
                  <div className="sd-form-group">
                    <label htmlFor="crn">
                      Registro profissional (CRN)
                    </label>

                    <input
                      id="crn"
                      type="text"
                      inputMode="numeric"
                      placeholder="CRN-3/12345.6"
                      value={crn}
                      onChange={(e) =>
                        setCrn(formatarCRN(e.target.value))
                      }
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
                    minLength={
                      modo === 'cadastro' ? 8 : undefined
                    }
                    required
                  />

                  <button
                    type="button"
                    className="sd-show-password"
                    onClick={() =>
                      setMostrarSenha(!mostrarSenha)
                    }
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