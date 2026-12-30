import { useState, type FormEvent } from 'react'
import { supabase } from '../../Lib/supabase'
import './CriarAtividade.css'

type Props = {
  aberto: boolean
  aoFechar: () => void
  aoCadastrar: () => void
}

type Categoria =
  | 'educacao'
  | 'conteudo'
  | 'financeiro'
  | 'gestao'
  | 'pesquisa'
  | 'pessoal'
  | 'outros'

type Prioridade = 'baixa' | 'media' | 'alta'
type Repeticao = 'unica' | 'diaria' | 'semanal' | 'mensal'

export default function CriarAtividade({
  aberto,
  aoFechar,
  aoCadastrar
}: Props) {
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [categoria, setCategoria] = useState<Categoria>('gestao')
  const [subcategoria, setSubcategoria] = useState('')
  const [linkAcesso, setLinkAcesso] = useState('')
  const [dataAtividade, setDataAtividade] = useState('')
  const [dataConclusao, setDataConclusao] = useState('')
  const [horario, setHorario] = useState('')
  const [duracao, setDuracao] = useState('60')
  const [cargaHoraria, setCargaHoraria] = useState('')
  const [prioridade, setPrioridade] = useState<Prioridade>('media')
  const [repeticao, setRepeticao] = useState<Repeticao>('unica')

  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  if (!aberto) return null

  function fechar() {
    if (!salvando) {
      aoFechar()
    }
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')

    if (!titulo.trim()) {
      setErro('Informe o nome da atividade.')
      return
    }

    if (!dataAtividade) {
      setErro('Informe a data de início.')
      return
    }

    if (dataConclusao && dataConclusao < dataAtividade) {
      setErro('A conclusão não pode ser anterior ao início.')
      return
    }

    const duracaoNumero = Number(duracao)

    if (
      !Number.isInteger(duracaoNumero) ||
      duracaoNumero < 1 ||
      duracaoNumero > 1440
    ) {
      setErro('Informe uma duração entre 1 e 1440 minutos.')
      return
    }

    let cargaTotal: number | null = null

    if (cargaHoraria.trim()) {
      const horas = Number(cargaHoraria)

      if (!Number.isFinite(horas) || horas <= 0 || horas > 10000) {
        setErro('Informe uma carga horária válida.')
        return
      }

      cargaTotal = Math.round(horas * 60)
    }

    let linkNormalizado: string | null = null

    if (linkAcesso.trim()) {
      try {
        const url = new URL(linkAcesso.trim())

        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Protocolo inválido')
        }

        linkNormalizado = url.href
      } catch {
        setErro('Informe um link válido começando com https://')
        return
      }
    }

    setSalvando(true)

    try {
      const { data, error: erroAuth } =
        await supabase.auth.getUser()

      if (erroAuth || !data.user) {
        throw new Error('Sessão expirada. Faça login novamente.')
      }

      const { error } = await supabase
        .from('atividades')
        .insert({
          nutricionista_id: data.user.id,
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
          tempo_realizado: 0,
          prioridade,
          repeticao,
          status: 'pendente'
        })

      if (error) {
        console.error('Erro Supabase:', error)

        throw new Error(
          `${error.message} (código: ${error.code || 'não informado'})`
        )
      }

      aoCadastrar()
      aoFechar()

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar a atividade.'
      )
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div
      className="sd-atividade-overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) {
          fechar()
        }
      }}
    >
      <section
        className="sd-atividade-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atividade-modal-titulo"
      >
        <div className="sd-atividade-header">
          <div>
            <span>SMARTDIET PLANNER</span>
            <h2 id="atividade-modal-titulo">Criar atividade</h2>
            <p>Organize cursos, estudos e tarefas profissionais.</p>
          </div>

          <button
            type="button"
            className="sd-atividade-fechar"
            onClick={fechar}
            disabled={salvando}
            aria-label="Fechar formulário"
          >
            ×
          </button>
        </div>

        <form onSubmit={salvar}>
          <div className="sd-atividade-campo">
            <label htmlFor="atividade-titulo">Nome da atividade</label>
            <input
              id="atividade-titulo"
              type="text"
              value={titulo}
              onChange={e => setTitulo(e.target.value)}
              placeholder="Ex.: Curso de nutrição esportiva"
              maxLength={150}
              required
            />
          </div>

          <div className="sd-atividade-campo">
            <label htmlFor="atividade-categoria">Categoria</label>
            <select
              id="atividade-categoria"
              value={categoria}
              onChange={e => setCategoria(e.target.value as Categoria)}
            >
              <option value="educacao">Educação e cursos</option>
              <option value="conteudo">Produção de conteúdo</option>
              <option value="financeiro">Financeiro</option>
              <option value="gestao">Gestão</option>
              <option value="pesquisa">Pesquisa científica</option>
              <option value="pessoal">Pessoal</option>
              <option value="outros">Outros</option>
            </select>
          </div>

          <div className="sd-atividade-campo">
            <label htmlFor="atividade-subcategoria">Subcategoria</label>
            <input
              id="atividade-subcategoria"
              type="text"
              value={subcategoria}
              onChange={e => setSubcategoria(e.target.value)}
              placeholder="Ex.: Curso, vídeo ou revisão financeira"
            />
          </div>

          <div className="sd-atividade-campo">
            <label htmlFor="atividade-descricao">Descrição</label>
            <textarea
              id="atividade-descricao"
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
              rows={3}
              placeholder="Detalhes da atividade"
            />
          </div>

          <div className="sd-atividade-campo">
            <label htmlFor="atividade-link">Link de acesso rápido</label>
            <input
              id="atividade-link"
              type="url"
              value={linkAcesso}
              onChange={e => setLinkAcesso(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="sd-atividade-grid">
            <div className="sd-atividade-campo">
              <label htmlFor="atividade-data">Data de início</label>
              <input
                id="atividade-data"
                type="date"
                value={dataAtividade}
                onChange={e => setDataAtividade(e.target.value)}
                required
              />
            </div>

            <div className="sd-atividade-campo">
              <label htmlFor="atividade-conclusao">
                Conclusão prevista
              </label>
              <input
                id="atividade-conclusao"
                type="date"
                min={dataAtividade || undefined}
                value={dataConclusao}
                onChange={e => setDataConclusao(e.target.value)}
              />
            </div>
          </div>

          <div className="sd-atividade-grid">
            <div className="sd-atividade-campo">
              <label htmlFor="atividade-horario">Horário</label>
              <input
                id="atividade-horario"
                type="time"
                value={horario}
                onChange={e => setHorario(e.target.value)}
              />
            </div>

            <div className="sd-atividade-campo">
              <label htmlFor="atividade-duracao">
                Duração da sessão (minutos)
              </label>
              <input
                id="atividade-duracao"
                type="number"
                min="1"
                max="1440"
                value={duracao}
                onChange={e => setDuracao(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="sd-atividade-grid">
            <div className="sd-atividade-campo">
              <label htmlFor="atividade-carga">
                Carga horária total (horas)
              </label>
              <input
                id="atividade-carga"
                type="number"
                min="0.5"
                max="10000"
                step="0.5"
                value={cargaHoraria}
                onChange={e => setCargaHoraria(e.target.value)}
                placeholder="Ex.: 20"
              />
            </div>

            <div className="sd-atividade-campo">
              <label htmlFor="atividade-prioridade">Prioridade</label>
              <select
                id="atividade-prioridade"
                value={prioridade}
                onChange={e =>
                  setPrioridade(e.target.value as Prioridade)
                }
              >
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
              </select>
            </div>
          </div>

          <div className="sd-atividade-campo">
            <label htmlFor="atividade-repeticao">Repetição</label>
            <select
              id="atividade-repeticao"
              value={repeticao}
              onChange={e =>
                setRepeticao(e.target.value as Repeticao)
              }
            >
              <option value="unica">Não repetir</option>
              <option value="diaria">Diariamente</option>
              <option value="semanal">Semanalmente</option>
              <option value="mensal">Mensalmente</option>
            </select>
          </div>

          {erro && (
            <div className="sd-atividade-erro" role="alert">
              {erro}
            </div>
          )}

          <div className="sd-atividade-acoes">
            <button
              type="button"
              className="sd-atividade-cancelar"
              onClick={fechar}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="sd-atividade-salvar"
              disabled={salvando}
            >
              {salvando ? 'Salvando...' : 'Salvar atividade'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}