import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState
} from 'react'

import type { User } from '@supabase/supabase-js'

import { supabase } from './Lib/supabase'

import Indicadores from './components/dashboard/Indicadores'

import './Iniatialpage.css'

// ==========================================
// CARREGAMENTO DINAMICO DOS COMPONENTES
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
      <span className="initial-loading-spinner" />

      <p>{mensagem}</p>
    </div>
  )
}

// ==========================================
// TIPOS DOS MENUS
// ==========================================

type MenuName =
  | 'consultorio'
  | 'ciencia'
  | 'tecnologia'
  | 'gestao'
  | 'ferramentas'

// ==========================================
// CONFIGURACAO DOS MENUS
// ==========================================

const menus: Record<MenuName, string[]> = {
  consultorio: [
    'Pacientes',
    'Agendamentos',
    'Anamnese',
    'Pré-consulta',
    'Avaliações',
    'Planejamento nutricional'
  ],

  ciencia: [
    'Biblioteca científica',
    'Inteligência artificial',
    'Pesquisa científica',
    'Publicações',
    'Cursos e atualização'
  ],

  tecnologia: [
    'Wearables',
    'Metas nutricionais',
    'Indicadores de saúde',
    'Monitoramento'
  ],

  gestao: [
    'Financeiro',
    'Notas fiscais',
    'Relatórios',
    'Gestão do consultório'
  ],

  ferramentas: [
    'Meu Planner',
    'Questionários',
    'Materiais educativos',
    'Comunicação visual',
    'Configurações'
  ]
}

const menuLabels: Record<MenuName, string> = {
  consultorio: 'Consultório',
  ciencia: 'Ciência',
  tecnologia: 'Tecnologia',
  gestao: 'Gestão',
  ferramentas: 'Ferramentas'
}

// ==========================================
// ICONE DO MERCADO
// ==========================================

function CartIcon() {
  return (
    <svg
      width="15"
      height="15"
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

      <path
        d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"
      />
    </svg>
  )
}

// ==========================================
// IDENTIFICACAO DO USUARIO
// ==========================================

function obterNomeUsuario(
  usuario: User | null
): string {
  if (!usuario) {
    return 'Usuário'
  }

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

  const nomeCompleto = [
    nome,
    sobrenome
  ]
    .filter(Boolean)
    .join(' ')

  if (nomeCompleto) {
    return nomeCompleto
  }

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
  // MENUS
  // ========================================

  const [menuAberto, setMenuAberto] =
    useState<MenuName | null>(null)

  const menuRef =
    useRef<HTMLElement | null>(null)

  // ========================================
  // AVISOS
  // ========================================

  const [aviso, setAviso] =
    useState('')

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

  const nomeExibicao =
    obterNomeUsuario(usuario)

  const inicialUsuario =
    nomeExibicao.charAt(0).toUpperCase() || 'S'

  // ========================================
  // VERIFICAR AUTENTICACAO
  // ========================================

  useEffect(() => {
    let ativo = true

    async function verificarUsuario() {
      try {
        const {
          data,
          error
        } = await supabase.auth.getUser()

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
  // FECHAR MENUS AO CLICAR FORA
  // ========================================

  useEffect(() => {

    function fecharAoClicarFora(
      event: PointerEvent
    ) {
      const elementoClicado = event.target

      if (
        elementoClicado instanceof Node &&
        menuRef.current &&
        !menuRef.current.contains(elementoClicado)
      ) {
        setMenuAberto(null)
      }
    }

    function fecharComEscape(
      event: KeyboardEvent
    ) {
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
  // ENCERRAR SESSAO
  // ========================================

  async function sair() {
    setSaindo(true)
    setAviso('')
    setMenuAberto(null)

    try {
      const { error } =
        await supabase.auth.signOut()

      if (error) {
        setAviso(
          'Não foi possível encerrar a sessão. Tente novamente.'
        )

        setSaindo(false)
        return
      }

      window.location.replace('/login')

    } catch {
      setAviso(
        'Erro de conexão ao encerrar a sessão.'
      )

      setSaindo(false)
    }
  }

  // ========================================
  // FUNCIONALIDADES EM DESENVOLVIMENTO
  // ========================================

  function informarEmDesenvolvimento(
    nome: string
  ) {
    setMenuAberto(null)

    setAviso(
      `${nome}: funcionalidade em desenvolvimento.`
    )
  }

  // ========================================
  // ABRIR OU FECHAR MENU
  // ========================================

  function alternarMenu(
    menu: MenuName
  ) {
    setAviso('')

    setMenuAberto(atual =>
      atual === menu ? null : menu
    )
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
  // PACIENTE CADASTRADO
  // ========================================

  function pacienteCadastrado() {

    setAtualizacaoIndicadores(
      valor => valor + 1
    )

    setAviso(
      'Paciente cadastrado com sucesso!'
    )
  }

  // ========================================
  // ATIVIDADE CADASTRADA
  // ========================================

  function atividadeCadastrada() {

    // Atualizar os componentes que dependem
    // do contador, incluindo o planner.

    setAtualizacaoIndicadores(
      valor => valor + 1
    )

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

      {/* CABECALHO */}

      <header className="initial-header">
        <div className="initial-nav">

          {/* LOGOTIPO */}

          <a
            href="/initialpage"
            className="initial-logo"
            onClick={() =>
              setMenuAberto(null)
            }
          >
            <span className="initial-logo-symbol">
              ✳
            </span>

            Smart

            <span className="initial-logo-accent">
              Diet
            </span>
          </a>

          {/* MENU PRINCIPAL */}

          <nav
            ref={menuRef}
            className="initial-menu"
            aria-label="Menu principal"
          >

            {(
              Object.keys(menus) as MenuName[]
            ).map(menu => (

              <div
                className="initial-menu-item"
                key={menu}
              >

                <button
                  type="button"
                  aria-expanded={
                    menuAberto === menu
                  }
                  aria-haspopup="true"
                  onClick={() =>
                    alternarMenu(menu)
                  }
                >
                  {menuLabels[menu]}

                  <span className="initial-chevron">
                    ⌄
                  </span>
                </button>

                {menuAberto === menu && (

                  <div className="initial-dropdown">

                    {menus[menu].map(item => (

                      <button
                        type="button"
                        key={item}
                        onClick={() => {

                          if (
                            menu === 'consultorio' &&
                            item === 'Pacientes'
                          ) {
                            abrirCadastroPaciente()

                          } else if (
                            menu === 'ferramentas' &&
                            item === 'Meu Planner'
                          ) {
                            abrirCriarAtividade()

                          } else {
                            informarEmDesenvolvimento(
                              item
                            )
                          }

                        }}
                      >
                        {item}
                      </button>

                    ))}

                  </div>
                )}

              </div>
            ))}

            {/* MERCADO */}

            <button
              type="button"
              className="initial-market-button"
              onClick={() =>
                informarEmDesenvolvimento(
                  'Mercado SmartDiet'
                )
              }
              aria-label="Mercado SmartDiet"
            >
              <CartIcon />

              <span>Mercado</span>
            </button>

          </nav>

          {/* PERFIL */}

          <div className="initial-profile">

            <span
              className="initial-avatar"
              title={nomeExibicao}
              aria-label={`Usuário: ${nomeExibicao}`}
            >
              {inicialUsuario}
            </span>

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

      {/* CONTEUDO PRINCIPAL */}

      <main className="initial-content">

        {/* AVISOS */}

        {aviso && (
          <div
            className="initial-alert"
            role="status"
          >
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

        {/* BOAS-VINDAS */}

        <section className="initial-welcome">

          <div>
            <span className="initial-eyebrow">
              ÁREA DO PROFISSIONAL
            </span>

            <h1>
              Bem-vindo à SmartDiet
            </h1>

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

        {/* INDICADORES */}

        <Indicadores
          atualizacao={atualizacaoIndicadores}
        />

        {/* CALENDARIO */}

        <section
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

        {/* LISTA DE PACIENTES */}

        <section
          className="initial-patients-section"
          aria-label="Lista de pacientes"
        >
          <Suspense
            fallback={
              <CarregamentoSecao
                mensagem="Preparando lista de pacientes..."
              />
            }
          >
            <ListaPacientes
              atualizacao={atualizacaoIndicadores}
            />
          </Suspense>
        </section>
        {/* MINHAS ATIVIDADES */}

        <section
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
        {/* CIENCIA E FINANCEIRO */}

        <section className="initial-grid">

          {/* CIENCIA */}

          <article className="initial-card">

            <div className="initial-card-heading">
              <h2>Ciência e pesquisa</h2>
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
                ferramentas de inteligência artificial.
              </p>

              <button
                type="button"
                disabled
              >
                Explorar biblioteca
              </button>
            </div>

          </article>

          {/* FINANCEIRO */}

          <article className="initial-card">

            <div className="initial-card-heading">
              <h2>Gestão financeira</h2>
              <span>Consultório</span>
            </div>

            <div className="initial-empty">
              <div className="initial-empty-icon">
                ▤
              </div>

              <h3>
                Mais controle financeiro
              </h3>

              <p>
                Acompanhe receitas, despesas,
                indicadores financeiros e,
                futuramente, emissão de notas fiscais.
              </p>

              <button
                type="button"
                disabled
              >
                Acessar financeiro
              </button>
            </div>

          </article>

        </section>

      </main>

      {/* RODAPE */}

      <footer className="initial-footer">
        © {new Date().getFullYear()} SmartDiet.
        Ciência, tecnologia e gestão.
      </footer>

      {/* MODAL DE CADASTRO DE PACIENTES */}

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

      {/* MODAL DE CRIACAO DE ATIVIDADES */}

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