import { useEffect, useState } from 'react'

import {
  UserCheck,
  CalendarDays,
  CalendarRange,
  Wallet
} from 'lucide-react'

import { supabase } from '../../Lib/supabase'

import './Indicadores.css'

type Props = {
  atualizacao?: number
}

type AtendimentoResumo = {
  inicio: string
  status: string
}

type LancamentoFinanceiro = {
  tipo: 'receita' | 'despesa'
  valor: number
}

type DadosIndicadores = {
  totalPacientes: number
  pacientesAtivos: number
  previstosSemana: number
  realizadosSemana: number
  previstosMes: number
  realizadosMes: number
  receitas: number
  despesas: number
  quantidadeLancamentos: number
}

const dadosIniciais: DadosIndicadores = {
  totalPacientes: 0,
  pacientesAtivos: 0,
  previstosSemana: 0,
  realizadosSemana: 0,
  previstosMes: 0,
  realizadosMes: 0,
  receitas: 0,
  despesas: 0,
  quantidadeLancamentos: 0
}

// FORMATACAO

function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor)
}

function calcularPercentual(
  valor: number,
  total: number
): number {
  if (total <= 0) return 0

  return Math.round((valor / total) * 100)
}

function formatarDataLocal(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${ano}-${mes}-${dia}`
}

// PERIODOS

function obterPeriodos() {
  const hoje = new Date()

  const inicioSemana = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate()
  )

  const diferencaSegunda =
    (inicioSemana.getDay() + 6) % 7

  inicioSemana.setDate(
    inicioSemana.getDate() - diferencaSegunda
  )

  const fimSemana = new Date(inicioSemana)
  fimSemana.setDate(fimSemana.getDate() + 7)

  const inicioMes = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    1
  )

  const fimMes = new Date(
    hoje.getFullYear(),
    hoje.getMonth() + 1,
    1
  )

  const inicioConsulta = new Date(
    Math.min(
      inicioSemana.getTime(),
      inicioMes.getTime()
    )
  )

  const fimConsulta = new Date(
    Math.max(
      fimSemana.getTime(),
      fimMes.getTime()
    )
  )

  return {
    inicioSemana,
    fimSemana,
    inicioMes,
    fimMes,
    inicioConsulta,
    fimConsulta
  }
}

// CONTAGEM DE ATENDIMENTOS

function contarAtendimentos(
  atendimentos: AtendimentoResumo[],
  inicio: Date,
  fim: Date
) {
  const periodo = atendimentos.filter(atendimento => {
    const data = new Date(atendimento.inicio)

    return (
      data >= inicio &&
      data < fim &&
      atendimento.status !== 'cancelado'
    )
  })

  return {
    previstos: periodo.length,
    realizados: periodo.filter(
      atendimento => atendimento.status === 'realizado'
    ).length
  }
}

// COMPONENTE

export default function Indicadores({
  atualizacao = 0
}: Props) {
  const [dados, setDados] =
    useState<DadosIndicadores>(dadosIniciais)

  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [erroFinanceiro, setErroFinanceiro] = useState(false)

  useEffect(() => {
    let ativo = true

    async function carregarIndicadores() {
      setCarregando(true)
      setErro('')
      setErroFinanceiro(false)

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError || !authData.user) {
          throw new Error(
            'Sessão expirada. Faça login novamente.'
          )
        }

        const profissionalId = authData.user.id
        const periodo = obterPeriodos()

        const [
          resultadoTotal,
          resultadoAtivos,
          resultadoAtendimentos,
          resultadoFinanceiro
        ] = await Promise.all([
          supabase
            .from('pacientes')
            .select('id', {
              count: 'exact',
              head: true
            })
            .eq('profissional_id', profissionalId),

          supabase
            .from('pacientes')
            .select('id', {
              count: 'exact',
              head: true
            })
            .eq('profissional_id', profissionalId)
            .eq('ativo', true),

          supabase
            .from('LogAtendimentos')
            .select('inicio, status')
            .eq('profissional_id', profissionalId)
            .gte(
              'inicio',
              periodo.inicioConsulta.toISOString()
            )
            .lt(
              'inicio',
              periodo.fimConsulta.toISOString()
            )
            .order('inicio', {
              ascending: true
            }),

          supabase
            .from('RegistrosFinanceiros')
            .select('tipo, valor')
            .eq('profissional_id', profissionalId)
            .gte(
              'data_lancamento',
              formatarDataLocal(periodo.inicioMes)
            )
            .lt(
              'data_lancamento',
              formatarDataLocal(periodo.fimMes)
            )
        ])

        if (resultadoTotal.error) {
          throw resultadoTotal.error
        }

        if (resultadoAtivos.error) {
          throw resultadoAtivos.error
        }

        if (resultadoAtendimentos.error) {
          throw resultadoAtendimentos.error
        }

        const atendimentos =
          (resultadoAtendimentos.data ?? []) as AtendimentoResumo[]

        const semana = contarAtendimentos(
          atendimentos,
          periodo.inicioSemana,
          periodo.fimSemana
        )

        const mes = contarAtendimentos(
          atendimentos,
          periodo.inicioMes,
          periodo.fimMes
        )

        const financeiroDisponivel =
          !resultadoFinanceiro.error

        const lancamentos = (
          financeiroDisponivel
            ? resultadoFinanceiro.data ?? []
            : []
        ) as LancamentoFinanceiro[]

        const receitas = lancamentos
          .filter(item => item.tipo === 'receita')
          .reduce(
            (total, item) => total + Number(item.valor),
            0
          )

        const despesas = lancamentos
          .filter(item => item.tipo === 'despesa')
          .reduce(
            (total, item) => total + Number(item.valor),
            0
          )

        if (!ativo) return

        setErroFinanceiro(!financeiroDisponivel)

        setDados({
          totalPacientes: resultadoTotal.count ?? 0,
          pacientesAtivos: resultadoAtivos.count ?? 0,
          previstosSemana: semana.previstos,
          realizadosSemana: semana.realizados,
          previstosMes: mes.previstos,
          realizadosMes: mes.realizados,
          receitas,
          despesas,
          quantidadeLancamentos: lancamentos.length
        })

      } catch (error) {
        if (!ativo) return

        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os indicadores.'
        )
      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    void carregarIndicadores()

    return () => {
      ativo = false
    }
  }, [atualizacao])

  const percentualAtivos = calcularPercentual(
    dados.pacientesAtivos,
    dados.totalPacientes
  )

  const percentualSemana = calcularPercentual(
    dados.realizadosSemana,
    dados.previstosSemana
  )

  const percentualMes = calcularPercentual(
    dados.realizadosMes,
    dados.previstosMes
  )

  const resultadoOperacional =
    dados.receitas - dados.despesas

  const margemOperacional = dados.receitas > 0
    ? (resultadoOperacional / dados.receitas) * 100
    : null

  if (carregando) {
    return (
      <div className="sd-indicadores-status">
        Carregando indicadores...
      </div>
    )
  }

  if (erro) {
    return (
      <div className="sd-indicadores-erro" role="alert">
        Não foi possível carregar os indicadores: {erro}
      </div>
    )
  }

  return (
    <section
      className="initial-stats sd-indicadores"
      aria-label="Indicadores do consultório"
    >

      {/* PACIENTES ATIVOS */}

      <article className="initial-stat-card sd-indicador-card">
        <div className="sd-indicador-topo">
          <span>Pacientes ativos</span>
          <UserCheck size={20} />
        </div>

        <strong>{dados.pacientesAtivos}</strong>

        <p>
          {dados.totalPacientes} pacientes cadastrados
        </p>

        <div className="sd-indicador-percentual">
          {percentualAtivos}% ativos
        </div>

        <div
          className="sd-indicador-barra"
          role="progressbar"
          aria-label="Percentual de pacientes ativos"
          aria-valuenow={percentualAtivos}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            style={{
              width: `${Math.min(percentualAtivos, 100)}%`
            }}
          />
        </div>
      </article>

      {/* ATENDIMENTOS DA SEMANA */}

      <article className="initial-stat-card sd-indicador-card">
        <div className="sd-indicador-topo">
          <span>Atendimentos da semana</span>
          <CalendarDays size={20} />
        </div>

        <strong>{dados.previstosSemana}</strong>

        <p>
          {dados.realizadosSemana} realizados
        </p>

        <div className="sd-indicador-percentual">
          {percentualSemana}% realizados
        </div>

        <div
          className="sd-indicador-barra"
          role="progressbar"
          aria-label="Percentual de atendimentos realizados na semana"
          aria-valuenow={percentualSemana}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            style={{
              width: `${Math.min(percentualSemana, 100)}%`
            }}
          />
        </div>
      </article>

      {/* ATENDIMENTOS DO MES */}

      <article className="initial-stat-card sd-indicador-card">
        <div className="sd-indicador-topo">
          <span>Atendimentos do mês</span>
          <CalendarRange size={20} />
        </div>

        <strong>{dados.previstosMes}</strong>

        <p>
          {dados.realizadosMes} realizados
        </p>

        <div className="sd-indicador-percentual">
          {percentualMes}% realizados
        </div>

        <div
          className="sd-indicador-barra"
          role="progressbar"
          aria-label="Percentual de atendimentos realizados no mês"
          aria-valuenow={percentualMes}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            style={{
              width: `${Math.min(percentualMes, 100)}%`
            }}
          />
        </div>
      </article>

      {/* RESULTADO OPERACIONAL */}

      <article className="initial-stat-card sd-indicador-card">
        <div className="sd-indicador-topo">
          <span>Resultado operacional do mês</span>
          <Wallet size={20} />
        </div>

        {erroFinanceiro ? (
          <p role="alert">
            Dados financeiros indisponíveis.
          </p>
        ) : dados.quantidadeLancamentos === 0 ? (
          <>
            <strong className="sd-indicador-sem-dados">
              Sem dados
            </strong>

            <p>
              Nenhum lançamento financeiro registrado neste mês.
            </p>
          </>
        ) : (
          <>
            <strong
              className={
                resultadoOperacional < 0
                  ? 'sd-resultado-negativo'
                  : ''
              }
            >
              {formatarMoeda(resultadoOperacional)}
            </strong>

            <p>
              Receitas: {formatarMoeda(dados.receitas)}
            </p>

            <p>
              Despesas: {formatarMoeda(dados.despesas)}
            </p>

            <div className="sd-indicador-percentual">
              {margemOperacional === null
                ? 'Margem: não aplicável'
                : `Margem: ${margemOperacional.toFixed(1)}%`}
            </div>
          </>
        )}
      </article>

    </section>
  )
}