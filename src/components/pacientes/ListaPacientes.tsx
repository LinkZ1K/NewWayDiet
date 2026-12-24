import { useEffect, useState } from 'react'
import { supabase } from '../../Lib/supabase'

import './ListaPacientes.css'

type Paciente = {
  id: string
  nome_completo: string
  apelido: string | null
  telefone: string | null
  email: string | null
  ativo: boolean
}

type Props = {
  atualizacao?: number
}

export default function ListaPacientes({
  atualizacao = 0
}: Props) {
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [pesquisa, setPesquisa] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregarPacientes() {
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

        const todos: Paciente[] = []
        const tamanhoPagina = 500
        let pagina = 0

        while (true) {
          const inicio = pagina * tamanhoPagina

          const { data, error } = await supabase
            .from('pacientes')
            .select(`
              id,
              nome_completo,
              apelido,
              telefone,
              email,
              ativo
            `)
            .eq('profissional_id', auth.user.id)
            .order('nome_completo', {
              ascending: true
            })
            .order('id', {
              ascending: true
            })
            .range(
              inicio,
              inicio + tamanhoPagina - 1
            )

          if (error) {
            throw new Error(error.message)
          }

          const lote = (data ?? []) as Paciente[]

          todos.push(...lote)

          if (lote.length < tamanhoPagina) {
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
  }, [atualizacao])

  const pacientesFiltrados = pacientes.filter(paciente => {
    const termo = pesquisa
      .trim()
      .toLocaleLowerCase('pt-BR')

    const nome = paciente.nome_completo
      .toLocaleLowerCase('pt-BR')

    const apelido = (paciente.apelido ?? '')
      .toLocaleLowerCase('pt-BR')

    return (
      nome.includes(termo) ||
      apelido.includes(termo)
    )
  })

  const ativos = pacientes.filter(
    paciente => paciente.ativo
  ).length

  return (
    <section className="sd-pacientes-card">

      <div className="sd-pacientes-cabecalho">

        <div>
          <h2>Seus pacientes</h2>

          <p>
            Gerencie os pacientes do seu consultório
          </p>
        </div>

        <span className="sd-pacientes-selo">
          Consultório
        </span>

      </div>

      <div className="sd-pacientes-resumo">

        <span>
          <strong>{pacientes.length}</strong>
          {' '}cadastrados
        </span>

        <span>
          <strong>{ativos}</strong>
          {' '}ativos
        </span>

      </div>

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

      {carregando ? (

        <div className="sd-pacientes-mensagem">
          Carregando pacientes...
        </div>

      ) : erro ? (

        <div
          className="sd-pacientes-erro"
          role="alert"
        >
          Não foi possível carregar os pacientes: {erro}
        </div>

      ) : pacientes.length === 0 ? (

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

        <div className="sd-pacientes-mensagem">
          Nenhum paciente encontrado para essa pesquisa.
        </div>

      ) : (

        <div className="sd-pacientes-lista">

          {pacientesFiltrados.map(paciente => (

            <article
              className="sd-paciente-item"
              key={paciente.id}
            >

              <div className="sd-paciente-avatar">
                {paciente.nome_completo
                  .charAt(0)
                  .toUpperCase()}
              </div>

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

            </article>

          ))}

        </div>

      )}

    </section>
  )
}