import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bug,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Info,
  Landmark,
  LayoutDashboard,
  Lightbulb,
  List,
  PiggyBank,
  Plus,
  Repeat,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Wallet,
  X
} from 'lucide-react'
import { supabase } from '../../Lib/supabase'
import './Financeiro.css'

/* =========================================================
   Tipos
   ========================================================= */

type TipoLancamento = 'receita' | 'despesa'
type PaginaFinanceira = 'inicio' | 'transacoes' | 'reserva'
type TipoFeedback = 'ideia' | 'bug'
type PeriodoHistorico = 6 | 12

type Lancamento = {
  id: string
  profissional_id: string
  tipo: string
  descricao: string
  valor: number
  data_lancamento: string
  categoria: string | null
  criado_em?: string | null
  classificacao?: string | null
  conta?: string | null
  mes_referencia?: string | null
  observacoes?: string | null
  ocultar_relatorios?: boolean | null
  recorrente?: boolean | null
  recorrencia_id?: string | null
  recorrencia_fim?: string | null
  paciente_id?: string | null
}

type Paciente = {
  id: string
  nome: string
  cpf: string
  dataNascimento: string
}

type Formulario = {
  tipo: TipoLancamento
  valorCentavos: string
  data: string
  descricao: string
  categoria: string
  classificacao: string
  recorrente: boolean
  recorrenciaFim: string
  conta: string
  mesReferencia: string
  observacoes: string
  ocultarRelatorios: boolean
  pacienteId: string
}

type Totais = {
  receitas: number
  despesas: number
}

type CategoriasCriadas = Record<TipoLancamento, string[]>

/* =========================================================
   Constantes
   ========================================================= */

const NOME_RESERVA = 'Reserva de segurança'
const ID_RESERVA = 'reserva_seguranca'
/* Mantém compatibilidade com lançamentos salvos com o nome antigo */
const IDS_RESERVA = new Set([ID_RESERVA, 'reserva_emergencia'])

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
]
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB']

const CATEGORIAS_PADRAO: Record<TipoLancamento, string[]> = {
  receita: ['Consultas', 'Planos de acompanhamento', 'Retornos', 'Cursos e palestras', 'Parcerias', 'Outros'],
  despesa: [
    'Aluguel', 'Contas de consumo', 'Internet e telefone', 'Softwares e assinaturas',
    'Marketing', 'Impostos', 'Materiais', 'Transporte', 'Educação', 'Outros'
  ]
}

const CATEGORIAS_ESSENCIAIS = new Set([
  'aluguel', 'contas de consumo', 'internet e telefone', 'softwares e assinaturas', 'impostos', 'materiais'
])

const METAS_DESPESA = [
  { id: '', nome: 'Sem meta', cor: '' },
  { id: ID_RESERVA, nome: NOME_RESERVA, cor: '#6b56cf' },
  { id: 'custos_fixos', nome: 'Custos fixos', cor: '#2563eb' },
  { id: 'metas', nome: 'Metas', cor: '#8b1a8b' },
  { id: 'conhecimento', nome: 'Conhecimento', cor: '#eab308' }
]

const CONTAS_PADRAO = ['Conta PJ', 'Conta PF', 'Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito']

const CORES_CATEGORIAS = ['#087f5b', '#f4c451', '#6b56cf', '#2563eb', '#dc2626', '#0ea5e9', '#f97316', '#14b8a6', '#a855f7', '#64748b']

const CHAVE_CATEGORIAS = 'smartdiet_categorias_financeiras'
const CHAVE_CONTAS = 'smartdiet_contas_financeiras'
const CHAVE_AJUDA = 'smartdiet_ajuda_lancamento_oculta'
const MAX_RECORRENCIAS = 120

const COLUNAS =
  'id, profissional_id, tipo, descricao, valor, data_lancamento, categoria, criado_em, classificacao, conta, mes_referencia, observacoes, ocultar_relatorios, recorrente, recorrencia_id, recorrencia_fim, paciente_id'

/* =========================================================
   Funções auxiliares
   ========================================================= */

const moeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isFinite(valor) ? valor : 0)

const moedaCurta = (valor: number) => {
  const abs = Math.abs(valor)
  if (abs >= 1000) return `${(valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')

const chaveMes = (data: Date) => `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}`

const alterarMes = (data: Date, quantidade: number) =>
  new Date(data.getFullYear(), data.getMonth() + quantidade, 1)

const dataISO = (data: Date) =>
  `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`

const hojeISO = () => dataISO(new Date())

const formatarData = (iso: string) => {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.slice(0, 10).split('-')
  if (!ano || !mes || !dia) return iso
  return `${dia}/${mes}/${ano}`
}

const formatarCPF = (cpf: string) => {
  const digitos = (cpf || '').replace(/\D/g, '')
  if (digitos.length !== 11) return cpf || '—'
  return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

/* Converte "2026-12" (input month) para "2026-12-01" (coluna date do Supabase) */
const mesParaData = (mes: string) => (/^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : mes || null)

const obterTipo = (tipo: string | null | undefined): TipoLancamento => {
  const valor = (tipo || '').toLowerCase()
  return valor.includes('receita') || valor.includes('entrada') ? 'receita' : 'despesa'
}

const valorAbsoluto = (item: Lancamento) => Math.abs(Number(item.valor) || 0)

const ehReserva = (item: Lancamento) => IDS_RESERVA.has(item.classificacao || '')

const somarLancamentos = (lista: Lancamento[]): Totais =>
  lista.reduce<Totais>(
    (totais, item) => {
      if (item.ocultar_relatorios) return totais
      if (obterTipo(item.tipo) === 'receita') totais.receitas += valorAbsoluto(item)
      else totais.despesas += valorAbsoluto(item)
      return totais
    },
    { receitas: 0, despesas: 0 }
  )

const somarReserva = (lista: Lancamento[]) =>
  lista
    .filter(item => !item.ocultar_relatorios && obterTipo(item.tipo) === 'despesa' && ehReserva(item))
    .reduce((soma, item) => soma + valorAbsoluto(item), 0)

const centavosParaNumero = (centavos: string) => (Number(centavos || '0') || 0) / 100

const formatarCentavos = (centavos: string) => moeda(centavosParaNumero(centavos))

const gerarId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

/* Gera as datas mensais de uma recorrência, mantendo o dia (ajustado ao fim do mês) */
const gerarDatasRecorrentes = (inicioISO: string, fimISO: string) => {
  const [ano, mes, dia] = inicioISO.split('-').map(Number)
  const fim = new Date(`${fimISO}T00:00:00`)
  const datas: string[] = []

  for (let i = 0; i < MAX_RECORRENCIAS; i++) {
    const ultimoDia = new Date(ano, mes - 1 + i + 1, 0).getDate()
    const data = new Date(ano, mes - 1 + i, Math.min(dia, ultimoDia))
    if (data > fim) break
    datas.push(dataISO(data))
  }

  return datas
}

const lerCategoriasCriadas = (): CategoriasCriadas => {
  try {
    const salvo = localStorage.getItem(CHAVE_CATEGORIAS)
    if (!salvo) return { receita: [], despesa: [] }
    const dados = JSON.parse(salvo) as Partial<CategoriasCriadas>
    return {
      receita: Array.isArray(dados.receita) ? dados.receita : [],
      despesa: Array.isArray(dados.despesa) ? dados.despesa : []
    }
  } catch {
    return { receita: [], despesa: [] }
  }
}

const lerContasCriadas = (): string[] => {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_CONTAS) || '[]')
    return Array.isArray(dados) ? dados.filter(item => typeof item === 'string') : []
  } catch {
    return []
  }
}

/* Aceita nomes de colunas diferentes na tabela pacientes */
const normalizarPaciente = (registro: Record<string, unknown>): Paciente => {
  const texto = (...chaves: string[]) => {
    for (const chave of chaves) {
      const valor = registro[chave]
      if (valor !== null && valor !== undefined && String(valor).trim()) return String(valor)
    }
    return ''
  }

  return {
    id: texto('id'),
    nome: texto('nome_completo', 'nome', 'nomeCompleto', 'name') || 'Paciente sem nome',
    cpf: texto('cpf', 'CPF', 'documento'),
    dataNascimento: texto('data_nascimento', 'dataNascimento', 'nascimento', 'data_de_nascimento')
  }
}

const nomeMeta = (id?: string | null) => {
  if (!id) return ''
  if (IDS_RESERVA.has(id)) return NOME_RESERVA
  return METAS_DESPESA.find(meta => meta.id === id)?.nome || ''
}

const formularioInicial = (tipo: TipoLancamento = 'despesa'): Formulario => ({
  tipo,
  valorCentavos: '',
  data: hojeISO(),
  descricao: '',
  categoria: '',
  classificacao: '',
  recorrente: false,
  recorrenciaFim: '',
  conta: '',
  mesReferencia: '',
  observacoes: '',
  ocultarRelatorios: false,
  pacienteId: ''
})

/* =========================================================
   Componente
   ========================================================= */

export default function Financeiro() {
  const [carregando, setCarregando] = useState(true)
  const [usuarioId, setUsuarioId] = useState<string | null>(null)
  const [nomeUsuario, setNomeUsuario] = useState('')
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([])
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  const [pagina, setPagina] = useState<PaginaFinanceira>('inicio')
  const [menuExpandido, setMenuExpandido] = useState(false)

  const [mesSelecionado, setMesSelecionado] = useState(() => {
    const hoje = new Date()
    return new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  })
  const [seletorAberto, setSeletorAberto] = useState(false)
  const [anoSeletor, setAnoSeletor] = useState(new Date().getFullYear())

  const [tipoCategoria, setTipoCategoria] = useState<TipoLancamento>('despesa')
  const [periodoHistorico, setPeriodoHistorico] = useState<PeriodoHistorico>(6)

  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<'todos' | TipoLancamento>('todos')

  const [modalAberto, setModalAberto] = useState(false)
  const [formulario, setFormulario] = useState<Formulario>(formularioInicial())
  const [detalhesAbertos, setDetalhesAbertos] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroFormulario, setErroFormulario] = useState('')

  const [categoriasCriadas, setCategoriasCriadas] = useState<CategoriasCriadas>(lerCategoriasCriadas)
  const [buscaCategoria, setBuscaCategoria] = useState('')
  const [listaCategoriasAberta, setListaCategoriasAberta] = useState(false)

  const [contasCriadas, setContasCriadas] = useState<string[]>(lerContasCriadas)
  const [listaContasAberta, setListaContasAberta] = useState(false)

  const [buscaPaciente, setBuscaPaciente] = useState('')
  const [listaPacientesAberta, setListaPacientesAberta] = useState(false)

  const [ajudaAberta, setAjudaAberta] = useState(() => localStorage.getItem(CHAVE_AJUDA) !== '1')

  const [feedbackAberto, setFeedbackAberto] = useState(false)
  const [tipoFeedback, setTipoFeedback] = useState<TipoFeedback>('ideia')
  const [mensagemFeedback, setMensagemFeedback] = useState('')
  const [enviandoFeedback, setEnviandoFeedback] = useState(false)
  const [statusFeedback, setStatusFeedback] = useState('')

  /* ---------------- Carregamento ---------------- */

  useEffect(() => {
    let ativo = true

    const carregarPacientes = async (id: string) => {
      /* Tenta filtrar pelo profissional; se a coluna não existir, usa a regra de acesso (RLS) */
      let resposta = await supabase.from('pacientes').select('*').eq('profissional_id', id)
      if (resposta.error) resposta = await supabase.from('pacientes').select('*')
      if (!ativo || resposta.error) return

      const lista = ((resposta.data || []) as Record<string, unknown>[])
        .map(normalizarPaciente)
        .filter(paciente => paciente.id)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

      setPacientes(lista)
    }

    const carregar = async () => {
      const { data: autenticacao } = await supabase.auth.getUser()
      const usuario = autenticacao?.user

      if (!ativo) return

      if (!usuario) {
        setErro('Sessão não encontrada. Faça login novamente.')
        setCarregando(false)
        return
      }

      setUsuarioId(usuario.id)
      const nome =
        (usuario.user_metadata?.nome as string | undefined) ||
        (usuario.user_metadata?.full_name as string | undefined) ||
        usuario.email ||
        ''
      setNomeUsuario(nome)

      const [{ data, error }] = await Promise.all([
        supabase
          .from('RegistrosFinanceiros')
          .select(COLUNAS)
          .eq('profissional_id', usuario.id)
          .order('data_lancamento', { ascending: false }),
        carregarPacientes(usuario.id)
      ])

      if (!ativo) return

      if (error) setErro(`Não foi possível carregar os lançamentos: ${error.message}`)
      else setLancamentos((data || []) as unknown as Lancamento[])

      setCarregando(false)
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(CHAVE_CATEGORIAS, JSON.stringify(categoriasCriadas))
  }, [categoriasCriadas])

  useEffect(() => {
    localStorage.setItem(CHAVE_CONTAS, JSON.stringify(contasCriadas))
  }, [contasCriadas])

  useEffect(() => {
    if (!aviso) return
    const timer = window.setTimeout(() => setAviso(''), 4000)
    return () => window.clearTimeout(timer)
  }, [aviso])

  /* ---------------- Cálculos ---------------- */

  const pacientesPorId = useMemo(() => new Map(pacientes.map(paciente => [paciente.id, paciente])), [pacientes])

  const lancamentosMes = useMemo(() => {
    const chave = chaveMes(mesSelecionado)
    return lancamentos.filter(item => item.data_lancamento.slice(0, 7) === chave)
  }, [lancamentos, mesSelecionado])

  const totaisMes = useMemo(() => somarLancamentos(lancamentosMes), [lancamentosMes])

  /* Aportes na Reserva de segurança no mês */
  const aportesReservaMes = useMemo(() => somarReserva(lancamentosMes), [lancamentosMes])
  const despesasSemReserva = totaisMes.despesas - aportesReservaMes

  /* Resultado operacional: não considera os aportes na reserva (mostrados na linha de baixo) */
  const resultadoMes = totaisMes.receitas - despesasSemReserva

  const reserva = useMemo(() => {
    const inicio = chaveMes(alterarMes(mesSelecionado, -11))
    const fim = chaveMes(mesSelecionado)

    const essenciais = lancamentos.filter(item => {
      const mes = item.data_lancamento.slice(0, 7)
      const categoria = (item.categoria || '').trim().toLowerCase()
      return (
        !item.ocultar_relatorios &&
        obterTipo(item.tipo) === 'despesa' &&
        !ehReserva(item) &&
        CATEGORIAS_ESSENCIAIS.has(categoria) &&
        mes >= inicio &&
        mes <= fim
      )
    })

    const total = essenciais.reduce((soma, item) => soma + valorAbsoluto(item), 0)
    const mesesComDados = new Set(essenciais.map(item => item.data_lancamento.slice(0, 7))).size
    const media = mesesComDados ? total / mesesComDados : 0
    const meta = media * 12

    const alocado = lancamentos
      .filter(item => obterTipo(item.tipo) === 'despesa' && ehReserva(item) && item.data_lancamento.slice(0, 7) <= fim)
      .reduce((soma, item) => soma + valorAbsoluto(item), 0)

    const percentual = meta > 0 ? Math.min((alocado / meta) * 100, 100) : 0
    const falta = Math.max(meta - alocado, 0)

    return { media, meta, mesesComDados, alocado, percentual, falta }
  }, [lancamentos, mesSelecionado])

  const categorias = useMemo(() => {
    const mapa = new Map<string, number>()

    lancamentosMes
      .filter(item => !item.ocultar_relatorios && obterTipo(item.tipo) === tipoCategoria)
      .forEach(item => {
        const nome = item.categoria?.trim() || 'Sem categoria'
        mapa.set(nome, (mapa.get(nome) || 0) + valorAbsoluto(item))
      })

    const total = Array.from(mapa.values()).reduce((soma, valor) => soma + valor, 0)

    const lista = Array.from(mapa.entries())
      .map(([nome, valor]) => ({ nome, valor, percentual: total ? (valor / total) * 100 : 0 }))
      .sort((a, b) => b.valor - a.valor)
      .map((item, indice) => ({ ...item, cor: CORES_CATEGORIAS[indice % CORES_CATEGORIAS.length] }))

    return { total, lista }
  }, [lancamentosMes, tipoCategoria])

  const calendario = useMemo(() => {
    const ano = mesSelecionado.getFullYear()
    const mes = mesSelecionado.getMonth()
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay()
    const ultimoDia = new Date(ano, mes + 1, 0).getDate()

    const porDia = new Map<number, Totais>()
    lancamentosMes.forEach(item => {
      if (item.ocultar_relatorios) return
      const dia = Number(item.data_lancamento.slice(8, 10))
      const atual = porDia.get(dia) || { receitas: 0, despesas: 0 }
      if (obterTipo(item.tipo) === 'receita') atual.receitas += valorAbsoluto(item)
      else atual.despesas += valorAbsoluto(item)
      porDia.set(dia, atual)
    })

    const celulas: Array<{ dia: number | null; totais?: Totais }> = []
    for (let i = 0; i < primeiroDiaSemana; i++) celulas.push({ dia: null })
    for (let dia = 1; dia <= ultimoDia; dia++) celulas.push({ dia, totais: porDia.get(dia) })

    return celulas
  }, [lancamentosMes, mesSelecionado])

  const historico = useMemo(() => {
    const meses = Array.from({ length: periodoHistorico }, (_, i) =>
      alterarMes(mesSelecionado, i - (periodoHistorico - 1))
    )

    const dados = meses.map(data => {
      const chave = chaveMes(data)
      const doMes = lancamentos.filter(item => item.data_lancamento.slice(0, 7) === chave)
      const totais = somarLancamentos(doMes)
      const reservaMes = somarReserva(doMes)
      return {
        rotulo: `${MESES_CURTOS[data.getMonth()]}/${String(data.getFullYear()).slice(2)}`,
        receitas: totais.receitas,
        despesas: totais.despesas - reservaMes,
        reserva: reservaMes
      }
    })

    const maximo = Math.max(1, ...dados.map(item => Math.max(item.receitas, item.despesas + item.reserva)))
    return { dados, maximo }
  }, [lancamentos, mesSelecionado, periodoHistorico])

  const lancamentosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return lancamentosMes
      .filter(item => filtroTipo === 'todos' || obterTipo(item.tipo) === filtroTipo)
      .filter(item => {
        if (!termo) return true
        const paciente = item.paciente_id ? pacientesPorId.get(item.paciente_id) : undefined
        return [item.descricao, item.categoria, item.conta, nomeMeta(item.classificacao), paciente?.nome]
          .filter(Boolean)
          .some(texto => String(texto).toLowerCase().includes(termo))
      })
      .sort((a, b) => b.data_lancamento.localeCompare(a.data_lancamento))
  }, [lancamentosMes, busca, filtroTipo, pacientesPorId])

  const opcoesCategoria = useMemo(() => {
    const tipo = formulario.tipo
    const todas = Array.from(new Set([...CATEGORIAS_PADRAO[tipo], ...categoriasCriadas[tipo]]))
    const termo = buscaCategoria.trim().toLowerCase()
    const filtradas = termo ? todas.filter(nome => nome.toLowerCase().includes(termo)) : todas
    const existeExata = todas.some(nome => nome.toLowerCase() === termo)
    return { filtradas, podeCriar: Boolean(termo) && !existeExata }
  }, [formulario.tipo, categoriasCriadas, buscaCategoria])

  const opcoesConta = useMemo(() => {
    const todas = Array.from(new Set([...CONTAS_PADRAO, ...contasCriadas]))
    const termo = formulario.conta.trim().toLowerCase()
    const filtradas = termo ? todas.filter(nome => nome.toLowerCase().includes(termo)) : todas
    const existeExata = todas.some(nome => nome.toLowerCase() === termo)
    return { filtradas, podeCriar: Boolean(termo) && !existeExata }
  }, [contasCriadas, formulario.conta])

  const pacientesFiltrados = useMemo(() => {
    const termo = buscaPaciente.trim().toLowerCase()
    const termoDigitos = buscaPaciente.replace(/\D/g, '')
    if (!termo) return pacientes.slice(0, 30)
    return pacientes
      .filter(
        paciente =>
          paciente.nome.toLowerCase().includes(termo) ||
          (termoDigitos.length >= 3 && paciente.cpf.replace(/\D/g, '').includes(termoDigitos))
      )
      .slice(0, 30)
  }, [pacientes, buscaPaciente])

  const pacienteSelecionado = formulario.pacienteId ? pacientesPorId.get(formulario.pacienteId) : undefined

  const datasRecorrencia = useMemo(() => {
    if (formulario.tipo !== 'despesa' || !formulario.recorrente || !formulario.recorrenciaFim) return []
    if (formulario.recorrenciaFim < formulario.data) return []
    return gerarDatasRecorrentes(formulario.data, formulario.recorrenciaFim)
  }, [formulario.tipo, formulario.recorrente, formulario.recorrenciaFim, formulario.data])

  /* ---------------- Ações ---------------- */

  const abrirModal = (tipo: TipoLancamento = 'despesa') => {
    setFormulario(formularioInicial(tipo))
    setBuscaCategoria('')
    setBuscaPaciente('')
    setDetalhesAbertos(false)
    setErroFormulario('')
    setModalAberto(true)
  }

  const fecharModal = () => {
    if (salvando) return
    setModalAberto(false)
    setListaCategoriasAberta(false)
    setListaContasAberta(false)
    setListaPacientesAberta(false)
  }

  const alterarTipoFormulario = (tipo: TipoLancamento) => {
    setFormulario(atual => ({
      ...atual,
      tipo,
      categoria: '',
      classificacao: tipo === 'receita' ? '' : atual.classificacao,
      recorrente: tipo === 'receita' ? false : atual.recorrente,
      recorrenciaFim: tipo === 'receita' ? '' : atual.recorrenciaFim,
      pacienteId: tipo === 'despesa' ? '' : atual.pacienteId
    }))
    setBuscaCategoria('')
    if (tipo === 'despesa') setBuscaPaciente('')
  }

  const alterarValor = (texto: string) => {
    const digitos = texto.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11)
    setFormulario(atual => ({ ...atual, valorCentavos: digitos }))
  }

  const escolherCategoria = (nome: string) => {
    setFormulario(atual => ({ ...atual, categoria: nome }))
    setBuscaCategoria(nome)
    setListaCategoriasAberta(false)
  }

  const criarCategoria = () => {
    const nome = buscaCategoria.trim().replace(/\s+/g, ' ')
    if (!nome) return
    const tipo = formulario.tipo
    setCategoriasCriadas(atual =>
      atual[tipo].some(item => item.toLowerCase() === nome.toLowerCase())
        ? atual
        : { ...atual, [tipo]: [...atual[tipo], nome] }
    )
    escolherCategoria(nome)
  }

  const escolherConta = (nome: string) => {
    setFormulario(atual => ({ ...atual, conta: nome }))
    setListaContasAberta(false)
  }

  const criarConta = () => {
    const nome = formulario.conta.trim().replace(/\s+/g, ' ')
    if (!nome) return
    setContasCriadas(atual =>
      atual.some(item => item.toLowerCase() === nome.toLowerCase()) ? atual : [...atual, nome]
    )
    escolherConta(nome)
  }

  const escolherPaciente = (paciente: Paciente) => {
    setFormulario(atual => ({
      ...atual,
      pacienteId: paciente.id,
      descricao: atual.descricao.trim() ? atual.descricao : `Consulta - ${paciente.nome}`
    }))
    setBuscaPaciente('')
    setListaPacientesAberta(false)
  }

  const removerPaciente = () => {
    setFormulario(atual => ({ ...atual, pacienteId: '' }))
    setBuscaPaciente('')
  }

  const alternarAjuda = () => {
    setAjudaAberta(atual => {
      localStorage.setItem(CHAVE_AJUDA, atual ? '1' : '0')
      return !atual
    })
  }

  const salvarLancamento = async (evento: FormEvent) => {
    evento.preventDefault()
    if (!usuarioId) return

    const valor = centavosParaNumero(formulario.valorCentavos)
    if (valor <= 0) return setErroFormulario('Informe um valor maior que zero.')
    if (!formulario.data) return setErroFormulario('Informe a data.')
    if (!formulario.descricao.trim()) return setErroFormulario('Informe a descrição.')

    const recorrente = formulario.tipo === 'despesa' && formulario.recorrente
    if (recorrente) {
      if (!formulario.recorrenciaFim) return setErroFormulario('Selecione a data final da recorrência.')
      if (formulario.recorrenciaFim < formulario.data)
        return setErroFormulario('A data final deve ser posterior à data do lançamento.')
    }

    const categoriaDigitada = buscaCategoria.trim()
    const categoria = formulario.categoria || categoriaDigitada || null

    const base = {
      profissional_id: usuarioId,
      tipo: formulario.tipo,
      descricao: formulario.descricao.trim(),
      valor,
      categoria,
      classificacao: formulario.tipo === 'despesa' && formulario.classificacao ? formulario.classificacao : null,
      conta: formulario.conta.trim() || null,
      mes_referencia: mesParaData(formulario.mesReferencia),
      observacoes: formulario.observacoes.trim() || null,
      ocultar_relatorios: formulario.ocultarRelatorios,
      paciente_id: formulario.tipo === 'receita' && formulario.pacienteId ? formulario.pacienteId : null
    }

    const datas = recorrente ? gerarDatasRecorrentes(formulario.data, formulario.recorrenciaFim) : [formulario.data]
    const recorrenciaId = recorrente ? gerarId() : null

    const registros = datas.map(data => ({
      ...base,
      data_lancamento: data,
      recorrente,
      recorrencia_id: recorrenciaId,
      recorrencia_fim: recorrente ? formulario.recorrenciaFim : null
    }))

    setSalvando(true)
    setErroFormulario('')

    const { data, error } = await supabase.from('RegistrosFinanceiros').insert(registros).select(COLUNAS)

    setSalvando(false)

    if (error) {
      setErroFormulario(`Não foi possível salvar: ${error.message}`)
      return
    }

    if (categoria && !CATEGORIAS_PADRAO[formulario.tipo].includes(categoria)) {
      setCategoriasCriadas(atual =>
        atual[formulario.tipo].some(item => item.toLowerCase() === categoria.toLowerCase())
          ? atual
          : { ...atual, [formulario.tipo]: [...atual[formulario.tipo], categoria] }
      )
    }

    const contaDigitada = formulario.conta.trim()
    if (contaDigitada && !CONTAS_PADRAO.includes(contaDigitada)) {
      setContasCriadas(atual =>
        atual.some(item => item.toLowerCase() === contaDigitada.toLowerCase()) ? atual : [...atual, contaDigitada]
      )
    }

    setLancamentos(atual => [...((data || []) as unknown as Lancamento[]), ...atual])
    setModalAberto(false)
    setAviso(
      registros.length > 1
        ? `${registros.length} lançamentos recorrentes criados com sucesso.`
        : 'Lançamento salvo com sucesso.'
    )
  }

  const excluirLancamento = async (item: Lancamento) => {
    let excluirSerie = false

    if (item.recorrencia_id) {
      excluirSerie = window.confirm(
        'Este lançamento faz parte de uma despesa recorrente.\n\nOK: excluir este e os próximos lançamentos da série.\nCancelar: escolher excluir apenas este.'
      )
      if (!excluirSerie && !window.confirm('Excluir apenas este lançamento?')) return
    } else if (!window.confirm(`Excluir "${item.descricao}"?`)) {
      return
    }

    const consulta = excluirSerie
      ? supabase
          .from('RegistrosFinanceiros')
          .delete()
          .eq('recorrencia_id', item.recorrencia_id as string)
          .gte('data_lancamento', item.data_lancamento)
      : supabase.from('RegistrosFinanceiros').delete().eq('id', item.id)

    const { error } = await consulta

    if (error) {
      setErro(`Não foi possível excluir: ${error.message}`)
      return
    }

    setLancamentos(atual =>
      atual.filter(registro =>
        excluirSerie
          ? !(registro.recorrencia_id === item.recorrencia_id && registro.data_lancamento >= item.data_lancamento)
          : registro.id !== item.id
      )
    )
    setAviso(excluirSerie ? 'Série recorrente excluída.' : 'Lançamento excluído.')
  }

  const enviarFeedback = async (evento: FormEvent) => {
    evento.preventDefault()
    if (!mensagemFeedback.trim()) {
      setStatusFeedback('Escreva sua mensagem antes de enviar.')
      return
    }

    setEnviandoFeedback(true)
    setStatusFeedback('')

    const { error } = await supabase.from('Feedbacks').insert({
      profissional_id: usuarioId,
      tipo: tipoFeedback,
      mensagem: mensagemFeedback.trim(),
      pagina: 'financeiro'
    })

    setEnviandoFeedback(false)

    if (error) {
      setStatusFeedback(`Não foi possível enviar: ${error.message}`)
      return
    }

    setMensagemFeedback('')
    setStatusFeedback('Obrigado! Sua mensagem foi enviada.')
  }

  const selecionarMes = (mes: number) => {
    setMesSelecionado(new Date(anoSeletor, mes, 1))
    setSeletorAberto(false)
  }

  const abrirSeletor = () => {
    setAnoSeletor(mesSelecionado.getFullYear())
    setSeletorAberto(aberto => !aberto)
  }

  const abrirCategoriaNasTransacoes = (nome: string) => {
    setBusca(nome === 'Sem categoria' ? '' : nome)
    setFiltroTipo(tipoCategoria)
    setPagina('transacoes')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /* ---------------- Renderização ---------------- */

  if (carregando) return <div className="fin-loading">Carregando suas finanças...</div>

  const rotuloPeriodo = `${MESES[mesSelecionado.getMonth()]} ${mesSelecionado.getFullYear()}`
  const iniciais = (nomeUsuario || 'U')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(parte => parte[0]?.toUpperCase())
    .join('')

  const itensMenu = [
    { id: 'inicio' as const, nome: 'Visão geral', icone: LayoutDashboard },
    { id: 'transacoes' as const, nome: 'Transações', icone: List },
    { id: 'reserva' as const, nome: NOME_RESERVA, icone: PiggyBank }
  ]

  const tituloPagina =
    pagina === 'inicio' ? 'Minhas Finanças' : pagina === 'transacoes' ? 'Transações' : NOME_RESERVA

  const subtituloPagina =
    pagina === 'inicio'
      ? 'Acompanhe receitas, despesas e a saúde financeira do consultório.'
      : pagina === 'transacoes'
        ? 'Cadastre e acompanhe suas entradas e saídas.'
        : 'Planeje uma reserva para 12 meses de despesas essenciais.'

  return (
    <div className="fin-page">
      <header className="fin-header">
        <a className="fin-logo" href="/">
          <span>◆</span>Smart<strong>Diet</strong>
        </a>

        <div className="fin-header-center">
          <span>Área financeira</span>
          <strong>Minhas Finanças</strong>
        </div>

        <div className="fin-header-actions">
          <a
            className="fin-back"
            href="/"
            onClick={evento => {
              if (window.history.length > 1) {
                evento.preventDefault()
                window.history.back()
              }
            }}
          >
            <ArrowLeft size={17} />
            <span>Voltar</span>
          </a>
          <div className="fin-avatar" title={nomeUsuario}>{iniciais || 'U'}</div>
        </div>
      </header>

      <div className={`fin-layout ${menuExpandido ? 'fin-expanded' : 'fin-collapsed'}`}>
        <aside
          className="fin-sidebar"
          onMouseEnter={() => setMenuExpandido(true)}
          onMouseLeave={() => setMenuExpandido(false)}
        >
          <nav aria-label="Menu financeiro">
            {itensMenu.map(item => {
              const Icone = item.icone
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`fin-nav-item ${pagina === item.id ? 'active' : ''}`}
                  onClick={() => setPagina(item.id)}
                  title={item.nome}
                >
                  <Icone />
                  <span>{item.nome}</span>
                </button>
              )
            })}

            <button
              type="button"
              className="fin-nav-item fin-nav-icon-only"
              onClick={() => setAviso('Open Finance: em desenvolvimento. Em breve você poderá conectar suas contas bancárias.')}
              title="Open Finance (em desenvolvimento)"
              aria-label="Open Finance (em desenvolvimento)"
            >
              <Landmark />
            </button>

            <div className="fin-menu-divider" />

            <button type="button" className="fin-nav-item" onClick={() => abrirModal('despesa')} title="Novo lançamento">
              <Plus />
              <span>Novo lançamento</span>
            </button>
          </nav>

          <button
            type="button"
            className="fin-sidebar-bottom"
            onClick={() => setMenuExpandido(atual => !atual)}
            aria-label={menuExpandido ? 'Recolher menu' : 'Expandir menu'}
          >
            <ChevronsRight size={20} />
          </button>
        </aside>

        <main className="fin-main">
          {erro && (
            <div className="fin-error">
              <span>{erro}</span>
              <button type="button" onClick={() => setErro('')} aria-label="Fechar aviso"><X size={16} /></button>
            </div>
          )}

          {aviso && (
            <div className="fin-notice">
              <span>{aviso}</span>
              <button type="button" onClick={() => setAviso('')} aria-label="Fechar aviso"><X size={16} /></button>
            </div>
          )}

          <div className="fin-page-heading">
            <div>
              <h1>{tituloPagina}</h1>
              <p>{subtituloPagina}</p>
            </div>

            <div className="fin-period-wrapper">
              <div className="fin-period">
                <button type="button" onClick={() => setMesSelecionado(atual => alterarMes(atual, -1))} aria-label="Mês anterior">
                  <ChevronLeft size={18} />
                </button>

                <button type="button" className="fin-period-label" onClick={abrirSeletor} aria-expanded={seletorAberto}>
                  <CalendarDays size={16} />
                  {rotuloPeriodo}
                  <ChevronDown size={15} />
                </button>

                <button type="button" onClick={() => setMesSelecionado(atual => alterarMes(atual, 1))} aria-label="Próximo mês">
                  <ChevronRight size={18} />
                </button>
              </div>

              {seletorAberto && (
                <div className="fin-period-dropdown">
                  <div className="fin-period-year">
                    <button type="button" onClick={() => setAnoSeletor(ano => ano - 1)} aria-label="Ano anterior">
                      <ChevronLeft size={16} />
                    </button>
                    <strong>{anoSeletor}</strong>
                    <button type="button" onClick={() => setAnoSeletor(ano => ano + 1)} aria-label="Próximo ano">
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  <div className="fin-period-months">
                    {MESES_CURTOS.map((mes, indice) => {
                      const ativo =
                        mesSelecionado.getMonth() === indice && mesSelecionado.getFullYear() === anoSeletor
                      return (
                        <button
                          key={mes}
                          type="button"
                          className={ativo ? 'active' : ''}
                          onClick={() => selecionarMes(indice)}
                        >
                          {mes}
                        </button>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    className="fin-period-today"
                    onClick={() => {
                      const hoje = new Date()
                      setMesSelecionado(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
                      setSeletorAberto(false)
                    }}
                  >
                    Mês atual
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ===================== VISÃO GERAL ===================== */}
          {pagina === 'inicio' && (
            <>
              <section className="fin-indicators">
                <article className="fin-card fin-indicator">
                  <div className="fin-card-title"><span>Resultado operacional do mês</span><Scale size={17} /></div>
                  <strong className={resultadoMes >= 0 ? 'fin-green' : 'fin-red'}>{moeda(resultadoMes)}</strong>
                  <p>Receitas menos despesas</p>
                  <div className="fin-card-extra">
                    <span><PiggyBank size={13} /> Na {NOME_RESERVA.toLowerCase()}</span>
                    <strong>{moeda(aportesReservaMes)}</strong>
                  </div>
                </article>

                <article className="fin-card fin-indicator">
                  <div className="fin-card-title"><span>Receitas</span><ArrowDownLeft size={17} /></div>
                  <strong className="fin-green">{moeda(totaisMes.receitas)}</strong>
                  <p>Entradas do período</p>
                </article>

                <article className="fin-card fin-indicator">
                  <div className="fin-card-title"><span>Despesas</span><ArrowUpRight size={17} /></div>
                  <strong className="fin-red">{moeda(despesasSemReserva)}</strong>
                  <p>Saídas do período</p>
                </article>

                <article className="fin-card fin-indicator">
                  <div className="fin-card-title"><span>{NOME_RESERVA}</span><ShieldCheck size={17} /></div>
                  <strong className="fin-purple">{moeda(reserva.alocado)}</strong>
                  <p className="fin-reserve-label">Total alocado</p>
                  <div
                    className="fin-reserve-progress"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(reserva.percentual)}
                  >
                    <div style={{ width: `${reserva.percentual}%` }} />
                  </div>
                  <div className="fin-reserve-meta">
                    <span>Meta: {reserva.mesesComDados ? moeda(reserva.meta) : 'sem dados'}</span>
                    <strong>{reserva.percentual.toFixed(0)}%</strong>
                  </div>
                </article>
              </section>

              <section className="fin-dashboard-grid">
                <article className="fin-card fin-calendar-card">
                  <div className="fin-section-title">
                    <div>
                      <h2>Calendário</h2>
                      <p>Movimentações por dia</p>
                    </div>
                    <CalendarDays size={21} />
                  </div>

                  <div className="fin-calendar-summary">
                    <div>
                      <span>Receitas</span>
                      <strong className="fin-green">{moeda(totaisMes.receitas)}</strong>
                    </div>
                    <div>
                      <span>Despesas</span>
                      <strong className="fin-red">{moeda(totaisMes.despesas)}</strong>
                    </div>
                  </div>

                  <div className="fin-calendar">
                    {DIAS_SEMANA.map(dia => (
                      <div key={dia} className="fin-calendar-weekday">{dia}</div>
                    ))}

                    {calendario.map((celula, indice) =>
                      celula.dia === null ? (
                        <div key={`vazio-${indice}`} className="fin-calendar-day empty" />
                      ) : (
                        <div key={celula.dia} className="fin-calendar-day">
                          <span>{celula.dia}</span>
                          {celula.totais && (
                            <div className="fin-day-values">
                              {celula.totais.receitas > 0 && (
                                <small className="fin-green">+{moedaCurta(celula.totais.receitas)}</small>
                              )}
                              {celula.totais.despesas > 0 && (
                                <small className="fin-red">-{moedaCurta(celula.totais.despesas)}</small>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </article>

                <article className="fin-card fin-categories-card">
                  <div className="fin-section-title">
                    <div>
                      <h2>Categorias</h2>
                      <p>Distribuição no mês · clique para ver as transações</p>
                    </div>
                    <Wallet size={21} />
                  </div>

                  <div className="fin-segmented">
                    <button
                      type="button"
                      className={tipoCategoria === 'despesa' ? 'selected' : ''}
                      onClick={() => setTipoCategoria('despesa')}
                    >
                      Despesas
                    </button>
                    <button
                      type="button"
                      className={tipoCategoria === 'receita' ? 'selected' : ''}
                      onClick={() => setTipoCategoria('receita')}
                    >
                      Receitas
                    </button>
                  </div>

                  <div className="fin-categories-total">{moeda(categorias.total)}</div>

                  {categorias.lista.length === 0 ? (
                    <div className="fin-empty-state">Nenhum lançamento nesta categoria no período.</div>
                  ) : (
                    <div className="fin-category-list">
                      {categorias.lista.map(item => (
                        <button
                          key={item.nome}
                          type="button"
                          className="fin-category-row fin-category-link"
                          title={`Ver transações de ${item.nome}`}
                          onClick={() => abrirCategoriaNasTransacoes(item.nome)}
                        >
                          <div className="fin-category-name">
                            <i style={{ background: item.cor }} />
                            {item.nome}
                          </div>
                          <div className="fin-progress">
                            <div style={{ width: `${item.percentual}%`, background: item.cor }} />
                          </div>
                          <strong>{moeda(item.valor)}</strong>
                          <small>{item.percentual.toFixed(0)}%</small>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              </section>

              <article className="fin-card fin-history">
                <div className="fin-section-title">
                  <div>
                    <h2>Histórico</h2>
                    <p>Receitas, despesas e reserva dos últimos {periodoHistorico} meses</p>
                  </div>

                  <div className="fin-history-periods">
                    {([6, 12] as PeriodoHistorico[]).map(periodo => (
                      <button
                        key={periodo}
                        type="button"
                        className={periodoHistorico === periodo ? 'active' : ''}
                        onClick={() => setPeriodoHistorico(periodo)}
                      >
                        {periodo} meses
                      </button>
                    ))}
                  </div>
                </div>

                <div className="fin-chart">
                  {historico.dados.map(item => (
                    <div key={item.rotulo} className="fin-chart-group">
                      <div className="fin-chart-bars">
                        <div
                          className="fin-chart-bar receita"
                          style={{ height: `${(item.receitas / historico.maximo) * 100}%` }}
                          title={`Receitas: ${moeda(item.receitas)}`}
                        />
                        <div
                          className="fin-chart-stack"
                          style={{ height: `${((item.despesas + item.reserva) / historico.maximo) * 100}%` }}
                        >
                          {item.reserva > 0 && (
                            <div
                              className="fin-chart-segment reserva"
                              style={{ flexGrow: item.reserva }}
                              title={`${NOME_RESERVA}: ${moeda(item.reserva)}`}
                            />
                          )}
                          {item.despesas > 0 && (
                            <div
                              className="fin-chart-segment despesa"
                              style={{ flexGrow: item.despesas }}
                              title={`Despesas: ${moeda(item.despesas)}`}
                            />
                          )}
                        </div>
                      </div>
                      <span>{item.rotulo}</span>
                    </div>
                  ))}
                </div>

                <div className="fin-chart-legend">
                  <span><i className="receita" />Receitas</span>
                  <span><i className="despesa" />Despesas</span>
                  <span><i className="reserva" />{NOME_RESERVA}</span>
                </div>

                <button type="button" className="fin-text-link" onClick={() => setPagina('transacoes')}>
                  Ver transações <ChevronRight size={16} />
                </button>
              </article>
            </>
          )}

          {/* ===================== TRANSAÇÕES ===================== */}
          {pagina === 'transacoes' && (
            <>
              <div className="fin-transactions-toolbar">
                <label className="fin-search">
                  <Search size={17} />
                  <input
                    type="search"
                    placeholder="Buscar por descrição, categoria, conta ou paciente"
                    value={busca}
                    onChange={evento => setBusca(evento.target.value)}
                  />
                </label>

                <select
                  value={filtroTipo}
                  onChange={evento => setFiltroTipo(evento.target.value as 'todos' | TipoLancamento)}
                  aria-label="Filtrar por tipo"
                >
                  <option value="todos">Todos</option>
                  <option value="receita">Entradas</option>
                  <option value="despesa">Saídas</option>
                </select>

                <button type="button" className="fin-primary-button" onClick={() => abrirModal('despesa')}>
                  <Plus size={17} /> Lançamento manual
                </button>
              </div>

              <article className="fin-card fin-table-card">
                <div className="fin-table-heading">
                  <h2>Lançamentos de {rotuloPeriodo}</h2>
                  <span>{lancamentosFiltrados.length} registro(s)</span>
                </div>

                {lancamentosFiltrados.length === 0 ? (
                  <div className="fin-empty-state">Nenhum lançamento encontrado neste período.</div>
                ) : (
                  <div className="fin-table-scroll">
                    <table className="fin-table">
                      <thead>
                        <tr>
                          <th>Data</th>
                          <th>Descrição</th>
                          <th>Categoria</th>
                          <th>Meta</th>
                          <th>Valor</th>
                          <th aria-label="Ações" />
                        </tr>
                      </thead>
                      <tbody>
                        {lancamentosFiltrados.map(item => {
                          const tipo = obterTipo(item.tipo)
                          const paciente = item.paciente_id ? pacientesPorId.get(item.paciente_id) : undefined
                          return (
                            <tr key={item.id}>
                              <td>{formatarData(item.data_lancamento)}</td>
                              <td>
                                <div className="fin-description">
                                  {item.descricao}
                                  {item.recorrencia_id && (
                                    <span
                                      className="fin-recurring-tag"
                                      title={item.recorrencia_fim ? `Até ${formatarData(item.recorrencia_fim)}` : 'Recorrente'}
                                    >
                                      <Repeat size={11} /> Recorrente
                                    </span>
                                  )}
                                </div>
                                {paciente && (
                                  <small className="fin-table-sub fin-table-patient">
                                    <UserRound size={11} /> {paciente.nome}
                                  </small>
                                )}
                                {item.conta && <small className="fin-table-sub">{item.conta}</small>}
                              </td>
                              <td>
                                {item.categoria ? <span className="fin-category-badge">{item.categoria}</span> : '—'}
                              </td>
                              <td>{nomeMeta(item.classificacao) || '—'}</td>
                              <td className={tipo === 'receita' ? 'fin-green' : 'fin-red'}>
                                <strong>{tipo === 'receita' ? '+' : '-'} {moeda(valorAbsoluto(item))}</strong>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="fin-delete-button"
                                  onClick={() => excluirLancamento(item)}
                                  aria-label={`Excluir ${item.descricao}`}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            </>
          )}

          {/* ===================== RESERVA DE SEGURANÇA ===================== */}
          {pagina === 'reserva' && (
            <section className="fin-reserve">
              <div className="fin-card fin-reserve-hero">
                <div className="fin-reserve-icon"><PiggyBank size={28} /></div>
                <h2>Sua segurança financeira</h2>
                <p>Planeje uma reserva equivalente a 12 meses de despesas essenciais do consultório.</p>

                <div className="fin-reserve-target">
                  <span>Total alocado</span>
                  <strong>{moeda(reserva.alocado)}</strong>
                </div>

                <div className="fin-reserve-progress fin-reserve-progress-lg">
                  <div style={{ width: `${reserva.percentual}%` }} />
                </div>
                <div className="fin-reserve-meta">
                  <span>Meta: {reserva.mesesComDados ? moeda(reserva.meta) : 'sem dados suficientes'}</span>
                  <strong>{reserva.percentual.toFixed(0)}%</strong>
                </div>
              </div>

              <div className="fin-reserve-grid">
                <article className="fin-card">
                  <Wallet size={22} />
                  <h3>Despesa essencial média</h3>
                  <strong>{moeda(reserva.media)}</strong>
                  <p>Média dos meses com despesas essenciais registradas.</p>
                </article>

                <article className="fin-card">
                  <CalendarDays size={22} />
                  <h3>Meses com dados</h3>
                  <strong>{reserva.mesesComDados} de 12</strong>
                  <p>Quanto mais meses registrados, mais precisa é a meta.</p>
                </article>

                <article className="fin-card">
                  <ShieldCheck size={22} />
                  <h3>Falta para a meta</h3>
                  <strong>{moeda(reserva.falta)}</strong>
                  <p>Diferença entre a meta e o total já alocado.</p>
                </article>
              </div>

              <div className="fin-card fin-reserve-info">
                <Info size={22} />
                <div>
                  <h3>Como funciona</h3>
                  <p>
                    A meta considera as categorias essenciais (aluguel, contas de consumo, internet e telefone,
                    softwares e assinaturas, impostos e materiais) dos últimos 12 meses. Meses sem lançamentos não
                    contam como despesa zero. Para alocar dinheiro na reserva, cadastre uma saída e escolha a meta
                    “{NOME_RESERVA}”. Esses aportes não entram no cálculo das despesas essenciais.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="fin-primary-button fin-reserve-add"
                onClick={() => {
                  abrirModal('despesa')
                  setFormulario(atual => ({ ...atual, classificacao: ID_RESERVA, descricao: `Aporte - ${NOME_RESERVA}` }))
                }}
              >
                <Plus size={17} /> Registrar aporte na reserva
              </button>
            </section>
          )}
        </main>
      </div>

      {/* ===================== IDEIAS E BUGS ===================== */}
      <button type="button" className="fin-feedback-tab" onClick={() => setFeedbackAberto(true)}>
        Ideias e bugs
      </button>

      {feedbackAberto && (
        <div className="fin-feedback-overlay" onClick={() => setFeedbackAberto(false)}>
          <aside className="fin-feedback-panel" onClick={evento => evento.stopPropagation()} aria-label="Ideias e bugs">
            <div className="fin-modal-header">
              <h2>Ideias e bugs</h2>
              <button type="button" onClick={() => setFeedbackAberto(false)} aria-label="Fechar"><X size={20} /></button>
            </div>

            <form onSubmit={enviarFeedback}>
              <div className="fin-type-selector fin-feedback-types">
                <button
                  type="button"
                  className={tipoFeedback === 'ideia' ? 'active ideia' : ''}
                  onClick={() => setTipoFeedback('ideia')}
                >
                  <Lightbulb size={15} /> Ideia
                </button>
                <button
                  type="button"
                  className={tipoFeedback === 'bug' ? 'active bug' : ''}
                  onClick={() => setTipoFeedback('bug')}
                >
                  <Bug size={15} /> Bug
                </button>
              </div>

              <label className="fin-form-field">
                {tipoFeedback === 'ideia' ? 'Conte sua ideia' : 'Descreva o problema'}
                <textarea
                  rows={6}
                  value={mensagemFeedback}
                  onChange={evento => setMensagemFeedback(evento.target.value)}
                  placeholder={
                    tipoFeedback === 'ideia'
                      ? 'O que ajudaria você no dia a dia?'
                      : 'O que aconteceu e como reproduzir o erro?'
                  }
                />
              </label>

              {statusFeedback && <p className="fin-feedback-status">{statusFeedback}</p>}

              <button type="submit" className="fin-primary-button fin-full" disabled={enviandoFeedback}>
                {enviandoFeedback ? 'Enviando...' : 'Enviar'}
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* ===================== MODAL LANÇAMENTO MANUAL ===================== */}
      {modalAberto && (
        <div className="fin-modal-overlay" onClick={fecharModal}>
          <div
            className="fin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fin-modal-titulo"
            onClick={evento => evento.stopPropagation()}
          >
            <div className="fin-modal-header">
              <h2 id="fin-modal-titulo">Lançamento manual</h2>
              <button type="button" onClick={fecharModal} aria-label="Fechar"><X size={20} /></button>
            </div>

            <form onSubmit={salvarLancamento} noValidate>
              <div className={`fin-help ${ajudaAberta ? 'open' : ''}`}>
                <button type="button" className="fin-help-toggle" onClick={alternarAjuda} aria-expanded={ajudaAberta}>
                  <Info size={15} />
                  <span>Como fazer um lançamento</span>
                  <ChevronDown size={15} />
                </button>

                {ajudaAberta && (
                  <ol>
                    <li>Escolha <strong>Entrada</strong> (dinheiro que entrou) ou <strong>Saída</strong> (dinheiro que saiu).</li>
                    <li>Nas entradas, você pode <strong>vincular um paciente</strong> já cadastrado (busque pelo nome ou CPF).</li>
                    <li>Preencha <strong>valor</strong>, <strong>data</strong> e uma <strong>descrição</strong> curta.</li>
                    <li>Em <strong>Categoria</strong>, escolha da lista ou digite um nome novo e pressione <strong>Enter</strong>.</li>
                    <li>Nas saídas, marque a <strong>META</strong>. Use “{NOME_RESERVA}” para guardar dinheiro na reserva.</li>
                    <li>Contas fixas, como aluguel? Marque <strong>Despesa recorrente</strong> e escolha até quando repetir.</li>
                    <li>Em <strong>Inserir detalhes</strong>, informe a conta usada (ex.: Pix, Conta PJ) e o mês de referência.</li>
                  </ol>
                )}
              </div>

              <div className="fin-type-selector">
                <button
                  type="button"
                  className={formulario.tipo === 'receita' ? 'active receita' : ''}
                  onClick={() => alterarTipoFormulario('receita')}
                >
                  Entrada
                </button>
                <button
                  type="button"
                  className={formulario.tipo === 'despesa' ? 'active despesa' : ''}
                  onClick={() => alterarTipoFormulario('despesa')}
                >
                  Saída
                </button>
              </div>

              {formulario.tipo === 'receita' && (
                <div className="fin-form-field">
                  <span>Paciente (opcional)</span>

                  {pacienteSelecionado ? (
                    <div className="fin-patient-card">
                      <div className="fin-patient-avatar"><UserRound size={18} /></div>
                      <dl>
                        <div>
                          <dt>Nome completo</dt>
                          <dd>{pacienteSelecionado.nome}</dd>
                        </div>
                        <div>
                          <dt>CPF</dt>
                          <dd>{formatarCPF(pacienteSelecionado.cpf)}</dd>
                        </div>
                        <div>
                          <dt>Nascimento</dt>
                          <dd>{formatarData(pacienteSelecionado.dataNascimento)}</dd>
                        </div>
                      </dl>
                      <button type="button" className="fin-patient-remove" onClick={removerPaciente} aria-label="Remover paciente">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="fin-category-picker">
                      <input
                        value={buscaPaciente}
                        placeholder={pacientes.length ? 'Buscar paciente pelo nome ou CPF' : 'Nenhum paciente cadastrado'}
                        disabled={!pacientes.length}
                        onFocus={() => setListaPacientesAberta(true)}
                        onClick={() => setListaPacientesAberta(true)}
                        onBlur={() => window.setTimeout(() => setListaPacientesAberta(false), 150)}
                        onChange={evento => {
                          setBuscaPaciente(evento.target.value)
                          setListaPacientesAberta(true)
                        }}
                        onKeyDown={evento => {
                          if (evento.key === 'Enter') {
                            evento.preventDefault()
                            if (pacientesFiltrados[0]) escolherPaciente(pacientesFiltrados[0])
                          }
                        }}
                      />

                      <button
                        type="button"
                        className="fin-picker-arrow"
                        tabIndex={-1}
                        aria-label="Mostrar pacientes"
                        disabled={!pacientes.length}
                        onMouseDown={evento => evento.preventDefault()}
                        onClick={() => setListaPacientesAberta(atual => !atual)}
                      >
                        <ChevronDown size={16} />
                      </button>

                      {listaPacientesAberta && pacientes.length > 0 && (
                        <div className="fin-category-options">
                          {pacientesFiltrados.map(paciente => (
                            <button
                              key={paciente.id}
                              type="button"
                              className="fin-patient-option"
                              onMouseDown={evento => evento.preventDefault()}
                              onClick={() => escolherPaciente(paciente)}
                            >
                              <strong>{paciente.nome}</strong>
                              <small>
                                CPF {formatarCPF(paciente.cpf)} · Nasc. {formatarData(paciente.dataNascimento)}
                              </small>
                            </button>
                          ))}

                          {!pacientesFiltrados.length && (
                            <div className="fin-category-empty">Nenhum paciente encontrado.</div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="fin-form-grid">
                <label>
                  <span>Valor <em>*</em></span>
                  <input
                    inputMode="numeric"
                    value={formatarCentavos(formulario.valorCentavos)}
                    onChange={evento => alterarValor(evento.target.value)}
                    aria-label="Valor"
                  />
                </label>

                <label>
                  <span>Data <em>*</em></span>
                  <input
                    type="date"
                    value={formulario.data}
                    onChange={evento => setFormulario(atual => ({ ...atual, data: evento.target.value }))}
                  />
                </label>
              </div>

              <label className="fin-form-field">
                <span>Descrição <em>*</em></span>
                <input
                  value={formulario.descricao}
                  maxLength={120}
                  placeholder="Descreva a transação"
                  onChange={evento => setFormulario(atual => ({ ...atual, descricao: evento.target.value }))}
                />
              </label>

              <div className="fin-form-field">
                <span>Categoria</span>
                <div className="fin-category-picker">
                  <input
                    value={buscaCategoria}
                    placeholder={
                      formulario.tipo === 'receita'
                        ? 'Ex.: Consultas — escolha ou digite uma nova'
                        : 'Ex.: Aluguel — escolha ou digite uma nova'
                    }
                    onFocus={() => setListaCategoriasAberta(true)}
                    onClick={() => setListaCategoriasAberta(true)}
                    onBlur={() => window.setTimeout(() => setListaCategoriasAberta(false), 150)}
                    onChange={evento => {
                      setBuscaCategoria(evento.target.value)
                      setFormulario(atual => ({ ...atual, categoria: '' }))
                      setListaCategoriasAberta(true)
                    }}
                    onKeyDown={evento => {
                      if (evento.key === 'Enter') {
                        evento.preventDefault()
                        if (opcoesCategoria.podeCriar) criarCategoria()
                        else if (opcoesCategoria.filtradas[0]) escolherCategoria(opcoesCategoria.filtradas[0])
                      }
                    }}
                  />

                  <button
                    type="button"
                    className="fin-picker-arrow"
                    tabIndex={-1}
                    aria-label="Mostrar categorias"
                    onMouseDown={evento => evento.preventDefault()}
                    onClick={() => setListaCategoriasAberta(atual => !atual)}
                  >
                    <ChevronDown size={16} />
                  </button>

                  {listaCategoriasAberta && (
                    <div className="fin-category-options">
                      {opcoesCategoria.filtradas.map(nome => (
                        <button
                          key={nome}
                          type="button"
                          className={formulario.categoria === nome ? 'selected' : ''}
                          onMouseDown={evento => evento.preventDefault()}
                          onClick={() => escolherCategoria(nome)}
                        >
                          {nome}
                          {formulario.categoria === nome && <Check size={14} />}
                        </button>
                      ))}

                      {opcoesCategoria.podeCriar && (
                        <button
                          type="button"
                          className="fin-category-create"
                          onMouseDown={evento => evento.preventDefault()}
                          onClick={criarCategoria}
                        >
                          <Plus size={14} /> Criar “{buscaCategoria.trim()}”
                        </button>
                      )}

                      {!opcoesCategoria.filtradas.length && !opcoesCategoria.podeCriar && (
                        <div className="fin-category-empty">Digite para criar uma categoria.</div>
                      )}
                    </div>
                  )}
                </div>
                <small className="fin-field-hint">Não achou? Digite o nome e pressione Enter para criar a sua categoria.</small>
              </div>

              {formulario.tipo === 'despesa' && (
                <>
                  <div className="fin-form-field">
                    <span>Meta</span>
                    <div className="fin-goal-chips">
                      {METAS_DESPESA.map(meta => {
                        const ativo = formulario.classificacao === meta.id
                        return (
                          <button
                            key={meta.id || 'sem-meta'}
                            type="button"
                            className={`fin-goal-chip ${ativo ? 'active' : ''}`}
                            onClick={() => setFormulario(atual => ({ ...atual, classificacao: meta.id }))}
                            aria-pressed={ativo}
                          >
                            {meta.cor ? <i style={{ background: meta.cor }} /> : ativo ? <Check size={13} /> : null}
                            {meta.nome}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className={`fin-recurrence ${formulario.recorrente ? 'active' : ''}`}>
                    <label className="fin-checkbox">
                      <input
                        type="checkbox"
                        checked={formulario.recorrente}
                        onChange={evento =>
                          setFormulario(atual => ({
                            ...atual,
                            recorrente: evento.target.checked,
                            recorrenciaFim: evento.target.checked ? atual.recorrenciaFim : ''
                          }))
                        }
                      />
                      <span>
                        <strong><Repeat size={13} /> Despesa recorrente</strong>
                        <small>Repete todo mês no mesmo dia (ex.: aluguel)</small>
                      </span>
                    </label>

                    {formulario.recorrente && (
                      <div className="fin-recurrence-end">
                        <label>
                          <span>Repetir até <em>*</em></span>
                          <input
                            type="date"
                            min={formulario.data}
                            value={formulario.recorrenciaFim}
                            onChange={evento =>
                              setFormulario(atual => ({ ...atual, recorrenciaFim: evento.target.value }))
                            }
                          />
                        </label>
                        <p>
                          {datasRecorrencia.length
                            ? `Serão criados ${datasRecorrencia.length} lançamento(s) mensais${
                                datasRecorrencia.length === MAX_RECORRENCIAS ? ' (limite máximo)' : ''
                              }.`
                            : 'Selecione uma data final posterior à data do lançamento.'}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              <button
                type="button"
                className={`fin-details-toggle ${detalhesAbertos ? 'open' : ''}`}
                onClick={() => setDetalhesAbertos(atual => !atual)}
                aria-expanded={detalhesAbertos}
              >
                <ChevronRight size={16} />
                <span>
                  <strong>Inserir detalhes</strong>
                  <small>Conta, mês de referência, observações e contabilização</small>
                </span>
              </button>

              {detalhesAbertos && (
                <div className="fin-details">
                  <div className="fin-form-grid">
                    <div className="fin-form-field fin-field-in-grid">
                      <span>Conta</span>
                      <div className="fin-category-picker">
                        <input
                          value={formulario.conta}
                          placeholder="Escolha ou digite uma conta"
                          onFocus={() => setListaContasAberta(true)}
                          onClick={() => setListaContasAberta(true)}
                          onBlur={() => window.setTimeout(() => setListaContasAberta(false), 150)}
                          onChange={evento => {
                            setFormulario(atual => ({ ...atual, conta: evento.target.value }))
                            setListaContasAberta(true)
                          }}
                          onKeyDown={evento => {
                            if (evento.key === 'Enter') {
                              evento.preventDefault()
                              if (opcoesConta.podeCriar) criarConta()
                              else if (opcoesConta.filtradas[0]) escolherConta(opcoesConta.filtradas[0])
                            }
                          }}
                        />

                        <button
                          type="button"
                          className="fin-picker-arrow"
                          tabIndex={-1}
                          aria-label="Mostrar contas"
                          onMouseDown={evento => evento.preventDefault()}
                          onClick={() => setListaContasAberta(atual => !atual)}
                        >
                          <ChevronDown size={16} />
                        </button>

                        {listaContasAberta && (
                          <div className="fin-category-options">
                            {opcoesConta.filtradas.map(nome => (
                              <button
                                key={nome}
                                type="button"
                                className={formulario.conta === nome ? 'selected' : ''}
                                onMouseDown={evento => evento.preventDefault()}
                                onClick={() => escolherConta(nome)}
                              >
                                {nome}
                                {formulario.conta === nome && <Check size={14} />}
                              </button>
                            ))}

                            {opcoesConta.podeCriar && (
                              <button
                                type="button"
                                className="fin-category-create"
                                onMouseDown={evento => evento.preventDefault()}
                                onClick={criarConta}
                              >
                                <Plus size={14} /> Criar “{formulario.conta.trim()}”
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <label>
                      <span>Mês de referência</span>
                      <input
                        type="month"
                        value={formulario.mesReferencia}
                        onChange={evento => setFormulario(atual => ({ ...atual, mesReferencia: evento.target.value }))}
                      />
                    </label>
                  </div>

                  <label className="fin-form-field">
                    <span>Observações</span>
                    <textarea
                      rows={3}
                      value={formulario.observacoes}
                      onChange={evento => setFormulario(atual => ({ ...atual, observacoes: evento.target.value }))}
                    />
                  </label>

                  <label className="fin-checkbox fin-checkbox-simple">
                    <input
                      type="checkbox"
                      checked={formulario.ocultarRelatorios}
                      onChange={evento =>
                        setFormulario(atual => ({ ...atual, ocultarRelatorios: evento.target.checked }))
                      }
                    />
                    <span>Não contabilizar nos relatórios</span>
                  </label>
                </div>
              )}

              {erroFormulario && <div className="fin-error fin-form-error">{erroFormulario}</div>}

              <div className="fin-modal-actions">
                <button type="button" className="fin-secondary-button" onClick={fecharModal} disabled={salvando}>
                  Cancelar
                </button>
                <button type="submit" className="fin-primary-button" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar lançamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
