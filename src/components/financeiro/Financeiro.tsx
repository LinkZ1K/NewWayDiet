import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight,
  BarChart3, CalendarDays, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardList, Home, Landmark, Menu, PiggyBank, Plus, Search,
  ShieldCheck, Tag, Trash2, Wallet, X
} from 'lucide-react'
import { supabase } from '../../Lib/supabase'
import './Financeiro.css'

type TipoLancamento = 'receita' | 'despesa'
type PaginaFinanceira = 'inicio' | 'transacoes' | 'reserva'
type Lancamento = {
  id: string
  profissional_id: string
  tipo: string
  descricao: string
  valor: number
  data_lancamento: string
  categoria: string | null
  criado_em?: string
}
type Formulario = {
  tipo: TipoLancamento
  valor: string
  data: string
  descricao: string
  categoria: string
}
type Totais = { receitas: number; despesas: number }

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB']
const CATEGORIAS_RECEITAS = ['Consultas', 'Acompanhamentos', 'Planos nutricionais', 'Palestras', 'Cursos', 'Outros recebimentos']
const CATEGORIAS_DESPESAS = ['Aluguel', 'Energia e água', 'Internet e telefone', 'Softwares', 'Materiais', 'Marketing', 'Impostos', 'Contabilidade', 'Equipamentos', 'Educação profissional', 'Outras despesas']
const CATEGORIAS_ESSENCIAIS = new Set(['Aluguel', 'Energia e água', 'Internet e telefone', 'Softwares', 'Impostos', 'Contabilidade'].map(x => x.toLowerCase()))
const CORES = ['#159b78', '#f2bd4c', '#6c5bd4', '#3b82f6', '#f97316']

function moeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isFinite(valor) ? valor : 0)
}
function dataLocal(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}
function dataBrasileira(data: string): string {
  const partes = data.split('-')
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : data
}
function alterarMes(data: Date, quantidade: number): Date {
  return new Date(data.getFullYear(), data.getMonth() + quantidade, 1)
}
function chaveMes(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`
}
function obterTipo(tipo: string): TipoLancamento | null {
  const t = tipo.trim().toLowerCase()
  if (t === 'receita' || t === 'entrada') return 'receita'
  if (t === 'despesa' || t === 'saida' || t === 'saída') return 'despesa'
  return null
}
function somarLancamentos(lancamentos: Lancamento[]): Totais {
  return lancamentos.reduce<Totais>((total, lancamento) => {
    const tipo = obterTipo(lancamento.tipo)
    const valor = Math.abs(Number(lancamento.valor) || 0)
    if (tipo === 'receita') total.receitas += valor
    if (tipo === 'despesa') total.despesas += valor
    return total
  }, { receitas: 0, despesas: 0 })
}
function obterNome(usuario: User | null): string {
  if (!usuario) return 'Profissional'
  const m = usuario.user_metadata || {}
  const nome = String(m.primeiro_nome ?? m.first_name ?? m.nome ?? m.full_name ?? 'Profissional').trim()
  return nome.split(' ')[0] || 'Profissional'
}
function formularioInicial(): Formulario {
  return { tipo: 'despesa', valor: '', data: dataLocal(new Date()), descricao: '', categoria: '' }
}

export default function Financeiro() {
  const [usuario, setUsuario] = useState<User | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [excluindoId, setExcluindoId] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [menuExpandido, setMenuExpandido] = useState(true)
  const [pagina, setPagina] = useState<PaginaFinanceira>('inicio')
  const [mesSelecionado, setMesSelecionado] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [periodoGrafico, setPeriodoGrafico] = useState<3 | 6 | 12>(6)
  const [tipoCategoria, setTipoCategoria] = useState<TipoLancamento>('despesa')
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([])
  const [pesquisa, setPesquisa] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [modalAberto, setModalAberto] = useState(false)
  const [formulario, setFormulario] = useState<Formulario>(formularioInicial)

  const carregarLancamentos = useCallback(async (idUsuario: string): Promise<Lancamento[]> => {
    const registros: Lancamento[] = []
    const tamanhoPagina = 1000
    for (let paginaAtual = 0; ; paginaAtual++) {
      const inicio = paginaAtual * tamanhoPagina
      const { data, error } = await supabase
        .from('RegistrosFinanceiros')
        .select('id, profissional_id, tipo, descricao, valor, data_lancamento, categoria, criado_em')
        .eq('profissional_id', idUsuario)
        .order('data_lancamento', { ascending: false })
        .order('id', { ascending: false })
        .range(inicio, inicio + tamanhoPagina - 1)
      if (error) throw error
      const lote = (data || []) as Lancamento[]
      registros.push(...lote)
      if (lote.length < tamanhoPagina) break
    }
    return registros
  }, [])

  useEffect(() => {
    let ativo = true
    async function iniciar() {
      try {
        const { data, error } = await supabase.auth.getUser()
        if (error || !data.user) {
          window.location.replace('/login')
          return
        }
        if (!ativo) return
        setUsuario(data.user)
        const registros = await carregarLancamentos(data.user.id)
        if (ativo) setLancamentos(registros)
      } catch (e) {
        if (ativo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar os dados financeiros.')
      } finally {
        if (ativo) setCarregando(false)
      }
    }
    void iniciar()
    return () => { ativo = false }
  }, [carregarLancamentos])

  const lancamentosMes = useMemo(() => {
    const chave = chaveMes(mesSelecionado)
    return lancamentos.filter(item => item.data_lancamento.slice(0, 7) === chave)
  }, [lancamentos, mesSelecionado])
  const totaisMes = useMemo(() => somarLancamentos(lancamentosMes), [lancamentosMes])
  const resultadoMes = totaisMes.receitas - totaisMes.despesas

  const reserva = useMemo(() => {
    const inicio = chaveMes(alterarMes(mesSelecionado, -11))
    const fim = chaveMes(mesSelecionado)
    const essenciais = lancamentos.filter(item =>
      obterTipo(item.tipo) === 'despesa' &&
      CATEGORIAS_ESSENCIAIS.has((item.categoria || '').trim().toLowerCase()) &&
      item.data_lancamento.slice(0, 7) >= inicio && item.data_lancamento.slice(0, 7) <= fim
    )
    const total = essenciais.reduce((soma, item) => soma + Math.abs(Number(item.valor) || 0), 0)
    const mesesComDados = new Set(essenciais.map(item => item.data_lancamento.slice(0, 7))).size
    const media = mesesComDados ? total / mesesComDados : 0
    return { media, meta: media * 12, mesesComDados }
  }, [lancamentos, mesSelecionado])

  const categorias = useMemo(() => {
    const mapa = new Map<string, number>()
    lancamentosMes.filter(item => obterTipo(item.tipo) === tipoCategoria).forEach(item => {
      const nome = item.categoria?.trim() || 'Sem categoria'
      mapa.set(nome, (mapa.get(nome) || 0) + Math.abs(Number(item.valor) || 0))
    })
    return [...mapa.entries()].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
  }, [lancamentosMes, tipoCategoria])
  const totalCategorias = categorias.reduce((soma, item) => soma + item.valor, 0)

  const historico = useMemo(() => Array.from({ length: periodoGrafico }, (_, indice) => {
    const data = alterarMes(mesSelecionado, indice - periodoGrafico + 1)
    const chave = chaveMes(data)
    const totais = somarLancamentos(lancamentos.filter(item => item.data_lancamento.slice(0, 7) === chave))
    return { chave, nome: `${MESES[data.getMonth()].slice(0, 3)}/${data.getFullYear()}`, ...totais }
  }), [lancamentos, mesSelecionado, periodoGrafico])
  const maiorValorGrafico = Math.max(1, ...historico.flatMap(item => [item.receitas, item.despesas]))

  const transacoesFiltradas = useMemo(() => {
    const termo = pesquisa.trim().toLowerCase()
    return lancamentosMes.filter(item =>
      (item.descricao.toLowerCase().includes(termo) || (item.categoria || '').toLowerCase().includes(termo)) &&
      (filtroTipo === 'todos' || obterTipo(item.tipo) === filtroTipo)
    )
  }, [lancamentosMes, pesquisa, filtroTipo])

  const calendario = useMemo(() => {
    const ano = mesSelecionado.getFullYear()
    const mes = mesSelecionado.getMonth()
    const dias: Array<number | null> = Array(new Date(ano, mes, 1).getDay()).fill(null)
    for (let dia = 1; dia <= new Date(ano, mes + 1, 0).getDate(); dia++) dias.push(dia)
    return dias
  }, [mesSelecionado])
  const valoresPorDia = useMemo(() => {
    const mapa = new Map<number, Totais>()
    lancamentosMes.forEach(item => {
      const dia = Number(item.data_lancamento.slice(8, 10))
      const atual = mapa.get(dia) || { receitas: 0, despesas: 0 }
      const tipo = obterTipo(item.tipo)
      const valor = Math.abs(Number(item.valor) || 0)
      if (tipo === 'receita') atual.receitas += valor
      if (tipo === 'despesa') atual.despesas += valor
      mapa.set(dia, atual)
    })
    return mapa
  }, [lancamentosMes])

  function abrirLancamento() {
    setFormulario(formularioInicial())
    setErro('')
    setModalAberto(true)
  }
  async function salvarLancamento(adicionarOutro: boolean) {
    if (!usuario || salvando) return
    const valor = Number(formulario.valor.replace(',', '.'))
    const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(formulario.data) && !Number.isNaN(new Date(`${formulario.data}T12:00:00`).getTime())
    if (!Number.isFinite(valor) || valor <= 0 || !formulario.descricao.trim() || !dataValida || !formulario.categoria) {
      setErro('Preencha valor, data, descrição e categoria corretamente.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      const { error } = await supabase.from('RegistrosFinanceiros').insert({
        profissional_id: usuario.id,
        tipo: formulario.tipo,
        descricao: formulario.descricao.trim(),
        valor,
        data_lancamento: formulario.data,
        categoria: formulario.categoria
      })
      if (error) throw error
      const registros = await carregarLancamentos(usuario.id)
      setLancamentos(registros)
      setAviso('Transação cadastrada com sucesso!')
      if (adicionarOutro) setFormulario(formularioInicial())
      else setModalAberto(false)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a transação.')
    } finally {
      setSalvando(false)
    }
  }
  function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void salvarLancamento(false)
  }
  async function excluirLancamento(item: Lancamento) {
    if (!usuario || excluindoId || !window.confirm(`Deseja excluir a transação "${item.descricao}"?`)) return
    setExcluindoId(item.id)
    setErro('')
    try {
      const { data, error } = await supabase.from('RegistrosFinanceiros')
        .delete().eq('id', item.id).eq('profissional_id', usuario.id).select('id')
      if (error) throw error
      if (!data?.length) throw new Error('Exclusão não confirmada. Verifique as permissões da tabela.')
      const registros = await carregarLancamentos(usuario.id)
      setLancamentos(registros)
      setAviso('Transação excluída com sucesso!')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível excluir a transação.')
    } finally {
      setExcluindoId(null)
    }
  }

  const itensMenu = [
    { id: 'inicio' as const, nome: 'Início', icone: Home },
    { id: 'transacoes' as const, nome: 'Transações', icone: ArrowLeftRight },
    { id: 'reserva' as const, nome: 'Reserva de emergência', icone: PiggyBank }
  ]
  if (carregando) return <div className="fin-loading" role="status">Carregando Minhas Finanças...</div>

  return (
    <div className="fin-page">
      <header className="fin-header">
        <a href="/initialpage" className="fin-logo"><span>✳</span>Smart<strong>Diet</strong></a>
        <div className="fin-header-center"><span>Gestão profissional</span><strong>Minhas Finanças</strong></div>
        <div className="fin-header-actions">
          <a href="/initialpage" className="fin-back"><ArrowLeft size={18} /><span>Voltar ao painel</span></a>
          <div className="fin-avatar">{obterNome(usuario).charAt(0).toUpperCase()}</div>
        </div>
      </header>
      <div className={`fin-layout ${menuExpandido ? '' : 'fin-collapsed'}`}>
        <aside className="fin-sidebar">
          <nav aria-label="Menu financeiro">
            {itensMenu.map(item => {
              const Icone = item.icone
              return (
                <button key={item.id} type="button" title={item.nome} className={`fin-nav-item ${pagina === item.id ? 'active' : ''}`}
                  onClick={() => { setPagina(item.id); setErro('') }}>
                  <Icone size={21} />{menuExpandido && <span>{item.nome}</span>}
                </button>
              )
            })}
            <div className="fin-menu-divider" />
            <button type="button" className="fin-nav-item" title="Relatórios" onClick={() => setAviso('Relatórios avançados em desenvolvimento.')}>
              <BarChart3 size={21} />{menuExpandido && <span>Relatórios</span>}
            </button>
            <button type="button" className="fin-nav-item" title="Categorias" onClick={() => {
              setPagina('inicio')
              window.setTimeout(() => document.getElementById('fin-categorias')?.scrollIntoView({ behavior: 'smooth' }), 0)
            }}>
              <Tag size={21} />{menuExpandido && <span>Categorias</span>}
            </button>
          </nav>
          <div className="fin-sidebar-bottom">
            <button type="button" className="fin-nav-item" aria-label={menuExpandido ? 'Recolher menu' : 'Expandir menu'}
              onClick={() => setMenuExpandido(atual => !atual)}>
              {menuExpandido ? <ChevronLeft size={21} /> : <Menu size={21} />}
              {menuExpandido && <span>Recolher menu</span>}
            </button>
          </div>
        </aside>
        <main className="fin-main">
          {aviso && <div className="fin-notice" role="status"><span>{aviso}</span><button type="button" onClick={() => setAviso('')} aria-label="Fechar aviso"><X size={18} /></button></div>}
          {erro && !modalAberto && <div className="fin-error" role="alert">{erro}</div>}
          <div className="fin-page-heading">
            <div>
              <h1>{pagina === 'inicio' ? `Olá, ${obterNome(usuario)}!` : pagina === 'transacoes' ? 'Transações' : 'Reserva de emergência'}</h1>
              <p>{pagina === 'inicio' ? 'Acompanhe a saúde financeira do seu consultório.' : pagina === 'transacoes' ? 'Consulte e organize suas movimentações financeiras.' : 'Planeje a segurança financeira do seu consultório.'}</p>
            </div>
            <div className="fin-period">
              <button type="button" onClick={() => setMesSelecionado(atual => alterarMes(atual, -1))} aria-label="Mês anterior"><ChevronLeft size={20} /></button>
              <div className="fin-period-label"><CalendarDays size={18} /><span>{MESES[mesSelecionado.getMonth()]} {mesSelecionado.getFullYear()}</span></div>
              <button type="button" onClick={() => setMesSelecionado(atual => alterarMes(atual, 1))} aria-label="Próximo mês"><ChevronRight size={20} /></button>
            </div>
          </div>

          {pagina === 'inicio' && <>
            <section className="fin-indicators">
              <article className="fin-card fin-indicator"><div className="fin-card-title"><span>Resultado do período</span><CircleHelp size={17} /></div><strong className={resultadoMes < 0 ? 'fin-red' : 'fin-dark'}>{moeda(resultadoMes)}</strong><p>Receitas menos despesas</p></article>
              <article className="fin-card fin-indicator"><div className="fin-card-title"><span>Receitas</span><ArrowDownLeft size={19} /></div><strong className="fin-green">{moeda(totaisMes.receitas)}</strong><p>Entradas do período</p></article>
              <article className="fin-card fin-indicator"><div className="fin-card-title"><span>Despesas</span><ArrowUpRight size={19} /></div><strong className="fin-red">{moeda(totaisMes.despesas)}</strong><p>Saídas do período</p></article>
              <article className="fin-card fin-indicator"><div className="fin-card-title"><span>Reserva de emergência</span><ShieldCheck size={19} /></div><strong className="fin-purple">{reserva.mesesComDados ? moeda(reserva.meta) : 'Sem dados'}</strong><p>Meta estimada para 12 meses de despesas essenciais</p></article>
            </section>
            <section className="fin-dashboard-grid">
              <article className="fin-card fin-calendar-card">
                <div className="fin-section-title"><div><h2>Movimentações por dia</h2><p>{MESES[mesSelecionado.getMonth()]} {mesSelecionado.getFullYear()}</p></div><CalendarDays size={22} /></div>
                <div className="fin-calendar-summary"><div><span>Receitas</span><strong className="fin-green">{moeda(totaisMes.receitas)}</strong></div><div><span>Despesas</span><strong className="fin-red">{moeda(totaisMes.despesas)}</strong></div></div>
                <div className="fin-calendar">
                  {DIAS.map(dia => <div key={dia} className="fin-calendar-weekday">{dia}</div>)}
                  {calendario.map((dia, indice) => {
                    const valores = dia ? valoresPorDia.get(dia) : undefined
                    return <div key={indice} className={`fin-calendar-day ${dia ? '' : 'empty'}`}>
                      {dia && <><span>{dia}</span>{valores && <div className="fin-day-values">
                        {valores.receitas > 0 && <small className="fin-green">+{moeda(valores.receitas)}</small>}
                        {valores.despesas > 0 && <small className="fin-red">-{moeda(valores.despesas)}</small>}
                      </div>}</>}
                    </div>
                  })}
                </div>
              </article>
              <article id="fin-categorias" className="fin-card fin-categories-card">
                <div className="fin-section-title"><div><h2>Por categorias</h2><p>Distribuição no período</p></div></div>
                <div className="fin-segmented">
                  <button type="button" className={tipoCategoria === 'despesa' ? 'selected' : ''} onClick={() => setTipoCategoria('despesa')}>Despesas</button>
                  <button type="button" className={tipoCategoria === 'receita' ? 'selected' : ''} onClick={() => setTipoCategoria('receita')}>Receitas</button>
                </div>
                <div className="fin-categories-total">{moeda(totalCategorias)}</div>
                {categorias.length === 0 ? <div className="fin-empty-state">Nenhuma movimentação encontrada.</div> : <div className="fin-category-list">
                  {categorias.map((item, indice) => {
                    const percentual = totalCategorias > 0 ? item.valor / totalCategorias * 100 : 0
                    return <div key={item.nome} className="fin-category-row">
                      <span className="fin-category-name"><i style={{ background: CORES[indice % CORES.length] }} />{item.nome}</span>
                      <div className="fin-progress"><div style={{ width: `${percentual}%` }} /></div>
                      <strong>{moeda(item.valor)}</strong><small>{percentual.toFixed(1)}%</small>
                    </div>
                  })}
                </div>}
              </article>
            </section>
            <section className="fin-card fin-history">
              <div className="fin-section-title"><div><h2>Histórico financeiro</h2><p>Comparativo mensal de receitas e despesas</p></div>
                <div className="fin-history-periods">{([3, 6, 12] as const).map(quantidade =>
                  <button key={quantidade} type="button" className={periodoGrafico === quantidade ? 'active' : ''} onClick={() => setPeriodoGrafico(quantidade)}>{quantidade === 12 ? '1A' : `${quantidade}M`}</button>
                )}</div>
              </div>
              <div className="fin-chart">{historico.map(item => <div className="fin-chart-group" key={item.chave}>
                <div className="fin-chart-bars">
                  <div className="fin-chart-bar receita" title={`Receitas: ${moeda(item.receitas)}`} style={{ height: `${item.receitas / maiorValorGrafico * 100}%` }} />
                  <div className="fin-chart-bar despesa" title={`Despesas: ${moeda(item.despesas)}`} style={{ height: `${item.despesas / maiorValorGrafico * 100}%` }} />
                </div><span>{item.nome}</span>
              </div>)}</div>
              <div className="fin-chart-legend"><span><i className="receita" />Receitas</span><span><i className="despesa" />Despesas</span></div>
              <button type="button" className="fin-text-link" onClick={() => setPagina('transacoes')}>Ver transações <ArrowRight size={17} /></button>
            </section>
          </>}

          {pagina === 'transacoes' && <section className="fin-transactions">
            <div className="fin-transactions-toolbar">
              <div className="fin-search"><Search size={19} /><input value={pesquisa} onChange={e => setPesquisa(e.target.value)} placeholder="Buscar por descrição ou categoria..." aria-label="Pesquisar transações" /></div>
              <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} aria-label="Filtrar por tipo">
                <option value="todos">Todos os tipos</option><option value="receita">Receitas</option><option value="despesa">Despesas</option>
              </select>
              <button type="button" className="fin-primary-button" onClick={abrirLancamento}><Plus size={19} />Lançamento manual</button>
            </div>
            <div className="fin-card fin-table-card">
              <div className="fin-table-heading"><h2>Histórico de transações</h2><span>{transacoesFiltradas.length} registros</span></div>
              <div className="fin-table-scroll"><table className="fin-table">
                <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Ações</th></tr></thead>
                <tbody>{transacoesFiltradas.map(item => {
                  const tipo = obterTipo(item.tipo)
                  return <tr key={item.id}>
                    <td>{dataBrasileira(item.data_lancamento)}</td><td className="fin-description">{item.descricao}</td>
                    <td><span className="fin-category-badge">{item.categoria || 'Sem categoria'}</span></td>
                    <td>{tipo === 'receita' ? 'Receita' : tipo === 'despesa' ? 'Despesa' : item.tipo}</td>
                    <td className={tipo === 'receita' ? 'fin-green' : tipo === 'despesa' ? 'fin-red' : ''}>{tipo === 'despesa' ? '-' : ''}{moeda(Math.abs(Number(item.valor) || 0))}</td>
                    <td><button type="button" className="fin-delete-button" disabled={excluindoId !== null} title="Excluir transação" aria-label={`Excluir ${item.descricao}`} onClick={() => void excluirLancamento(item)}><Trash2 size={18} /></button></td>
                  </tr>
                })}</tbody>
              </table></div>
              {transacoesFiltradas.length === 0 && <div className="fin-empty-state">Nenhuma transação encontrada.</div>}
            </div>
          </section>}

          {pagina === 'reserva' && <section className="fin-reserve">
            <div className="fin-card fin-reserve-hero">
              <div className="fin-reserve-icon"><PiggyBank size={32} /></div>
              <h2>Sua segurança financeira</h2><p>Planeje uma reserva equivalente a 12 meses de despesas essenciais do consultório.</p>
              <div className="fin-reserve-target"><span>Meta estimada</span><strong>{reserva.mesesComDados ? moeda(reserva.meta) : 'Sem dados suficientes'}</strong></div>
            </div>
            <div className="fin-reserve-grid">
              <article className="fin-card"><Wallet size={25} /><h3>Despesa essencial média</h3><strong>{moeda(reserva.media)}</strong><p>Média dos meses com despesas essenciais registradas.</p></article>
              <article className="fin-card"><CalendarDays size={25} /><h3>Meses com registros</h3><strong>{reserva.mesesComDados} de 12</strong><p>A meta é uma estimativa enquanto o histórico estiver incompleto.</p></article>
              <article className="fin-card"><Landmark size={25} /><h3>Saldo acumulado</h3><strong>Não configurado</strong><p>O controle de aportes e resgates será implementado separadamente.</p></article>
            </div>
            <div className="fin-card fin-reserve-info"><ShieldCheck size={23} /><div><h3>Como calculamos sua meta?</h3>
              <p>Somamos as despesas das categorias essenciais nos últimos 12 meses até o período selecionado. Dividimos pelos meses que possuem registros e multiplicamos por 12.</p>
              <p>Meses sem lançamentos não são considerados meses com despesa zero. Aportes à reserva não são despesas operacionais.</p>
            </div></div>
          </section>}
        </main>
      </div>

      {modalAberto && <div className="fin-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget && !salvando) setModalAberto(false) }}>
        <div className="fin-modal" role="dialog" aria-modal="true" aria-labelledby="fin-modal-title">
          <div className="fin-modal-header"><h2 id="fin-modal-title">Lançamento manual</h2>
            <button type="button" disabled={salvando} onClick={() => setModalAberto(false)} aria-label="Fechar formulário"><X size={22} /></button>
          </div>
          <form onSubmit={enviarFormulario}>
            <div className="fin-type-selector">
              <button type="button" className={formulario.tipo === 'receita' ? 'active receita' : ''} onClick={() => setFormulario(atual => ({ ...atual, tipo: 'receita', categoria: '' }))}>Entrada</button>
              <button type="button" className={formulario.tipo === 'despesa' ? 'active despesa' : ''} onClick={() => setFormulario(atual => ({ ...atual, tipo: 'despesa', categoria: '' }))}>Saída</button>
            </div>
            <div className="fin-form-grid">
              <label>Valor *<input type="number" min="0.01" step="0.01" required value={formulario.valor} onChange={e => setFormulario(atual => ({ ...atual, valor: e.target.value }))} placeholder="0,00" /></label>
              <label>Data *<input type="date" required value={formulario.data} onChange={e => setFormulario(atual => ({ ...atual, data: e.target.value }))} /></label>
            </div>
            <label className="fin-form-field">Descrição *<input required maxLength={150} value={formulario.descricao} onChange={e => setFormulario(atual => ({ ...atual, descricao: e.target.value }))} placeholder="Descreva a transação" /></label>
            <label className="fin-form-field">Categoria *<select required value={formulario.categoria} onChange={e => setFormulario(atual => ({ ...atual, categoria: e.target.value }))}>
              <option value="">Selecione uma categoria</option>
              {(formulario.tipo === 'receita' ? CATEGORIAS_RECEITAS : CATEGORIAS_DESPESAS).map(categoria => <option key={categoria} value={categoria}>{categoria}</option>)}
            </select></label>
            <div className="fin-form-note"><ClipboardList size={19} /><p>O lançamento será vinculado à sua conta profissional e aparecerá nos indicadores.</p></div>
            {erro && <div className="fin-error" role="alert">{erro}</div>}
            <div className="fin-modal-actions">
              <button type="button" className="fin-secondary-button" disabled={salvando} onClick={() => setModalAberto(false)}>Cancelar</button>
              <button type="submit" className="fin-secondary-button" disabled={salvando} onClick={e => {
                const form = e.currentTarget.form
                if (form?.checkValidity()) {
                  e.preventDefault()
                  void salvarLancamento(true)
                }
              }}>Salvar e adicionar outra</button>
              <button type="submit" className="fin-primary-button" disabled={salvando}>{salvando ? 'Salvando...' : 'Adicionar transação'}</button>
            </div>
          </form>
        </div>
      </div>}
    </div>
  )
}
