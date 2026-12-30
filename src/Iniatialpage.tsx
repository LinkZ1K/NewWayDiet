import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState
} from 'react'

import type { User } from '@supabase/supabase-js'

import {
  Sun,
  Gift,
  CircleHelp,
  UserRound
} from 'lucide-react'

import { supabase } from './Lib/supabase'
import Indicadores from './components/dashboard/Indicadores'

import './Iniatialpage.css'

// ==========================================
// COMPONENTES COM CARREGAMENTO DINAMICO
// ==========================================

const CadastroPaciente = lazy(
  () => import('./components/pacientes/CadastroPaciente')
)

const CalendarioPlanner = lazy(
  () => import('./components/dashboard/CalendarioPlanner')
)

const ListaPacientes = lazy(
  () => import('./components/pacientes/ListaPacientes')
)

const CriarAtividade = lazy(
  () => import('./components/dashboard/CriarAtividade')
)

const MinhasAtividades = lazy(
  () => import('./components/dashboard/MinhasAtividades')
)

// ==========================================
// COMPONENTE DE CARREGAMENTO
// ==========================================

function CarregamentoSecao({
  mensagem
}: {
  mensagem: string
}) {
  return (
    <div
      className="initial-section-loading"
      role="status"
    >
      <span
        className="initial-loading-spinner"
        aria-hidden="true"
      />
      <p>{mensagem}</p>
    </div>
  )
}

// ==========================================
// TIPOS DO MENU
// ==========================================

type MenuDropdown = 'pacientes' | 'conhecimento'

// ==========================================
// SUBTOPICOS
// ==========================================

const menuPacientes = [
  'Pacientes',
  'Agendamentos',
  'Anamnese',
  'Pré-consulta',
  'Avaliações',
  'Planejamento nutricional'
]

const menuConhecimento = [
  'Biblioteca científica',
  'Inteligência artificial',
  'Pesquisa científica',
  'Publicações',
  'Cursos e atualização'
]

// ==========================================
// ICONE DO MERCADO
// ==========================================

function CartIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
    </svg>
  )
}

// ==========================================
// IDENTIFICACAO DO USUARIO
// ==========================================

function obterNomeUsuario(
  usuario: User | null
): string {
  if (!usuario) return 'Usuário'

  const metadata = usuario.user_metadata || {}

  const nome = String(
    metadata.primeiro_nome ??
    metadata.first_name ??
    metadata.nome ??
    ''
  ).trim()

  const sobrenome = String(
    metadata.sobrenome ??
    metadata.last_name ??
    ''
  ).trim()

  const nomeCompleto = [nome, sobrenome]
    .filter(Boolean)
    .join(' ')

  if (nomeCompleto) return nomeCompleto

  return String(
    metadata.full_name ??
    metadata.name ??
    'Usuário'
  ).trim() || 'Usuário'
}

// ==========================================
// PAGINA INICIAL SMARTDIET
// ==========================================

export default function Iniatialpage() {

  // ========================================
  // AUTENTICACAO
  // ========================================

  const [usuario, setUsuario] =
    useState<User | null>(null)

  const [carregando, setCarregando] =
    useState(true)

  const [saindo, setSaindo] =
    useState(false)

  // ========================================
  // MENU
  // ========================================

  const [menuAberto, setMenuAberto] =
    useState<MenuDropdown | null>(null)

  const menuRef = useRef<HTMLElement | null>(null)

  // ========================================
  // AVISOS
  // ========================================

  const [aviso, setAviso] = useState('')

  // ========================================
  // MODAIS
  // ========================================

  const [
    cadastroPacienteAberto,
    setCadastroPacienteAberto
  ] = useState(false)

  const [
    criarAtividadeAberto,
    setCriarAtividadeAberto
  ] = useState(false)

  // ========================================
  // ATUALIZACAO DOS COMPONENTES
  // ========================================

  const [
    atualizacaoIndicadores,
    setAtualizacaoIndicadores
  ] = useState(0)

  // ========================================
  // DADOS DO USUARIO
  // ========================================

  const nomeExibicao = obterNomeUsuario(usuario)

  // ========================================
  // VERIFICAR AUTENTICACAO
  // ========================================

  useEffect(() => {
    let ativo = true

    async function verificarUsuario() {
      try {
        const { data, error } =
          await supabase.auth.getUser()

        if (!ativo) return

        if (error || !data.user) {
          window.location.replace('/login')
          return
        }

        setUsuario(data.user)

      } catch {
        if (ativo) {
          window.location.replace('/login')
        }

      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    void verificarUsuario()

    return () => {
      ativo = false
    }
  }, [])

  // ========================================
  // FECHAR NOTIFICACOES APOS 7 SEGUNDOS
  // ========================================

  useEffect(() => {
    if (!aviso) return

    const temporizador = window.setTimeout(() => {
      setAviso('')
    }, 7000)

    return () => {
      window.clearTimeout(temporizador)
    }
  }, [aviso])

  // ========================================
  // FECHAR DROPDOWNS
  // ========================================

  useEffect(() => {
    function fecharAoClicarFora(event: PointerEvent) {
      const elemento = event.target

      if (
        elemento instanceof Node &&
        menuRef.current &&
        !menuRef.current.contains(elemento)
      ) {
        setMenuAberto(null)
      }
    }

    function fecharComEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuAberto(null)
      }
    }

    document.addEventListener(
      'pointerdown',
      fecharAoClicarFora
    )

    document.addEventListener(
      'keydown',
      fecharComEscape
    )

    return () => {
      document.removeEventListener(
        'pointerdown',
        fecharAoClicarFora
      )

      document.removeEventListener(
        'keydown',
        fecharComEscape
      )
    }
  }, [])

  // ========================================
  // CONVIDAR OUTROS PROFISSIONAIS
  // ========================================

  async function convidarProfissional() {
    const linkConvite =
      `${window.location.origin}/cadastro`

    setMenuAberto(null)

    try {
      await navigator.clipboard.writeText(linkConvite)

      setAviso(
        'Link de convite copiado! Compartilhe com outros profissionais.'
      )
    } catch {
      window.prompt(
        'Copie o link para convidar um profissional:',
        linkConvite
      )
    }
  }

  // ========================================
  // ENCERRAR SESSAO
  // ========================================

  async function sair() {
    setSaindo(true)
    setAviso('')
    setMenuAberto(null)

    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        setAviso(
          'Não foi possível encerrar a sessão. Tente novamente.'
        )
        setSaindo(false)
        return
      }

      window.location.replace('/login')

    } catch {
      setAviso('Erro de conexão ao encerrar a sessão.')
      setSaindo(false)
    }
  }

  // ========================================
  // ABRIR OU FECHAR MENU
  // ========================================

  function alternarMenu(menu: MenuDropdown) {
    setAviso('')

    setMenuAberto(atual =>
      atual === menu ? null : menu
    )
  }

  // ========================================
  // FUNCIONALIDADES FUTURAS
  // ========================================

  function informarEmDesenvolvimento(nome: string) {
    setMenuAberto(null)

    setAviso(
      `${nome}: funcionalidade em desenvolvimento.`
    )
  }

  // ========================================
  // NAVEGACAO ENTRE SECOES
  // ========================================

  function navegarParaSecao(id: string) {
    setMenuAberto(null)
    setAviso('')

    const elemento = document.getElementById(id)

    elemento?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  // ========================================
  // ABRIR CADASTRO DE PACIENTE
  // ========================================

  function abrirCadastroPaciente() {
    setAviso('')
    setMenuAberto(null)
    setCadastroPacienteAberto(true)
  }

  // ========================================
  // ABRIR CRIACAO DE ATIVIDADE
  // ========================================

  function abrirCriarAtividade() {
    setAviso('')
    setMenuAberto(null)
    setCriarAtividadeAberto(true)
  }

  // ========================================
  // ATUALIZAR DASHBOARD
  // ========================================

  function atualizarDashboard() {
    setAtualizacaoIndicadores(valor => valor + 1)
  }

  // ========================================
  // PACIENTE CADASTRADO
  // ========================================

  function pacienteCadastrado() {
    atualizarDashboard()
    setAviso('Paciente cadastrado com sucesso!')
  }

  // ========================================
  // PACIENTE ATUALIZADO
  // ========================================

  function pacienteAtualizado() {
    atualizarDashboard()

    setAviso(
      'Dados do paciente atualizados com sucesso!'
    )
  }

  // ========================================
  // ATIVIDADE CADASTRADA
  // ========================================

  function atividadeCadastrada() {
    atualizarDashboard()

    setAviso(
      'Atividade cadastrada com sucesso! Confira seu planner.'
    )
  }

  // ========================================
  // CARREGAMENTO INICIAL
  // ========================================

  if (carregando) {
    return (
      <div className="initial-loading">
        Verificando acesso à SmartDiet...
      </div>
    )
  }

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <div className="initial-page">

      {/* ==================================
          CABECALHO
          ================================== */}

      <header className="initial-header">
        <div className="initial-nav">

          {/* LOGOTIPO */}

          <a
            href="/initialpage"
            className="initial-logo"
            onClick={() => setMenuAberto(null)}
          >
            <span className="initial-logo-symbol">
              ✳
            </span>

            Smart

            <span className="initial-logo-accent">
              Diet
            </span>
          </a>

          {/* ==================================
              MENU PRINCIPAL
              ================================== */}

          <nav
            ref={menuRef}
            className="initial-menu"
            aria-label="Menu principal"
          >

            {/* GESTAO DE PACIENTES */}

            <div className="initial-menu-item">
              <button
                type="button"
                aria-expanded={menuAberto === 'pacientes'}
                aria-haspopup="true"
                onClick={() => alternarMenu('pacientes')}
              >
                Gestão de Pacientes
                <span className="initial-chevron">⌄</span>
              </button>

              {menuAberto === 'pacientes' && (
                <div className="initial-dropdown">

                  {menuPacientes.map(item => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => {
                        if (item === 'Pacientes') {
                          navegarParaSecao('secao-pacientes')
                        } else if (item === 'Agendamentos') {
                          navegarParaSecao('secao-calendario')
                        } else {
                          informarEmDesenvolvimento(item)
                        }
                      }}
                    >
                      {item}
                    </button>
                  ))}

                </div>
              )}
            </div>

            {/* MINHAS FINANCAS */}

            <div className="initial-menu-item">
              <button
                type="button"
                onClick={() => {
                  setMenuAberto(null)
                  window.location.assign('/financas')
                }}
              >
                Minhas Finanças
              </button>
            </div>

            {/* COMUNIDADE */}

            <div className="initial-menu-item">
              <button
                type="button"
                onClick={() =>
                  informarEmDesenvolvimento('Comunidade')
                }
              >
                Comunidade
              </button>
            </div>

            {/* CONHECIMENTO CIENTIFICO */}

            <div className="initial-menu-item">
              <button
                type="button"
                aria-expanded={
                  menuAberto === 'conhecimento'
                }
                aria-haspopup="true"
                onClick={() =>
                  alternarMenu('conhecimento')
                }
              >
                Conhecimento Científico
                <span className="initial-chevron">⌄</span>
              </button>

              {menuAberto === 'conhecimento' && (
                <div className="initial-dropdown">

                  {menuConhecimento.map(item => (
                    <button
                      type="button"
                      key={item}
                      onClick={() =>
                        informarEmDesenvolvimento(item)
                      }
                    >
                      {item}
                    </button>
                  ))}

                </div>
              )}
            </div>

            {/* FERRAMENTAS */}

            <div className="initial-menu-item">
              <button
                type="button"
                onClick={() =>
                  navegarParaSecao('secao-atividades')
                }
              >
                Ferramentas
              </button>
            </div>

            {/* INDICADORES */}

            <div className="initial-menu-item">
              <button
                type="button"
                onClick={() =>
                  navegarParaSecao('secao-indicadores')
                }
              >
                Indicadores
              </button>
            </div>

            {/* MERCADO - SOMENTE ICONE */}

            <button
              type="button"
              className="initial-market-button"
              onClick={() =>
                informarEmDesenvolvimento(
                  'Mercado SmartDiet'
                )
              }
              title="Mercado SmartDiet"
              aria-label="Mercado SmartDiet"
            >
              <CartIcon />
            </button>

          </nav>

          {/* ==================================
              ACOES DO PERFIL
              ================================== */}

          <div className="initial-profile">

            {/* TEMA CLARO E ESCURO */}

            <button
              type="button"
              className="initial-icon-button"
              title="Alterar tema"
              aria-label="Alterar tema"
              onClick={() =>
                informarEmDesenvolvimento('Tema claro e escuro')
              }
            >
              <Sun size={25} strokeWidth={2} />
            </button>

            {/* CONVIDAR PROFISSIONAIS */}

            <button
              type="button"
              className="initial-icon-button initial-invite-button"
              onClick={convidarProfissional}
              title="Convidar profissionais"
              aria-label="Convidar profissionais"
            >
              <Gift size={25} strokeWidth={2} />
            </button>

            {/* CENTRAL DE AJUDA */}

            <button
              type="button"
              className="initial-icon-button"
              title="Central de ajuda"
              aria-label="Central de ajuda"
              onClick={() =>
                informarEmDesenvolvimento('Central de ajuda')
              }
            >
              <CircleHelp size={25} strokeWidth={2} />
            </button>

            {/* PERFIL DO USUARIO */}

            <button
              type="button"
              className="initial-icon-button initial-profile-button"
              title={nomeExibicao}
              aria-label={`Perfil de ${nomeExibicao}`}
              onClick={() =>
                informarEmDesenvolvimento('Meu perfil')
              }
            >
              <UserRound size={25} strokeWidth={2} />
            </button>

            {/* ENCERRAR SESSAO */}

            <button
              type="button"
              className="initial-logout"
              onClick={sair}
              disabled={saindo}
            >
              {saindo ? 'Saindo...' : 'Sair'}
            </button>

          </div>

        </div>
      </header>

      {/* ==================================
          CONTEUDO PRINCIPAL
          ================================== */}

      <main className="initial-content">

        {/* AVISOS */}

        {aviso && (
          <div className="initial-alert" role="status">
            <span>{aviso}</span>

            <button
              type="button"
              onClick={() => setAviso('')}
              aria-label="Fechar aviso"
            >
              ×
            </button>
          </div>
        )}

        {/* ==================================
            BOAS-VINDAS
            ================================== */}

        <section className="initial-welcome">

          <div>
            <span className="initial-eyebrow">
              ÁREA DO PROFISSIONAL
            </span>

            <h1>Bem-vindo à SmartDiet</h1>

            <p className="initial-user-email">
              {nomeExibicao}
            </p>

            <p>
              Seu espaço para conectar ciência,
              tecnologia e gestão profissional.
            </p>
          </div>

          {/* ACOES DO PROFISSIONAL */}

          <div className="initial-welcome-actions">

            <button
              type="button"
              className="initial-add-patient-button"
              onClick={abrirCadastroPaciente}
            >
              + Adicionar paciente
            </button>

            <button
              type="button"
              className="initial-create-activity-button"
              onClick={abrirCriarAtividade}
            >
              + Criar atividade
            </button>

          </div>

        </section>

        {/* ==================================
            INDICADORES
            ================================== */}

        <section
          id="secao-indicadores"
          className="initial-indicators-section"
          aria-label="Indicadores do consultório"
        >
          <Indicadores
            atualizacao={atualizacaoIndicadores}
          />
        </section>

        {/* ==================================
            CALENDARIO
            ================================== */}

        <section
          id="secao-calendario"
          className="initial-calendar-section"
          aria-label="Calendário mensal de atendimentos e atividades"
        >
          <Suspense
            fallback={
              <CarregamentoSecao
                mensagem="Preparando calendário..."
              />
            }
          >
            <CalendarioPlanner
              atualizacao={atualizacaoIndicadores}
            />
          </Suspense>
        </section>

        {/* ==================================
            LISTA DE PACIENTES
            ================================== */}

        <section
          id="secao-pacientes"
          className="initial-patients-section"
          aria-label="Lista de pacientes"
        >

          {/* BOTAO DE CADASTRO */}

          <div className="initial-patients-actions">

            <button
              type="button"
              className="initial-patients-register-button"
              onClick={abrirCadastroPaciente}
            >
              + Cadastrar paciente
            </button>

          </div>

          {/* LISTA DE PACIENTES */}

          <Suspense
            fallback={
              <CarregamentoSecao
                mensagem="Preparando lista de pacientes..."
              />
            }
          >
            <ListaPacientes
              atualizacao={atualizacaoIndicadores}
              aoAtualizar={pacienteAtualizado}
            />
          </Suspense>

        </section>

        {/* ==================================
            MINHAS ATIVIDADES
            ================================== */}

        <section
          id="secao-atividades"
          className="initial-activities-section"
          aria-label="Atividades profissionais cadastradas"
        >
          <Suspense
            fallback={
              <CarregamentoSecao
                mensagem="Preparando suas atividades..."
              />
            }
          >
            <MinhasAtividades
              atualizacao={atualizacaoIndicadores}
              aoCriarAtividade={abrirCriarAtividade}
            />
          </Suspense>
        </section>

        {/* ==================================
            CONHECIMENTO CIENTIFICO
            ================================== */}

        <section
          className="initial-grid initial-science-section"
          aria-label="Conhecimento científico"
        >
          <article className="initial-card">

            <div className="initial-card-heading">
              <h2>Conhecimento Científico</h2>
              <span>Conhecimento</span>
            </div>

            <div className="initial-empty">

              <div className="initial-empty-icon">
                ⌕
              </div>

              <h3>
                Conhecimento conectado à prática
              </h3>

              <p>
                Explore futuramente publicações
                científicas, referências e
                ferramentas de inteligência artificial
                baseadas em evidências científicas.
              </p>

              <button type="button" disabled>
                Explorar biblioteca
              </button>

            </div>

          </article>
        </section>

      </main>

      {/* ==================================
          RODAPE
          ================================== */}

      <footer className="initial-footer">
        © {new Date().getFullYear()} SmartDiet.
        Ciência, tecnologia e gestão.
      </footer>

      {/* ==================================
          CADASTRO DE PACIENTES
          ================================== */}

      {cadastroPacienteAberto && (
        <Suspense
          fallback={
            <CarregamentoSecao
              mensagem="Preparando cadastro..."
            />
          }
        >
          <CadastroPaciente
            aberto={cadastroPacienteAberto}
            aoFechar={() =>
              setCadastroPacienteAberto(false)
            }
            aoCadastrar={pacienteCadastrado}
          />
        </Suspense>
      )}

      {/* ==================================
          CRIACAO DE ATIVIDADES
          ================================== */}

      {criarAtividadeAberto && (
        <Suspense
          fallback={
            <CarregamentoSecao
              mensagem="Preparando atividades..."
            />
          }
        >
          <CriarAtividade
            aberto={criarAtividadeAberto}
            aoFechar={() =>
              setCriarAtividadeAberto(false)
            }
            aoCadastrar={atividadeCadastrada}
          />
        </Suspense>
      )}

    </div>
  )
}