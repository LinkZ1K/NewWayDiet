import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../Lib/supabase'
import './CalendarioPlanner.css'

type Props = {
  atualizacao?: number
}

type Atendimento = {
  id: string
  inicio: string
  status: string
  online: boolean | null
  particular: boolean | null
  pacientes: {
    nome_completo: string
  } | null
}

type AtendimentoBanco = Omit<Atendimento, 'pacientes'> & {
  pacientes:
    | { nome_completo: string }
    | { nome_completo: string }[]
    | null
}

type Atividade = {
  id: string
  titulo: string
  descricao: string | null
  categoria: string
  subcategoria: string | null
  data_atividade: string
  data_conclusao_prevista: string | null
  criado_em: string
  horario: string | null
  duracao_minutos: number | null
  prioridade: string
  repeticao: string
  status: string
  link_acesso: string | null
}

const diasSemana = [
  'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'
]

const categorias: Record<string, string> = {
  educacao: 'Educação',
  conteudo: 'Conteúdo',
  financeiro: 'Financeiro',
  gestao: 'Gestão',
  pesquisa: 'Pesquisa',
  pessoal: 'Pessoal',
  outros: 'Outros',
  administrativo: 'Gestão'
}

const cores: Record<string, string> = {
  educacao: 'educacao',
  conteudo: 'conteudo',
  financeiro: 'financeiro',
  gestao: 'gestao',
  pesquisa: 'pesquisa',
  pessoal: 'pessoal',
  outros: 'outros',
  administrativo: 'gestao'
}

// ==========================================
// DATAS
// ==========================================

function chaveData(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${ano}-${mes}-${dia}`
}

function dataLocal(valor: string): Date {
  const [ano, mes, dia] = valor
    .slice(0, 10)
    .split('-')
    .map(Number)

  return new Date(ano, mes - 1, dia)
}

function formatarData(valor: string): string {
  return valor.split('-').reverse().join('/')
}

function formatarHora(valor: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(new Date(valor))
}

function formatarHorario(valor: string | null): string {
  return valor ? valor.slice(0, 5) : 'Horário livre'
}

function formatarDuracao(valor: number | null): string {
  if (!valor || valor <= 0) return 'Não informada'

  const horas = Math.floor(valor / 60)
  const minutos = valor % 60

  if (!horas) return `${minutos} min`
  if (!minutos) return `${horas}h`

  return `${horas}h ${minutos}min`
}

// ==========================================
// GERAR DIAS DO CALENDARIO
// ==========================================

function obterDiasCalendario(
  mes: Date
): (Date | null)[] {
  const ano = mes.getFullYear()
  const numeroMes = mes.getMonth()

  const ultimoDia = new Date(
    ano,
    numeroMes + 1,
    0
  ).getDate()

  const deslocamento =
    (new Date(ano, numeroMes, 1).getDay() + 6) % 7

  const dias: (Date | null)[] = []

  for (let i = 0; i < deslocamento; i++) {
    dias.push(null)
  }

  for (let dia = 1; dia <= ultimoDia; dia++) {
    dias.push(new Date(ano, numeroMes, dia))
  }

  while (dias.length % 7 !== 0) {
    dias.push(null)
  }

  return dias
}

// ==========================================
// RECORRENCIA BASEADA NO CADASTRO
// ==========================================

function atividadeOcorreNoDia(
  atividade: Atividade,
  dia: string
): boolean {
  // Atividades canceladas não aparecem.
  if (atividade.status === 'cancelada') {
    return false
  }

  // Atividade única usa a data agendada.
  if (atividade.repeticao === 'unica') {
    return dia === atividade.data_atividade
  }

  // Recorrências usam a data do cadastro.
  // A conversão usa o calendário local do navegador.
  const cadastro = new Date(atividade.criado_em)

  if (Number.isNaN(cadastro.getTime())) {
    return false
  }

  const referencia = new Date(
    cadastro.getFullYear(),
    cadastro.getMonth(),
    cadastro.getDate()
  )

  const atual = dataLocal(dia)

  const inicioUTC = Date.UTC(
    referencia.getFullYear(),
    referencia.getMonth(),
    referencia.getDate()
  )

  const atualUTC = Date.UTC(
    atual.getFullYear(),
    atual.getMonth(),
    atual.getDate()
  )

  const diferencaDias = Math.round(
    (atualUTC - inicioUTC) / 86400000
  )

  if (diferencaDias < 0) return false

  // Respeitar a data final, quando informada.
  if (
    atividade.data_conclusao_prevista &&
    dia > atividade.data_conclusao_prevista
  ) {
    return false
  }

  switch (atividade.repeticao) {
    case 'diaria':
      return true

    case 'semanal':
      return diferencaDias % 7 === 0

    case 'mensal': {
      const meses =
        (atual.getFullYear() - referencia.getFullYear()) * 12 +
        atual.getMonth() -
        referencia.getMonth()

      if (meses < 0) return false

      const ultimoDiaMes = new Date(
        atual.getFullYear(),
        atual.getMonth() + 1,
        0
      ).getDate()

      const diaPrevisto = Math.min(
        referencia.getDate(),
        ultimoDiaMes
      )

      return atual.getDate() === diaPrevisto
    }

    default:
      return false
  }
}

// ==========================================
// VALIDAR LINK
// ==========================================

function linkSeguro(valor: string | null): string | null {
  if (!valor) return null

  try {
    const url = new URL(valor)

    return ['http:', 'https:'].includes(url.protocol)
      ? url.href
      : null
  } catch {
    return null
  }
}

// ==========================================
// COMPONENTE
// ==========================================

export default function CalendarioPlanner({
  atualizacao = 0
}: Props) {
  const [mesAtual, setMesAtual] = useState(() => {
    const hoje = new Date()

    return new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      1
    )
  })

  const [atendimentos, setAtendimentos] =
    useState<Atendimento[]>([])

  const [atividades, setAtividades] =
    useState<Atividade[]>([])

  const [carregando, setCarregando] = useState(true)
  const [erroConsultas, setErroConsultas] = useState('')
  const [erroAtividades, setErroAtividades] = useState('')

  const [diaSelecionado, setDiaSelecionado] =
    useState<string | null>(null)

  const hoje = chaveData(new Date())

  // ========================================
  // CONSULTAR SUPABASE
  // ========================================

  useEffect(() => {
    let ativo = true

    async function carregarDados() {
      setCarregando(true)
      setErroConsultas('')
      setErroAtividades('')

      try {
        const { data: auth, error: erroAuth } =
          await supabase.auth.getUser()

        if (erroAuth || !auth.user) {
          throw new Error(
            'Sessão expirada. Faça login novamente.'
          )
        }

        const profissionalId = auth.user.id

        const inicioMes = new Date(
          mesAtual.getFullYear(),
          mesAtual.getMonth(),
          1
        )

        const fimMes = new Date(
          mesAtual.getFullYear(),
          mesAtual.getMonth() + 1,
          1
        )

        const tamanhoPagina = 500

        // CONSULTAR ATENDIMENTOS

        async function consultarAtendimentos() {
          const registros: AtendimentoBanco[] = []
          let pagina = 0

          while (true) {
            const inicio = pagina * tamanhoPagina

            const { data, error } = await supabase
              .from('LogAtendimentos')
              .select(`
                id,
                inicio,
                status,
                online,
                particular,
                pacientes (
                  nome_completo
                )
              `)
              .eq('profissional_id', profissionalId)
              .gte('inicio', inicioMes.toISOString())
              .lt('inicio', fimMes.toISOString())
              .neq('status', 'cancelado')
              .order('inicio', { ascending: true })
              .range(inicio, inicio + tamanhoPagina - 1)

            if (error) throw error

            const lote = (data ?? []) as AtendimentoBanco[]

            registros.push(...lote)

            if (lote.length < tamanhoPagina) break

            pagina++
          }

          return registros.map(item => ({
            ...item,
            pacientes: Array.isArray(item.pacientes)
              ? item.pacientes[0] ?? null
              : item.pacientes
          }))
        }

        // CONSULTAR TODAS AS ATIVIDADES
        // Sem filtro por mês para incluir recorrências antigas.

        async function consultarAtividades() {
          const registros: Atividade[] = []
          let pagina = 0

          while (true) {
            const inicio = pagina * tamanhoPagina

            const { data, error } = await supabase
              .from('atividades')
              .select(`
                id,
                titulo,
                descricao,
                categoria,
                subcategoria,
                data_atividade,
                data_conclusao_prevista,
                criado_em,
                horario,
                duracao_minutos,
                prioridade,
                repeticao,
                status,
                link_acesso
              `)
              .eq('nutricionista_id', profissionalId)
              .order('criado_em', { ascending: true })
              .range(inicio, inicio + tamanhoPagina - 1)

            if (error) throw error

            const lote = (data ?? []) as Atividade[]

            registros.push(...lote)

            if (lote.length < tamanhoPagina) break

            pagina++
          }

          return registros
        }

        const [consultas, tarefas] =
          await Promise.allSettled([
            consultarAtendimentos(),
            consultarAtividades()
          ])

        if (!ativo) return

        if (consultas.status === 'fulfilled') {
          setAtendimentos(consultas.value)
        } else {
          console.error(
            'Erro ao consultar atendimentos:',
            consultas.reason
          )

          setAtendimentos([])
          setErroConsultas(
            'Não foi possível carregar os atendimentos.'
          )
        }

        if (tarefas.status === 'fulfilled') {
          setAtividades(tarefas.value)
        } else {
          console.error(
            'Erro ao consultar atividades:',
            tarefas.reason
          )

          setAtividades([])
          setErroAtividades(
            'Não foi possível carregar as atividades.'
          )
        }

      } catch (error) {
        if (!ativo) return

        const mensagem =
          error instanceof Error
            ? error.message
            : 'Erro ao carregar o planner.'

        setAtendimentos([])
        setAtividades([])
        setErroConsultas(mensagem)

      } finally {
        if (ativo) setCarregando(false)
      }
    }

    void carregarDados()

    return () => {
      ativo = false
    }
  }, [mesAtual, atualizacao])

  // ========================================
  // NAVEGACAO
  // ========================================

  function mudarMes(diferenca: number) {
    setMesAtual(atual =>
      new Date(
        atual.getFullYear(),
        atual.getMonth() + diferenca,
        1
      )
    )

    setDiaSelecionado(null)
  }

  function voltarHoje() {
    const agora = new Date()

    setMesAtual(
      new Date(
        agora.getFullYear(),
        agora.getMonth(),
        1
      )
    )

    setDiaSelecionado(chaveData(agora))
  }

  const tituloMes = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric'
  }).format(mesAtual)

  const dias = obterDiasCalendario(mesAtual)

  // ========================================
  // AGRUPAR CONSULTAS
  // ========================================

  const consultasPorDia = useMemo(() => {
    const mapa = new Map<string, Atendimento[]>()

    atendimentos.forEach(item => {
      const chave = chaveData(new Date(item.inicio))
      const existentes = mapa.get(chave) ?? []

      existentes.push(item)
      mapa.set(chave, existentes)
    })

    return mapa
  }, [atendimentos])

  // ========================================
  // AGRUPAR ATIVIDADES
  // ========================================

  const atividadesPorDia = useMemo(() => {
    const mapa = new Map<string, Atividade[]>()

    obterDiasCalendario(mesAtual).forEach(data => {
      if (!data) return

      const chave = chaveData(data)

      const tarefas = atividades.filter(item =>
        atividadeOcorreNoDia(item, chave)
      )

      if (tarefas.length > 0) {
        mapa.set(chave, tarefas)
      }
    })

    return mapa
  }, [atividades, mesAtual])

  // ========================================
  // DETALHES DAS CONSULTAS
  // ========================================

  function detalhesConsultas(consultas: Atendimento[]) {
    return (
      <div className="planner-tooltip-content">
        <strong>{consultas.length} atendimento(s)</strong>

        {consultas.map(consulta => (
          <div className="planner-consulta" key={consulta.id}>
            <div className="planner-consulta-nome">
              {consulta.pacientes?.nome_completo ??
                'Paciente não identificado'}
            </div>

            <div className="planner-consulta-hora">
              {formatarHora(consulta.inicio)}
            </div>

            <div className="planner-consulta-tags">
              <span>
                {consulta.online === null
                  ? 'Modalidade não informada'
                  : consulta.online
                    ? 'Online'
                    : 'Presencial'}
              </span>

              <span>
                {consulta.particular === null
                  ? 'Pagamento não informado'
                  : consulta.particular
                    ? 'Particular'
                    : 'Convênio'}
              </span>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // ========================================
  // DETALHES DAS ATIVIDADES
  // ========================================

  function detalhesAtividades(tarefas: Atividade[]) {
    return (
      <div className="planner-activities-details">
        <strong>{tarefas.length} atividade(s)</strong>

        {tarefas.map(item => {
          const categoria = cores[item.categoria] || 'outros'
          const link = linkSeguro(item.link_acesso)

          return (
            <article
              className={`planner-activity planner-category-${categoria}`}
              key={item.id}
            >
              <div className="planner-activity-heading">
                <strong>{item.titulo}</strong>

                <span>
                  {categorias[item.categoria] || item.categoria}
                </span>
              </div>

              {item.subcategoria && (
                <p className="planner-activity-subcategory">
                  {item.subcategoria}
                </p>
              )}

              {item.descricao && (
                <p className="planner-activity-description">
                  {item.descricao}
                </p>
              )}

              <div className="planner-activity-meta">
                <span>
                  Horário: {formatarHorario(item.horario)}
                </span>

                <span>
                  Duração: {formatarDuracao(item.duracao_minutos)}
                </span>

                <span>
                  Prioridade: {item.prioridade}
                </span>

                <span>
                  Status: {item.status.replace(/_/g, ' ')}
                </span>

                <span>
                  Repetição: {item.repeticao}
                </span>
              </div>

              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="planner-activity-link"
                >
                  Abrir link ↗
                </a>
              )}
            </article>
          )
        })}
      </div>
    )
  }

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <section className="planner-card">
      <div className="planner-header">
        <div>
          <h2>Seu planner</h2>

          <p>
            Consultas e atividades profissionais
            organizadas por dia.
          </p>
        </div>

        <div className="planner-navigation">
          <button
            type="button"
            onClick={() => mudarMes(-1)}
            aria-label="Mês anterior"
          >
            ‹
          </button>

          <strong>{tituloMes}</strong>

          <button
            type="button"
            onClick={() => mudarMes(1)}
            aria-label="Próximo mês"
          >
            ›
          </button>

          <button
            type="button"
            className="planner-today"
            onClick={voltarHoje}
          >
            Hoje
          </button>
        </div>
      </div>

      {erroConsultas && (
        <div className="planner-error" role="alert">
          {erroConsultas}
        </div>
      )}

      {erroAtividades && (
        <div className="planner-error" role="alert">
          {erroAtividades}
        </div>
      )}

      {carregando ? (
        <p className="planner-loading">
          Carregando calendário...
        </p>
      ) : (
        <>
          <div className="planner-weekdays">
            {diasSemana.map(dia => (
              <span key={dia}>{dia}</span>
            ))}
          </div>

          <div className="planner-grid">
            {dias.map((data, indice) => {
              if (!data) {
                return (
                  <div
                    className="planner-day-empty"
                    key={`vazio-${indice}`}
                  />
                )
              }

              const chave = chaveData(data)

              const consultas =
                consultasPorDia.get(chave) ?? []

              const tarefas =
                atividadesPorDia.get(chave) ?? []

              const selecionado =
                diaSelecionado === chave

              const categoriasDia = Array.from(
                new Set(
                  tarefas.map(
                    item => cores[item.categoria] || 'outros'
                  )
                )
              )

              return (
                <div
                  key={chave}
                  className={[
                    'planner-day',
                    chave === hoje ? 'planner-day-today' : '',
                    consultas.length ? 'planner-day-busy' : '',
                    tarefas.length ? 'planner-day-has-activities' : '',
                    selecionado ? 'planner-day-selected' : ''
                  ].filter(Boolean).join(' ')}
                >
                  <button
                    type="button"
                    className="planner-day-button"
                    aria-label={
                      `${data.getDate()} de ${tituloMes}: ` +
                      `${consultas.length} consultas e ` +
                      `${tarefas.length} atividades`
                    }
                    aria-expanded={selecionado}
                    onClick={() =>
                      setDiaSelecionado(
                        selecionado ? null : chave
                      )
                    }
                  >
                    <span className="planner-day-number">
                      {data.getDate()}
                    </span>

                    {consultas.length > 0 && (
                      <span className="planner-day-count">
                        {consultas.length} consulta(s)
                      </span>
                    )}

                    {tarefas.length > 0 && (
                      <span className="planner-day-activity-count">
                        {tarefas.length} atividade(s)
                      </span>
                    )}

                    {categoriasDia.length > 0 && (
                      <span className="planner-day-category-dots">
                        {categoriasDia.map(categoria => (
                          <i
                            key={categoria}
                            className={`planner-dot-${categoria}`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                </div>
              )
            })}
          </div>

          {diaSelecionado && (
            <div className="planner-selected-details">
              <h3>
                Agenda de {formatarData(diaSelecionado)}
              </h3>

              {(() => {
                const consultas =
                  consultasPorDia.get(diaSelecionado) ?? []

                const tarefas =
                  atividadesPorDia.get(diaSelecionado) ?? []

                if (!consultas.length && !tarefas.length) {
                  return (
                    <p>
                      Nenhum atendimento ou atividade agendada.
                    </p>
                  )
                }

                return (
                  <div className="planner-details-grid">
                    {consultas.length > 0 && (
                      <section className="planner-details-section">
                        <h4>Atendimentos</h4>
                        {detalhesConsultas(consultas)}
                      </section>
                    )}

                    {tarefas.length > 0 && (
                      <section className="planner-details-section">
                        <h4>Atividades</h4>
                        {detalhesAtividades(tarefas)}
                      </section>
                    )}
                  </div>
                )
              })()}
            </div>
          )}

          <div className="planner-legend">
            <div className="planner-legend-items">
              <span>
                <i className="planner-legend-dot" />
                Consultas
              </span>

              {[
                ['educacao', 'Educação'],
                ['conteudo', 'Conteúdo'],
                ['financeiro', 'Financeiro'],
                ['gestao', 'Gestão'],
                ['pesquisa', 'Pesquisa'],
                ['pessoal', 'Pessoal']
              ].map(([classe, nome]) => (
                <span key={classe}>
                  <i className={`planner-dot-${classe}`} />
                  {nome}
                </span>
              ))}
            </div>

            <span>
              Clique em um dia para ver os detalhes.
            </span>
          </div>
        </>
      )}
    </section>
  )
}