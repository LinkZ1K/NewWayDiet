import {
  lazy,
  Suspense,
  useEffect,
  useState
} from 'react'

import { supabase } from '../../Lib/supabase'

import './ListaPacientes.css'

// ==========================================
// FORMULARIO DE EDICAO
// ==========================================

const CadastroPaciente = lazy(
  () => import('./CadastroPaciente')
)

// ==========================================
// TIPOS
// ==========================================

type Paciente = {
  id: string
  profissional_id: string
  nome_completo: string
  apelido: string | null
  data_nascimento: string | null
  telefone: string | null
  email: string | null
  tags: string[] | null
  ativo: boolean
}

type Props = {
  atualizacao?: number
  aoAtualizar?: () => void
}

type FiltroStatus =
  | 'todos'
  | 'ativos'
  | 'inativos'

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function ListaPacientes({
  atualizacao = 0,
  aoAtualizar
}: Props) {

  // ========================================
  // ESTADOS
  // ========================================

  const [pacientes, setPacientes] =
    useState<Paciente[]>([])

  const [pesquisa, setPesquisa] =
    useState('')

  const [filtroStatus, setFiltroStatus] =
    useState<FiltroStatus>('todos')

  const [carregando, setCarregando] =
    useState(true)

  const [erro, setErro] =
    useState('')

  const [pacienteEditando, setPacienteEditando] =
    useState<Paciente | null>(null)

  const [atualizacaoLocal, setAtualizacaoLocal] =
    useState(0)

  // ========================================
  // CARREGAR PACIENTES
  // ========================================

  useEffect(() => {
    let ativo = true

    async function carregarPacientes() {
      setCarregando(true)
      setErro('')

      try {

        const {
          data: auth,
          error: erroAuth
        } = await supabase.auth.getUser()

        if (erroAuth || !auth.user) {
          throw new Error(
            'Sessão expirada. Faça login novamente.'
          )
        }

        const todos: Paciente[] = []

        const tamanhoPagina = 500

        let pagina = 0

        while (ativo) {

          const inicio =
            pagina * tamanhoPagina

          const {
            data,
            error
          } = await supabase
            .from('pacientes')
            .select(`
              id,
              profissional_id,
              nome_completo,
              apelido,
              data_nascimento,
              telefone,
              email,
              tags,
              ativo
            `)
            .eq(
              'profissional_id',
              auth.user.id
            )
            .order(
              'nome_completo',
              { ascending: true }
            )
            .order(
              'id',
              { ascending: true }
            )
            .range(
              inicio,
              inicio + tamanhoPagina - 1
            )

          if (error) {
            throw new Error(error.message)
          }

          const lote =
            (data ?? []) as Paciente[]

          todos.push(...lote)

          if (
            lote.length < tamanhoPagina
          ) {
            break
          }

          pagina++
        }

        if (!ativo) return

        setPacientes(todos)

      } catch (error) {

        if (!ativo) return

        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os pacientes.'
        )

      } finally {

        if (ativo) {
          setCarregando(false)
        }
      }
    }

    void carregarPacientes()

    return () => {
      ativo = false
    }

  }, [
    atualizacao,
    atualizacaoLocal
  ])

  // ========================================
  // FILTRAR PACIENTES
  // ========================================

  const termo = pesquisa
    .trim()
    .toLocaleLowerCase('pt-BR')

  const pacientesFiltrados =
    pacientes.filter(paciente => {

      const nome =
        paciente.nome_completo
          .toLocaleLowerCase('pt-BR')

      const apelido =
        (paciente.apelido ?? '')
          .toLocaleLowerCase('pt-BR')

      // PESQUISA POR NOME OU APELIDO

      const correspondePesquisa =
        nome.includes(termo) ||
        apelido.includes(termo)

      // FILTRO DE STATUS

      const correspondeStatus =
        filtroStatus === 'todos' ||
        (
          filtroStatus === 'ativos' &&
          paciente.ativo
        ) ||
        (
          filtroStatus === 'inativos' &&
          !paciente.ativo
        )

      return (
        correspondePesquisa &&
        correspondeStatus
      )
    })

  // ========================================
  // INDICADORES
  // ========================================

  const totalPacientes =
    pacientes.length

  const ativos =
    pacientes.filter(
      paciente => paciente.ativo
    ).length

  const inativos =
    totalPacientes - ativos

  // ========================================
  // ABRIR EDICAO
  // ========================================

  function abrirEdicao(
    paciente: Paciente
  ) {
    setPacienteEditando(paciente)
  }

  // ========================================
  // FECHAR EDICAO
  // ========================================

  function fecharEdicao() {
    setPacienteEditando(null)
  }

  // ========================================
  // PACIENTE ATUALIZADO
  // ========================================

  function pacienteAtualizado() {

    // Atualizar a lista de pacientes

    setAtualizacaoLocal(
      valor => valor + 1
    )

    // Notificar o componente principal,
    // quando o callback estiver disponível

    aoAtualizar?.()

    // Fechar formulário

    setPacienteEditando(null)
  }

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <section className="sd-pacientes-card">

      {/* ==================================
          CABECALHO
          ================================== */}

      <div className="sd-pacientes-cabecalho">

        <div>

          <h2>
            Seus pacientes
          </h2>

          <p>
            Gerencie os pacientes do seu consultório
          </p>

        </div>

        <span className="sd-pacientes-selo">
          Consultório
        </span>

      </div>

      {/* ==================================
          RESUMO
          ================================== */}

      <div className="sd-pacientes-resumo">

        <span>
          <strong>
            {totalPacientes}
          </strong>
          {' '}cadastrados
        </span>

        <span>
          <strong>
            {ativos}
          </strong>
          {' '}ativos
        </span>

        <span>
          <strong>
            {inativos}
          </strong>
          {' '}inativos
        </span>

      </div>

      {/* ==================================
          PESQUISA E FILTROS
          ================================== */}

      <div className="sd-pacientes-controles">

        {/* BUSCA */}

        <div className="sd-pacientes-pesquisa">

          <label htmlFor="sd-busca-pacientes">
            Buscar paciente
          </label>

          <input
            id="sd-busca-pacientes"
            type="search"
            placeholder="Pesquisar por nome ou apelido..."
            value={pesquisa}
            onChange={event =>
              setPesquisa(event.target.value)
            }
          />

        </div>

        {/* FILTRO DE STATUS */}

        <div
          className="sd-pacientes-filtro-status"
          role="group"
          aria-label="Filtrar pacientes por status"
        >

          <button
            type="button"
            className={
              filtroStatus === 'todos'
                ? 'ativo'
                : ''
            }
            aria-pressed={
              filtroStatus === 'todos'
            }
            onClick={() =>
              setFiltroStatus('todos')
            }
          >
            Todos
          </button>

          <button
            type="button"
            className={
              filtroStatus === 'ativos'
                ? 'ativo'
                : ''
            }
            aria-pressed={
              filtroStatus === 'ativos'
            }
            onClick={() =>
              setFiltroStatus('ativos')
            }
          >
            Ativos
          </button>

          <button
            type="button"
            className={
              filtroStatus === 'inativos'
                ? 'ativo'
                : ''
            }
            aria-pressed={
              filtroStatus === 'inativos'
            }
            onClick={() =>
              setFiltroStatus('inativos')
            }
          >
            Inativos
          </button>

        </div>

      </div>

      {/* ==================================
          QUANTIDADE FILTRADA
          ================================== */}

      {!carregando && !erro && pacientes.length > 0 && (

        <div
          className="sd-pacientes-resultado"
          role="status"
        >
          Exibindo {pacientesFiltrados.length} de{' '}
          {totalPacientes} pacientes
        </div>

      )}

      {/* ==================================
          CARREGAMENTO
          ================================== */}

      {carregando ? (

        <div className="sd-pacientes-mensagem">
          Carregando pacientes...
        </div>

      ) : erro ? (

        <div
          className="sd-pacientes-erro"
          role="alert"
        >
          Não foi possível carregar os pacientes:
          {' '}{erro}
        </div>

      ) : pacientes.length === 0 ? (

        /* ==================================
           NENHUM PACIENTE CADASTRADO
           ================================== */

        <div className="sd-pacientes-vazio">

          <div className="sd-pacientes-vazio-icone">
            ◎
          </div>

          <h3>
            Nenhum paciente cadastrado
          </h3>

          <p>
            Utilize o botão Adicionar paciente
            no início da página para começar.
          </p>

        </div>

      ) : pacientesFiltrados.length === 0 ? (

        /* ==================================
           NENHUM RESULTADO
           ================================== */

        <div className="sd-pacientes-mensagem">

          Nenhum paciente encontrado
          para os filtros selecionados.

        </div>

      ) : (

        /* ==================================
           LISTA DE PACIENTES
           ================================== */

        <div className="sd-pacientes-lista">

          {pacientesFiltrados.map(paciente => (

            <article
              className="sd-paciente-item"
              key={paciente.id}
            >

              {/* AVATAR */}

              <div className="sd-paciente-avatar">

                {paciente.nome_completo
                  .charAt(0)
                  .toUpperCase()}

              </div>

              {/* INFORMACOES */}

              <div className="sd-paciente-informacoes">

                <strong>
                  {paciente.nome_completo}
                </strong>

                {paciente.apelido && (

                  <span>
                    Apelido: {paciente.apelido}
                  </span>

                )}

                <div className="sd-paciente-contato">

                  {paciente.telefone && (

                    <span>
                      {paciente.telefone}
                    </span>

                  )}

                  {paciente.email && (

                    <span>
                      {paciente.email}
                    </span>

                  )}

                </div>

              </div>

              {/* STATUS E ACOES */}

              <div className="sd-pacientes-acoes">

                <span
                  className={
                    paciente.ativo
                      ? 'sd-paciente-status ativo'
                      : 'sd-paciente-status inativo'
                  }
                >
                  {paciente.ativo
                    ? 'Ativo'
                    : 'Inativo'}
                </span>

                {/* BOTAO EDITAR */}

                <button
                  type="button"
                  className="sd-pacientes-editar"
                  onClick={() =>
                    abrirEdicao(paciente)
                  }
                  aria-label={
                    `Editar paciente ${paciente.nome_completo}`
                  }
                >
                  Editar
                </button>

              </div>

            </article>

          ))}

        </div>

      )}

      {/* ==================================
          MODAL DE EDICAO
          ================================== */}

      {pacienteEditando && (

        <Suspense
          fallback={
            <div className="sd-pacientes-mensagem">
              Preparando edição do paciente...
            </div>
          }
        >

          <CadastroPaciente
            aberto={true}
            pacienteEdicao={pacienteEditando}
            aoFechar={fecharEdicao}
            aoCadastrar={pacienteAtualizado}
            aoAtualizar={pacienteAtualizado}
          />

        </Suspense>

      )}

    </section>
  )
}