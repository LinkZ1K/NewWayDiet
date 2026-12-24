import { useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './Lib/supabase'
import './Iniatialpage.css'


type MenuName =
  | 'consultorio'
  | 'ciencia'
  | 'tecnologia'
  | 'gestao'
  | 'ferramentas'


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


// ICONE DO MERCADO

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
      <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
    </svg>
  )
}


// RECUPERAR NOME E SOBRENOME DO CADASTRO

function obterNomeUsuario(usuario: User | null): string {
  if (!usuario) {
    return 'Usuário'
  }

  const metadata = usuario.user_metadata || {}

  const nome = String(
    metadata.nome ??
    metadata.first_name ??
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

  if (nomeCompleto) {
    return nomeCompleto
  }

  const nomeAlternativo = String(
    metadata.full_name ??
    metadata.name ??
    ''
  ).trim()

  return nomeAlternativo || 'Usuário'
}


// PAGINA INICIAL

function Iniatialpage() {
  const [usuario, setUsuario] = useState<User | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [saindo, setSaindo] = useState(false)
  const [menuAberto, setMenuAberto] = useState<MenuName | null>(null)
  const [aviso, setAviso] = useState('')


  const menuRef = useRef<HTMLElement | null>(null)


  // NOME DO USUARIO AUTENTICADO

  const nomeExibicao = obterNomeUsuario(usuario)

  const inicialUsuario =
    nomeExibicao.charAt(0).toUpperCase() || 'S'


  // VERIFICAR AUTENTICAÇÃO

  useEffect(() => {
    let ativo = true

    async function verificarUsuario() {
      try {
        const { data, error } = await supabase.auth.getUser()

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


  // FECHAR DROPDOWN AO CLICAR FORA

  useEffect(() => {
    function fecharAoClicarFora(event: PointerEvent) {
      const elementoClicado = event.target

      if (
        elementoClicado instanceof Node &&
        menuRef.current &&
        !menuRef.current.contains(elementoClicado)
      ) {
        setMenuAberto(null)
      }
    }

    function fecharComEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuAberto(null)
      }
    }

    document.addEventListener('pointerdown', fecharAoClicarFora)
    document.addEventListener('keydown', fecharComEscape)

    return () => {
      document.removeEventListener('pointerdown', fecharAoClicarFora)
      document.removeEventListener('keydown', fecharComEscape)
    }
  }, [])


  // ENCERRAR SESSÃO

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


  // FUNCIONALIDADES FUTURAS

  function informarEmDesenvolvimento(nome: string) {
    setMenuAberto(null)
    setAviso(`${nome}: funcionalidade em desenvolvimento.`)
  }


  // ABRIR OU FECHAR MENU

  function alternarMenu(menu: MenuName) {
    setAviso('')

    setMenuAberto((atual) =>
      atual === menu ? null : menu
    )
  }


  if (carregando) {
    return (
      <div className="initial-loading">
        Verificando acesso à SmartDiet...
      </div>
    )
  }


  return (
    <div className="initial-page">


      {/* CABEÇALHO */}

      <header className="initial-header">
        <div className="initial-nav">


          {/* LOGOTIPO */}

          <a
            href="/initialpage"
            className="initial-logo"
            onClick={() => setMenuAberto(null)}
          >
            <span className="initial-logo-symbol">✳</span>
            Smart<span className="initial-logo-accent">Diet</span>
          </a>


          {/* MENU PRINCIPAL */}

          <nav
            ref={menuRef}
            className="initial-menu"
            aria-label="Menu principal"
          >

            {(Object.keys(menus) as MenuName[]).map((menu) => (

              <div
                className="initial-menu-item"
                key={menu}
              >

                <button
                  type="button"
                  aria-expanded={menuAberto === menu}
                  aria-haspopup="true"
                  onClick={() => alternarMenu(menu)}
                >
                  {menuLabels[menu]}

                  <span className="initial-chevron">
                    ⌄
                  </span>
                </button>

                {menuAberto === menu && (

                  <div className="initial-dropdown">

                    {menus[menu].map((item) => (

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

            ))}


            {/* MERCADO */}

            <button
              type="button"
              className="initial-market-button"
              onClick={() =>
                informarEmDesenvolvimento('Mercado SmartDiet')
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


      {/* CONTEÚDO PRINCIPAL */}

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

            <h1>Bem-vindo à SmartDiet</h1>

            {/* NOME DO USUARIO CADASTRADO */}

            <p className="initial-user-email">
              {nomeExibicao}
            </p>

            <p>
              Seu espaço para conectar ciência,
              tecnologia e gestão profissional.
            </p>

          </div>

          <span className="initial-welcome-badge">
            Plataforma em desenvolvimento
          </span>

        </section>


        {/* INDICADORES */}

        <section className="initial-stats">

          <div className="initial-stat-card">
            <span>Pacientes cadastrados</span>
            <strong>0</strong>
            <p>Seu consultório começa aqui.</p>
          </div>

          <div className="initial-stat-card">
            <span>Atendimentos agendados</span>
            <strong>0</strong>
            <p>Nenhum atendimento registrado.</p>
          </div>

          <div className="initial-stat-card">
            <span>Tarefas pendentes</span>
            <strong>0</strong>
            <p>Nenhuma tarefa registrada.</p>
          </div>

          <div className="initial-stat-card">
            <span>Indicadores disponíveis</span>
            <strong>0</strong>
            <p>Integrações em desenvolvimento.</p>
          </div>

        </section>


        {/* PACIENTES E PLANNER */}

        <section className="initial-grid">

          <article className="initial-card">

            <div className="initial-card-heading">
              <h2>Seus pacientes</h2>
              <span>Consultório</span>
            </div>

            <div className="initial-empty">

              <div className="initial-empty-icon">
                ◎
              </div>

              <h3>Organize seus pacientes</h3>

              <p>
                Em breve você poderá cadastrar pacientes,
                acompanhar informações e organizar atendimentos.
              </p>

              <button type="button" disabled>
                Adicionar paciente
              </button>

            </div>

          </article>


          <article className="initial-card">

            <div className="initial-card-heading">
              <h2>Seu planner</h2>
              <span>Organização</span>
            </div>

            <div className="initial-empty">

              <div className="initial-empty-icon">
                ▦
              </div>

              <h3>Planeje sua rotina</h3>

              <p>
                Organize compromissos, tarefas e atividades
                do consultório em um único ambiente.
              </p>

              <button type="button" disabled>
                Adicionar tarefa
              </button>

            </div>

          </article>

        </section>


        {/* CIÊNCIA E FINANCEIRO */}

        <section className="initial-grid">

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
                Explore futuramente publicações científicas,
                referências e ferramentas de inteligência artificial.
              </p>

              <button type="button" disabled>
                Explorar biblioteca
              </button>

            </div>

          </article>


          <article className="initial-card">

            <div className="initial-card-heading">
              <h2>Gestão financeira</h2>
              <span>Consultório</span>
            </div>

            <div className="initial-empty">

              <div className="initial-empty-icon">
                ▤
              </div>

              <h3>Mais controle financeiro</h3>

              <p>
                Acompanhe futuramente receitas financeiras,
                despesas, indicadores e emissão de notas fiscais.
              </p>

              <button type="button" disabled>
                Acessar financeiro
              </button>

            </div>

          </article>

        </section>

      </main>


      {/* RODAPÉ */}

      <footer className="initial-footer">
        © {new Date().getFullYear()} SmartDiet.
        Ciência, tecnologia e gestão.
      </footer>

    </div>
  )
}


export default Iniatialpage