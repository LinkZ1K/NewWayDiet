import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../Lib/supabase'
import './MinhasAtividades.css'

type Props = {
  atualizacao?: number
  aoCriarAtividade?: () => void
}

type Atividade = {
  id: string
  titulo: string
  descricao: string | null
  categoria: string
  subcategoria: string | null
  data_atividade: string
  data_conclusao_prevista: string | null
  horario: string | null
  duracao_minutos: number | null
  carga_horaria_total: number | null
  prioridade: string
  repeticao: string
  status: string
  link_acesso: string | null
}

type Filtro =
  | 'todas'
  | 'pendentes'
  | 'concluidas'
  | 'educacao'
  | 'conteudo'
  | 'financeiro'
  | 'gestao'
  | 'pesquisa'
  | 'pessoal'
  | 'outros'

const categorias: Record<string, string> = {
  educacao: 'Educação e cursos',
  conteudo: 'Produção de conteúdo',
  financeiro: 'Financeiro',
  gestao: 'Gestão',
  pesquisa: 'Pesquisa científica',
  pessoal: 'Pessoal',
  outros: 'Outros',
  administrativo: 'Administrativo'
}

function formatarData(valor: string): string {
  if (!valor) return 'Não informada'

  const partes = valor.slice(0, 10).split('-')

  if (partes.length !== 3) return valor

  return `${partes[2]}/${partes[1]}/${partes[0]}`
}

function formatarDuracao(minutos: number | null): string {
  if (minutos === null || minutos <= 0) {
    return 'Não informada'
  }

  const horas = Math.floor(minutos / 60)
  const restante = minutos % 60

  if (!horas) return `${restante} min`
  if (!restante) return `${horas}h`

  return `${horas}h ${restante}min`
}

function obterLinkSeguro(valor: string | null): string | null {
  if (!valor) return null

  try {
    const url = new URL(valor)

    return ['https:', 'http:'].includes(url.protocol)
      ? url.href
      : null
  } catch {
    return null
  }
}

function estaConcluida(status: string): boolean {
  return status === 'concluido' || status === 'concluida'
}

export default function MinhasAtividades({
  atualizacao = 0,
  aoCriarAtividade
}: Props) {
  const [atividades, setAtividades] = useState<Atividade[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [atualizacaoLocal, setAtualizacaoLocal] = useState(0)
  const [alterandoId, setAlterandoId] = useState<string | null>(null)

  // Controle da edição
  const [editando, setEditando] = useState<Atividade | null>(null)
  const [salvandoEdicao, setSalvandoEdicao] = useState(false)
  const [erroEdicao, setErroEdicao] = useState('')

  // Campos do formulário de edição
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [categoria, setCategoria] = useState('gestao')
  const [subcategoria, setSubcategoria] = useState('')
  const [linkAcesso, setLinkAcesso] = useState('')
  const [dataAtividade, setDataAtividade] = useState('')
  const [dataConclusao, setDataConclusao] = useState('')
  const [horario, setHorario] = useState('')
  const [duracao, setDuracao] = useState('60')
  const [cargaHoraria, setCargaHoraria] = useState('')
  const [prioridade, setPrioridade] = useState('media')
  const [repeticao, setRepeticao] = useState('unica')

  // ========================================
  // CONSULTAR ATIVIDADES
  // ========================================

  useEffect(() => {
    let ativo = true

    async function carregarAtividades() {
      setCarregando(true)
      setErro('')

      try {
        const { data: auth, error: erroAuth } =
          await supabase.auth.getUser()

        if (erroAuth || !auth.user) {
          throw new Error(
            'Sessão expirada. Faça login novamente.'
          )
        }

        const registros: Atividade[] = []
        const tamanhoPagina = 500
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
              horario,
              duracao_minutos,
              carga_horaria_total,
              prioridade,
              repeticao,
              status,
              link_acesso
            `)
            .eq('nutricionista_id', auth.user.id)
            .order('data_atividade', { ascending: true })
            .range(inicio, inicio + tamanhoPagina - 1)

          if (error) throw error

          const lote = (data ?? []) as Atividade[]

          registros.push(...lote)

          if (lote.length < tamanhoPagina) break

          pagina++
        }

        if (ativo) setAtividades(registros)

      } catch (error) {
        if (!ativo) return

        console.error('Erro ao carregar atividades:', error)

        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar as atividades.'
        )

        setAtividades([])
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    void carregarAtividades()

    return () => {
      ativo = false
    }
  }, [atualizacao, atualizacaoLocal])

  // ========================================
  // ABRIR EDIÇÃO
  // ========================================

  function abrirEdicao(atividade: Atividade) {
    setErroEdicao('')

    setTitulo(atividade.titulo)
    setDescricao(atividade.descricao ?? '')
    setCategoria(atividade.categoria)
    setSubcategoria(atividade.subcategoria ?? '')
    setLinkAcesso(atividade.link_acesso ?? '')
    setDataAtividade(atividade.data_atividade)
    setDataConclusao(atividade.data_conclusao_prevista ?? '')
    setHorario(atividade.horario?.slice(0, 5) ?? '')
    setDuracao(String(atividade.duracao_minutos ?? 60))

    setCargaHoraria(
      atividade.carga_horaria_total === null
        ? ''
        : String(atividade.carga_horaria_total / 60)
    )

    setPrioridade(atividade.prioridade)
    setRepeticao(atividade.repeticao)

    setEditando(atividade)
  }

  function fecharEdicao() {
    if (salvandoEdicao) return

    setEditando(null)
    setErroEdicao('')
  }

  // ========================================
  // SALVAR EDIÇÃO
  // ========================================

  async function salvarEdicao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!editando || salvandoEdicao) return

    setErroEdicao('')

    if (!titulo.trim()) {
      setErroEdicao('Informe o nome da atividade.')
      return
    }

    if (!dataAtividade) {
      setErroEdicao('Informe a data da atividade.')
      return
    }

    if (dataConclusao && dataConclusao < dataAtividade) {
      setErroEdicao(
        'A conclusão não pode ser anterior ao início.'
      )
      return
    }

    const duracaoNumero = Number(duracao)

    if (
      !Number.isInteger(duracaoNumero) ||
      duracaoNumero < 1 ||
      duracaoNumero > 1440
    ) {
      setErroEdicao(
        'Informe uma duração entre 1 e 1440 minutos.'
      )
      return
    }

    let cargaTotal: number | null = null

    if (cargaHoraria.trim()) {
      const horas = Number(cargaHoraria)

      if (
        !Number.isFinite(horas) ||
        horas <= 0 ||
        horas > 10000
      ) {
        setErroEdicao('Informe uma carga horária válida.')
        return
      }

      cargaTotal = Math.round(horas * 60)
    }

    let linkNormalizado: string | null = null

    if (linkAcesso.trim()) {
      linkNormalizado = obterLinkSeguro(linkAcesso.trim())

      if (!linkNormalizado) {
        setErroEdicao(
          'Informe um link válido começando com https://'
        )
        return
      }
    }

    setSalvandoEdicao(true)

    try {
      const { data: auth, error: erroAuth } =
        await supabase.auth.getUser()

      if (erroAuth || !auth.user) {
        throw new Error(
          'Sessão expirada. Faça login novamente.'
        )
      }

      const atualizacoes = {
        titulo: titulo.trim(),
        descricao: descricao.trim() || null,
        categoria,
        subcategoria: subcategoria.trim() || null,
        link_acesso: linkNormalizado,
        data_atividade: dataAtividade,
        data_conclusao_prevista: dataConclusao || null,
        horario: horario || null,
        duracao_minutos: duracaoNumero,
        carga_horaria_total: cargaTotal,
        prioridade,
        repeticao
      }

      const { data, error } = await supabase
        .from('atividades')
        .update(atualizacoes)
        .eq('id', editando.id)
        .eq('nutricionista_id', auth.user.id)
        .select('id')
        .single()

      if (error) throw error

      if (!data) {
        throw new Error(
          'Não foi possível confirmar a atualização.'
        )
      }

      setAtividades(anteriores =>
        anteriores.map(item =>
          item.id === editando.id
            ? { ...item, ...atualizacoes }
            : item
        )
      )

      setEditando(null)
      setAtualizacaoLocal(valor => valor + 1)

    } catch (error) {
      console.error('Erro ao editar atividade:', error)

      setErroEdicao(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar as alterações.'
      )
    } finally {
      setSalvandoEdicao(false)
    }
  }

  // ========================================
  // ALTERAR STATUS
  // ========================================

  async function alterarStatus(atividade: Atividade) {
    setErro('')
    setAlterandoId(atividade.id)

    const novoStatus = estaConcluida(atividade.status)
      ? 'pendente'
      : 'concluido'

    try {
      const { data: auth, error: erroAuth } =
        await supabase.auth.getUser()

      if (erroAuth || !auth.user) {
        throw new Error('Sessão expirada.')
      }

      const { error } = await supabase
        .from('atividades')
        .update({ status: novoStatus })
        .eq('id', atividade.id)
        .eq('nutricionista_id', auth.user.id)

      if (error) throw error

      setAtividades(anteriores =>
        anteriores.map(item =>
          item.id === atividade.id
            ? { ...item, status: novoStatus }
            : item
        )
      )

      setAtualizacaoLocal(valor => valor + 1)

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar a atividade.'
      )
    } finally {
      setAlterandoId(null)
    }
  }

  // ========================================
  // FILTROS
  // ========================================

  const atividadesFiltradas = atividades.filter(atividade => {
    if (filtro === 'todas') return true

    if (filtro === 'pendentes') {
      return (
        atividade.status === 'pendente' ||
        atividade.status === 'em_andamento'
      )
    }

    if (filtro === 'concluidas') {
      return estaConcluida(atividade.status)
    }

    return atividade.categoria === filtro
  })

  const pendentes = atividades.filter(
    atividade =>
      atividade.status === 'pendente' ||
      atividade.status === 'em_andamento'
  ).length

  const concluidas = atividades.filter(
    atividade => estaConcluida(atividade.status)
  ).length

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <section className="sd-minhas-atividades">

      <div className="sd-minhas-atividades-header">
        <div>
          <span className="sd-atividades-eyebrow">
            ORGANIZAÇÃO PROFISSIONAL
          </span>

          <h2>Minhas atividades</h2>

          <p>
            Organize cursos, estudos, produção de conteúdo
            e tarefas do consultório.
          </p>
        </div>

        {aoCriarAtividade && (
          <button
            type="button"
            className="sd-atividades-nova"
            onClick={aoCriarAtividade}
          >
            + Nova atividade
          </button>
        )}
      </div>

      <div className="sd-atividades-resumo">
        <div>
          <span>Total de atividades</span>
          <strong>{atividades.length}</strong>
        </div>

        <div>
          <span>Pendentes</span>
          <strong>{pendentes}</strong>
        </div>

        <div>
          <span>Concluídas</span>
          <strong>{concluidas}</strong>
        </div>
      </div>

      <div className="sd-atividades-filtros">
        <label htmlFor="filtro-atividades">
          Filtrar atividades
        </label>

        <select
          id="filtro-atividades"
          value={filtro}
          onChange={event =>
            setFiltro(event.target.value as Filtro)
          }
        >
          <option value="todas">Todas as atividades</option>
          <option value="pendentes">Pendentes</option>
          <option value="concluidas">Concluídas</option>
          <option value="educacao">Educação e cursos</option>
          <option value="conteudo">Produção de conteúdo</option>
          <option value="financeiro">Financeiro</option>
          <option value="gestao">Gestão</option>
          <option value="pesquisa">Pesquisa científica</option>
          <option value="pessoal">Pessoal</option>
          <option value="outros">Outros</option>
        </select>
      </div>

      {erro && (
        <div className="sd-atividades-erro" role="alert">
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="sd-atividades-vazio">
          Carregando atividades...
        </div>
      ) : atividadesFiltradas.length === 0 ? (
        <div className="sd-atividades-vazio">
          <h3>Nenhuma atividade encontrada</h3>

          <p>
            Cadastre uma atividade ou altere o filtro.
          </p>

          {aoCriarAtividade && (
            <button
              type="button"
              className="sd-atividades-nova"
              onClick={aoCriarAtividade}
            >
              + Criar atividade
            </button>
          )}
        </div>
      ) : (
        <div className="sd-atividades-lista">
          {atividadesFiltradas.map(atividade => {
            const concluida = estaConcluida(atividade.status)
            const link = obterLinkSeguro(atividade.link_acesso)

            return (
              <article
                className="sd-atividade-item"
                key={atividade.id}
              >
                <div className="sd-atividade-item-topo">
                  <div>
                    <span className="sd-atividade-categoria">
                      {categorias[atividade.categoria] ||
                        atividade.categoria}
                    </span>

                    <h3>{atividade.titulo}</h3>

                    {atividade.subcategoria && (
                      <p className="sd-atividade-descricao">
                        {atividade.subcategoria}
                      </p>
                    )}
                  </div>

                  <span
                    className={
                      concluida
                        ? 'sd-atividade-status concluida'
                        : 'sd-atividade-status'
                    }
                  >
                    {atividade.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {atividade.descricao && (
                  <p className="sd-atividade-descricao">
                    {atividade.descricao}
                  </p>
                )}

                <div className="sd-atividade-informacoes">
                  <span>
                    Data: {formatarData(atividade.data_atividade)}
                  </span>

                  <span>
                    Horário: {atividade.horario?.slice(0, 5) || 'Livre'}
                  </span>

                  <span>
                    Duração: {formatarDuracao(
                      atividade.duracao_minutos
                    )}
                  </span>

                  <span>
                    Prioridade: {atividade.prioridade}
                  </span>

                  {atividade.repeticao !== 'unica' && (
                    <span>
                      Repetição: {atividade.repeticao}
                    </span>
                  )}
                </div>

                <div className="sd-atividade-item-acoes">
                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Abrir link ↗
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => abrirEdicao(atividade)}
                  >
                    Editar atividade
                  </button>

                  <button
                    type="button"
                    disabled={alterandoId === atividade.id}
                    onClick={() => void alterarStatus(atividade)}
                  >
                    {alterandoId === atividade.id
                      ? 'Salvando...'
                      : concluida
                        ? 'Marcar como pendente'
                        : 'Concluir atividade'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* MODAL DE EDIÇÃO */}

      {editando && (
        <div
          className="sd-editar-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              fecharEdicao()
            }
          }}
        >
          <section
            className="sd-editar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-editar-titulo"
          >
            <div className="sd-editar-header">
              <div>
                <span>SMARTDIET PLANNER</span>
                <h2 id="sd-editar-titulo">Editar atividade</h2>
                <p>Atualize os dados da sua atividade.</p>
              </div>

              <button
                type="button"
                className="sd-editar-fechar"
                onClick={fecharEdicao}
                disabled={salvandoEdicao}
                aria-label="Fechar edição"
              >
                ×
              </button>
            </div>

            <form onSubmit={salvarEdicao}>
              <div className="sd-editar-campo">
                <label htmlFor="editar-titulo">Nome da atividade</label>
                <input
                  id="editar-titulo"
                  value={titulo}
                  onChange={e => setTitulo(e.target.value)}
                  maxLength={150}
                  required
                />
              </div>

              <div className="sd-editar-grid">
                <div className="sd-editar-campo">
                  <label htmlFor="editar-categoria">Categoria</label>
                  <select
                    id="editar-categoria"
                    value={categoria}
                    onChange={e => setCategoria(e.target.value)}
                  >
                    {!categorias[categoria] && (
                      <option value={categoria}>{categoria}</option>
                    )}
                    <option value="educacao">Educação e cursos</option>
                    <option value="conteudo">Produção de conteúdo</option>
                    <option value="financeiro">Financeiro</option>
                    <option value="gestao">Gestão</option>
                    <option value="pesquisa">Pesquisa científica</option>
                    <option value="pessoal">Pessoal</option>
                    <option value="outros">Outros</option>
                    <option value="administrativo">Administrativo</option>
                  </select>
                </div>

                <div className="sd-editar-campo">
                  <label htmlFor="editar-subcategoria">Subcategoria</label>
                  <input
                    id="editar-subcategoria"
                    value={subcategoria}
                    onChange={e => setSubcategoria(e.target.value)}
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="sd-editar-campo">
                <label htmlFor="editar-descricao">Descrição</label>
                <textarea
                  id="editar-descricao"
                  value={descricao}
                  onChange={e => setDescricao(e.target.value)}
                  rows={3}
                  maxLength={2000}
                />
              </div>

              <div className="sd-editar-campo">
                <label htmlFor="editar-link">Link de acesso rápido</label>
                <input
                  id="editar-link"
                  type="url"
                  value={linkAcesso}
                  onChange={e => setLinkAcesso(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="sd-editar-grid">
                <div className="sd-editar-campo">
                  <label htmlFor="editar-data">Data de início</label>
                  <input
                    id="editar-data"
                    type="date"
                    value={dataAtividade}
                    onChange={e => setDataAtividade(e.target.value)}
                    required
                  />
                </div>

                <div className="sd-editar-campo">
                  <label htmlFor="editar-conclusao">
                    Conclusão prevista
                  </label>
                  <input
                    id="editar-conclusao"
                    type="date"
                    min={dataAtividade || undefined}
                    value={dataConclusao}
                    onChange={e => setDataConclusao(e.target.value)}
                  />
                </div>
              </div>

              <div className="sd-editar-grid">
                <div className="sd-editar-campo">
                  <label htmlFor="editar-horario">Horário</label>
                  <input
                    id="editar-horario"
                    type="time"
                    value={horario}
                    onChange={e => setHorario(e.target.value)}
                  />
                </div>

                <div className="sd-editar-campo">
                  <label htmlFor="editar-duracao">
                    Duração da sessão (minutos)
                  </label>
                  <input
                    id="editar-duracao"
                    type="number"
                    min="1"
                    max="1440"
                    value={duracao}
                    onChange={e => setDuracao(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="sd-editar-grid">
                <div className="sd-editar-campo">
                  <label htmlFor="editar-carga">
                    Carga horária total (horas)
                  </label>
                  <input
                    id="editar-carga"
                    type="number"
                    min="0.5"
                    max="10000"
                    step="0.5"
                    value={cargaHoraria}
                    onChange={e => setCargaHoraria(e.target.value)}
                  />
                </div>

                <div className="sd-editar-campo">
                  <label htmlFor="editar-prioridade">Prioridade</label>
                  <select
                    id="editar-prioridade"
                    value={prioridade}
                    onChange={e => setPrioridade(e.target.value)}
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
              </div>

              <div className="sd-editar-campo">
                <label htmlFor="editar-repeticao">Repetição</label>
                <select
                  id="editar-repeticao"
                  value={repeticao}
                  onChange={e => setRepeticao(e.target.value)}
                >
                  <option value="unica">Não repetir</option>
                  <option value="diaria">Diariamente</option>
                  <option value="semanal">Semanalmente</option>
                  <option value="mensal">Mensalmente</option>
                </select>
              </div>

              {erroEdicao && (
                <div className="sd-atividades-erro" role="alert">
                  {erroEdicao}
                </div>
              )}

              <div className="sd-editar-acoes">
                <button
                  type="button"
                  className="sd-editar-cancelar"
                  onClick={fecharEdicao}
                  disabled={salvandoEdicao}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="sd-editar-salvar"
                  disabled={salvandoEdicao}
                >
                  {salvandoEdicao
                    ? 'Salvando...'
                    : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}