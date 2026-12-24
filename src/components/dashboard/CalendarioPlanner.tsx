import { useEffect, useState } from 'react'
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

type AtendimentoBanco = {
  id: string
  inicio: string
  status: string
  online: boolean | null
  particular: boolean | null
  pacientes:
    | { nome_completo: string }
    | { nome_completo: string }[]
    | null
}

const diasSemana = [
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
  'Dom'
]

// ==========================================
// FORMATACAO DE DATAS
// ==========================================

function chaveData(data: Date): string {
  const ano = data.getFullYear()

  const mes = String(
    data.getMonth() + 1
  ).padStart(2, '0')

  const dia = String(
    data.getDate()
  ).padStart(2, '0')

  return `${ano}-${mes}-${dia}`
}

function formatarHora(inicio: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(new Date(inicio))
}

// ==========================================
// GERAR DIAS DO CALENDARIO
// ==========================================

function obterDiasCalendario(
  mes: Date
): (Date | null)[] {

  const ano = mes.getFullYear()
  const numeroMes = mes.getMonth()

  const primeiroDia = new Date(
    ano,
    numeroMes,
    1
  )

  const ultimoDia = new Date(
    ano,
    numeroMes + 1,
    0
  )

  const deslocamento =
    (primeiroDia.getDay() + 6) % 7

  const dias: (Date | null)[] = []

  for (
    let i = 0;
    i < deslocamento;
    i++
  ) {
    dias.push(null)
  }

  for (
    let dia = 1;
    dia <= ultimoDia.getDate();
    dia++
  ) {
    dias.push(
      new Date(ano, numeroMes, dia)
    )
  }

  while (dias.length % 7 !== 0) {
    dias.push(null)
  }

  return dias
}

// ==========================================
// COMPONENTE
// ==========================================

export default function CalendarioPlanner({
  atualizacao = 0
}: Props) {

  const [mesAtual, setMesAtual] =
    useState(() => {
      const hoje = new Date()

      return new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        1
      )
    })

  const [atendimentos, setAtendimentos] =
    useState<Atendimento[]>([])

  const [carregando, setCarregando] =
    useState(true)

  const [erro, setErro] =
    useState('')

  const [diaSelecionado, setDiaSelecionado] =
    useState<string | null>(null)

  const hoje = chaveData(new Date())

  // ========================================
  // CONSULTAR ATENDIMENTOS
  // ========================================

  useEffect(() => {
    let ativo = true

    async function carregarAtendimentos() {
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

        const todos: AtendimentoBanco[] = []
        const tamanhoPagina = 500

        let pagina = 0

        while (true) {
          const inicio = pagina * tamanhoPagina

          const {
            data,
            error
          } = await supabase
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
            .eq(
              'profissional_id',
              auth.user.id
            )
            .gte(
              'inicio',
              inicioMes.toISOString()
            )
            .lt(
              'inicio',
              fimMes.toISOString()
            )
            .neq(
              'status',
              'cancelado'
            )
            .order(
              'inicio',
              { ascending: true }
            )
            .range(
              inicio,
              inicio + tamanhoPagina - 1
            )

          if (error) {
            console.error(
              'Erro Supabase - CalendarioPlanner:',
              error
            )

            throw new Error(
              `${error.message} (código: ${error.code || 'não informado'})`
            )
          }

          const lote =
            (data ?? []) as AtendimentoBanco[]

          todos.push(...lote)

          if (lote.length < tamanhoPagina) {
            break
          }

          pagina++
        }

        if (!ativo) return

        const normalizados: Atendimento[] =
          todos.map(item => ({
            ...item,

            pacientes: Array.isArray(
              item.pacientes
            )
              ? item.pacientes[0] ?? null
              : item.pacientes
          }))

        setAtendimentos(normalizados)

      } catch (error) {
        if (!ativo) return

        console.error(
          'Falha ao carregar calendário:',
          error
        )

        setErro(
          error instanceof Error
            ? error.message
            : 'Erro desconhecido ao consultar atendimentos.'
        )

      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    void carregarAtendimentos()

    return () => {
      ativo = false
    }

  }, [mesAtual, atualizacao])

  // ========================================
  // NAVEGACAO ENTRE MESES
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

    setDiaSelecionado(
      chaveData(agora)
    )
  }

  // ========================================
  // TITULO E DIAS
  // ========================================

  const tituloMes =
    new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric'
    }).format(mesAtual)

  const dias =
    obterDiasCalendario(mesAtual)

  // ========================================
  // AGRUPAR ATENDIMENTOS POR DIA
  // ========================================

  const atendimentosPorDia =
    new Map<string, Atendimento[]>()

  atendimentos.forEach(atendimento => {
    const chave = chaveData(
      new Date(atendimento.inicio)
    )

    const existentes =
      atendimentosPorDia.get(chave) ?? []

    existentes.push(atendimento)

    atendimentosPorDia.set(
      chave,
      existentes
    )
  })

  // ========================================
  // DETALHES DOS ATENDIMENTOS
  // ========================================

  function detalhesDia(
    consultas: Atendimento[]
  ) {
    return (
      <div className="planner-tooltip-content">

        <strong>
          {consultas.length} atendimento(s)
        </strong>

        {consultas.map(consulta => (

          <div
            className="planner-consulta"
            key={consulta.id}
          >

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
  // INTERFACE
  // ========================================

  return (
    <section className="planner-card">

      {/* CABECALHO */}

      <div className="planner-header">

        <div>
          <h2>Seu planner</h2>

          <p>
            Agenda mensal de atendimentos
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

          <strong>
            {tituloMes}
          </strong>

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

      {/* ERROS */}

      {erro && (

        <div
          className="planner-error"
          role="alert"
        >
          <strong>
            Não foi possível carregar os atendimentos.
          </strong>

          <p>
            {erro}
          </p>
        </div>

      )}

      {/* CARREGAMENTO */}

      {carregando ? (

        <p className="planner-loading">
          Carregando calendário...
        </p>

      ) : !erro ? (

        <>

          {/* DIAS DA SEMANA */}

          <div className="planner-weekdays">

            {diasSemana.map(dia => (
              <span key={dia}>
                {dia}
              </span>
            ))}

          </div>

          {/* CALENDARIO */}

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

              const chave =
                chaveData(data)

              const consultas =
                atendimentosPorDia.get(chave) ?? []

              const possuiConsultas =
                consultas.length > 0

              const selecionado =
                diaSelecionado === chave

              return (

                <div
                  className={[
                    'planner-day',

                    chave === hoje
                      ? 'planner-day-today'
                      : '',

                    possuiConsultas
                      ? 'planner-day-busy'
                      : '',

                    selecionado
                      ? 'planner-day-selected'
                      : ''

                  ].filter(Boolean).join(' ')}

                  key={chave}
                >

                  <button
                    type="button"
                    className="planner-day-button"
                    aria-label={`${data.getDate()} de ${tituloMes}, ${consultas.length} atendimentos`}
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

                    {possuiConsultas && (

                      <span className="planner-day-count">
                        {consultas.length} consulta(s)
                      </span>

                    )}

                  </button>

                  {/* DETALHES AO PASSAR O MOUSE */}

                  {possuiConsultas && (

                    <div className="planner-tooltip">
                      {detalhesDia(consultas)}
                    </div>

                  )}

                </div>

              )
            })}

          </div>

          {/* DETALHES DO DIA SELECIONADO */}

          {diaSelecionado && (

            <div className="planner-selected-details">

              <h3>
                Atendimentos de{' '}
                {diaSelecionado
                  .split('-')
                  .reverse()
                  .join('/')}
              </h3>

              {(
                atendimentosPorDia.get(
                  diaSelecionado
                ) ?? []
              ).length > 0

                ? detalhesDia(
                    atendimentosPorDia.get(
                      diaSelecionado
                    ) ?? []
                  )

                : (
                    <p>
                      Nenhum atendimento agendado.
                    </p>
                  )
              }

            </div>

          )}

          {/* LEGENDA */}

          <div className="planner-legend">

            <span>
              <i className="planner-legend-dot" />
              Dia com atendimento
            </span>

            <span>
              Passe o mouse ou toque em um dia
              para visualizar os detalhes.
            </span>

          </div>

        </>

      ) : null}

    </section>
  )
}