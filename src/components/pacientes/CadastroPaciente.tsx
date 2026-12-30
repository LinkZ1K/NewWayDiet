import {
  useEffect,
  useState,
  type FormEvent
} from 'react'

import { supabase } from '../../Lib/supabase'

import { cadastrarPaciente } from '../../services/pacientes'

import type { NovoPaciente } from '../../types/consultorio'

import './CadastroPaciente.css'

// ==========================================
// TIPOS
// ==========================================

type PacienteEdicao = {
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
  aberto: boolean
  aoFechar: () => void
  aoCadastrar: () => void

  pacienteEdicao?: PacienteEdicao | null
  aoAtualizar?: () => void
}

type CanalConvite = 'email' | 'whatsapp'

// ==========================================
// FORMULARIO INICIAL
// ==========================================

const formularioInicial: NovoPaciente = {
  nome_completo: '',
  apelido: '',
  data_nascimento: null,
  telefone: '',
  email: '',
  tags: [],
  ativo: true
}

// ==========================================
// COMPONENTE
// ==========================================

export default function CadastroPaciente({
  aberto,
  aoFechar,
  aoCadastrar,
  pacienteEdicao = null,
  aoAtualizar
}: Props) {

  const editando = Boolean(pacienteEdicao)

  const [formulario, setFormulario] =
    useState<NovoPaciente>({
      ...formularioInicial
    })

  const [tagsTexto, setTagsTexto] =
    useState('')

  const [salvando, setSalvando] =
    useState(false)

  const [erro, setErro] =
    useState('')

  const [enviarConvite, setEnviarConvite] =
    useState(false)

  const [canais, setCanais] =
    useState<CanalConvite[]>([])

  const linkPlataforma =
    `${window.location.origin}/login`

  // ========================================
  // PREENCHER DADOS NA EDICAO
  // ========================================

  useEffect(() => {
    if (!aberto) return

    if (pacienteEdicao) {

      setFormulario({
        nome_completo:
          pacienteEdicao.nome_completo,

        apelido:
          pacienteEdicao.apelido,

        data_nascimento:
          pacienteEdicao.data_nascimento,

        telefone:
          pacienteEdicao.telefone,

        email:
          pacienteEdicao.email,

        tags:
          pacienteEdicao.tags ?? [],

        ativo:
          pacienteEdicao.ativo
      })

      setTagsTexto(
        (pacienteEdicao.tags ?? []).join(', ')
      )

    } else {

      setFormulario({
        ...formularioInicial
      })

      setTagsTexto('')
    }

    setEnviarConvite(false)
    setCanais([])
    setErro('')

  }, [aberto, pacienteEdicao])

  // ========================================
  // FECHAR COM ESC
  // ========================================

  useEffect(() => {
    if (!aberto) return

    function fecharEscape(
      event: KeyboardEvent
    ) {
      if (
        event.key === 'Escape' &&
        !salvando
      ) {
        aoFechar()
      }
    }

    document.addEventListener(
      'keydown',
      fecharEscape
    )

    return () => {
      document.removeEventListener(
        'keydown',
        fecharEscape
      )
    }

  }, [aberto, aoFechar, salvando])

  // ========================================
  // ATUALIZAR CAMPOS
  // ========================================

  function atualizarCampo<
    K extends keyof NovoPaciente
  >(
    campo: K,
    valor: NovoPaciente[K]
  ) {
    setFormulario(atual => ({
      ...atual,
      [campo]: valor
    }))
  }

  // ========================================
  // SELECIONAR CANAIS
  // ========================================

  function alternarCanal(
    canal: CanalConvite
  ) {
    setCanais(atual =>
      atual.includes(canal)
        ? atual.filter(item => item !== canal)
        : [...atual, canal]
    )
  }

  // ========================================
  // PREPARAR CONVITES
  // ========================================

  function prepararConvites(
    nome: string
  ) {
    const mensagem =
      `Olá, ${nome}!\n\n` +
      `Você foi convidado(a) a conhecer a SmartDiet.\n\n` +
      `Acesse a plataforma pelo link:\n${linkPlataforma}\n\n` +
      `Este convite não cria automaticamente uma conta. ` +
      `O acesso do paciente será disponibilizado quando ` +
      `essa funcionalidade estiver habilitada.`

    if (
      canais.includes('email') &&
      formulario.email
    ) {
      const assunto = encodeURIComponent(
        'Convite para acessar a SmartDiet'
      )

      const corpo =
        encodeURIComponent(mensagem)

      const email =
        formulario.email.trim()

      const linkEmail =
        `mailto:${email}?subject=${assunto}&body=${corpo}`

      window.location.href = linkEmail
    }

    if (
      canais.includes('whatsapp') &&
      formulario.telefone
    ) {
      const telefone =
        formulario.telefone.replace(/\D/g, '')

      const numero =
        telefone.length === 11 ||
        telefone.length === 10
          ? `55${telefone}`
          : telefone

      const linkWhatsapp =
        `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`

      window.open(
        linkWhatsapp,
        '_blank',
        'noopener,noreferrer'
      )
    }
  }

  // ========================================
  // SALVAR PACIENTE
  // ========================================

  async function salvar(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (salvando) return

    setErro('')

    const nome =
      formulario.nome_completo.trim()

    const email =
      formulario.email?.trim() || ''

    const telefone =
      formulario.telefone?.replace(/\D/g, '') || ''

    if (!nome) {
      setErro(
        'Informe o nome completo do paciente.'
      )
      return
    }

    if (
      !editando &&
      enviarConvite &&
      canais.length === 0
    ) {
      setErro(
        'Selecione pelo menos um canal para o convite.'
      )
      return
    }

    if (
      !editando &&
      enviarConvite &&
      canais.includes('email') &&
      !email
    ) {
      setErro(
        'Informe o e-mail para preparar o convite.'
      )
      return
    }

    if (
      !editando &&
      enviarConvite &&
      canais.includes('whatsapp') &&
      ![10, 11, 12, 13].includes(
        telefone.length
      )
    ) {
      setErro(
        'Informe um telefone válido com DDD.'
      )
      return
    }

    setSalvando(true)

    try {

      const dadosPaciente = {
        nome_completo: nome,

        apelido:
          formulario.apelido?.trim() || null,

        data_nascimento:
          formulario.data_nascimento || null,

        telefone:
          formulario.telefone?.trim() || null,

        email:
          email || null,

        tags: tagsTexto
          .split(',')
          .map(tag => tag.trim())
          .filter(Boolean),

        ativo:
          editando
            ? formulario.ativo
            : true
      }

      // ====================================
      // MODO EDICAO
      // ====================================

      if (pacienteEdicao) {

        const {
          data: usuarioData,
          error: erroUsuario
        } = await supabase.auth.getUser()

        if (
          erroUsuario ||
          !usuarioData.user
        ) {
          throw new Error(
            'Sua sessão expirou. Entre novamente.'
          )
        }

        const usuarioId =
          usuarioData.user.id

        if (
          pacienteEdicao.profissional_id !==
          usuarioId
        ) {
          throw new Error(
            'Você não possui permissão para editar este paciente.'
          )
        }

        const {
          data,
          error
        } = await supabase
          .from('pacientes')
          .update(dadosPaciente)
          .eq('id', pacienteEdicao.id)
          .eq('profissional_id', usuarioId)
          .select('id')
          .single()

        if (error) {
          throw new Error(error.message)
        }

        if (!data) {
          throw new Error(
            'Não foi possível confirmar a atualização do paciente.'
          )
        }

        aoAtualizar?.()

      } else {

        // ==================================
        // MODO CADASTRO
        // ==================================

        await cadastrarPaciente({
          ...dadosPaciente,
          ativo: true
        })

        if (enviarConvite) {
          prepararConvites(nome)
        }

        aoCadastrar()
      }

      // ====================================
      // LIMPAR FORMULARIO
      // ====================================

      setFormulario({
        ...formularioInicial
      })

      setTagsTexto('')
      setEnviarConvite(false)
      setCanais([])
      setErro('')

      aoFechar()

    } catch (error) {

      setErro(
        error instanceof Error
          ? error.message
          : editando
            ? 'Não foi possível atualizar o paciente.'
            : 'Não foi possível cadastrar o paciente.'
      )

    } finally {
      setSalvando(false)
    }
  }

  // ========================================
  // NAO RENDERIZAR QUANDO FECHADO
  // ========================================

  if (!aberto) return null

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <div
      className="sd-paciente-overlay"
      onMouseDown={event => {
        if (
          event.target === event.currentTarget &&
          !salvando
        ) {
          aoFechar()
        }
      }}
    >

      <div
        className="sd-paciente-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-cadastro-paciente"
      >

        {/* ==================================
            CABECALHO
            ================================== */}

        <div className="sd-paciente-header">

          <div>

            <span className="sd-paciente-subtitulo">
              SMARTDIET | CONSULTÓRIO
            </span>

            <h2 id="titulo-cadastro-paciente">
              {editando
                ? 'Editar paciente'
                : 'Adicionar novo paciente'}
            </h2>

            <p>
              {editando
                ? 'Atualize as informações cadastrais do paciente.'
                : 'Cadastre o paciente e, se desejar, prepare um convite para a plataforma.'}
            </p>

          </div>

          <button
            type="button"
            className="sd-paciente-fechar"
            onClick={aoFechar}
            disabled={salvando}
            aria-label="Fechar formulário"
          >
            ×
          </button>

        </div>

        {/* ==================================
            FORMULARIO
            ================================== */}

        <form onSubmit={salvar}>

          <div className="sd-paciente-grid">

            {/* NOME */}

            <label>
              Nome completo *

              <input
                required
                autoFocus
                maxLength={150}
                placeholder="Nome do paciente"
                value={formulario.nome_completo}
                onChange={e =>
                  atualizarCampo(
                    'nome_completo',
                    e.target.value
                  )
                }
              />
            </label>

            {/* APELIDO */}

            <label>
              Apelido

              <input
                maxLength={80}
                placeholder="Como prefere ser chamado"
                value={formulario.apelido ?? ''}
                onChange={e =>
                  atualizarCampo(
                    'apelido',
                    e.target.value
                  )
                }
              />
            </label>

            {/* NASCIMENTO */}

            <label>
              Data de nascimento

              <input
                type="date"
                value={
                  formulario.data_nascimento ?? ''
                }
                onChange={e =>
                  atualizarCampo(
                    'data_nascimento',
                    e.target.value || null
                  )
                }
              />
            </label>

            {/* TELEFONE */}

            <label>
              Telefone com DDD

              <input
                type="tel"
                maxLength={20}
                placeholder="(11) 99999-9999"
                value={formulario.telefone ?? ''}
                onChange={e =>
                  atualizarCampo(
                    'telefone',
                    e.target.value
                  )
                }
              />
            </label>

            {/* EMAIL */}

            <label>
              E-mail

              <input
                type="email"
                maxLength={254}
                placeholder="email@exemplo.com"
                value={formulario.email ?? ''}
                onChange={e =>
                  atualizarCampo(
                    'email',
                    e.target.value
                  )
                }
              />
            </label>

          </div>

          {/* ==================================
              TAGS
              ================================== */}

          <div className="sd-paciente-campo-extra">

            <label>
              Tags administrativas

              <input
                value={tagsTexto}
                placeholder="Ex.: acompanhamento, retorno"
                onChange={e =>
                  setTagsTexto(e.target.value)
                }
              />
            </label>

            <small>
              Separe as tags por vírgulas.
            </small>

          </div>

          {/* ==================================
              STATUS DO PACIENTE
              SOMENTE NA EDICAO
              ================================== */}

          {editando && (

            <section className="sd-paciente-info">

              <strong>
                Situação do paciente
              </strong>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginTop: 12
                }}
              >

                <input
                  type="checkbox"
                  checked={formulario.ativo}
                  onChange={e =>
                    atualizarCampo(
                      'ativo',
                      e.target.checked
                    )
                  }
                />

                Paciente ativo

              </label>

              <p>
                Desmarque esta opção para
                tornar o paciente inativo.
                O cadastro será preservado.
              </p>

            </section>

          )}

          {/* ==================================
              CONVITE
              SOMENTE NO CADASTRO
              ================================== */}

          {!editando && (

            <section className="sd-paciente-convite">

              <div className="sd-paciente-convite-topo">

                <div>

                  <h3>
                    Convite para a SmartDiet
                  </h3>

                  <p>
                    Prepare uma mensagem com o
                    link de acesso à plataforma.
                  </p>

                </div>

                <label className="sd-paciente-switch">

                  <input
                    type="checkbox"
                    checked={enviarConvite}
                    onChange={e => {
                      setEnviarConvite(
                        e.target.checked
                      )

                      if (!e.target.checked) {
                        setCanais([])
                      }
                    }}
                  />

                  <span>
                    Preparar convite
                  </span>

                </label>

              </div>

              {enviarConvite && (

                <div className="sd-paciente-canais">

                  <p>
                    Selecione os canais:
                  </p>

                  <label>

                    <input
                      type="checkbox"
                      checked={
                        canais.includes('email')
                      }
                      onChange={() =>
                        alternarCanal('email')
                      }
                    />

                    E-mail

                  </label>

                  <label>

                    <input
                      type="checkbox"
                      checked={
                        canais.includes('whatsapp')
                      }
                      onChange={() =>
                        alternarCanal('whatsapp')
                      }
                    />

                    WhatsApp

                  </label>

                  <div className="sd-paciente-link">

                    <span>
                      Link da plataforma
                    </span>

                    <strong>
                      {linkPlataforma}
                    </strong>

                  </div>

                  <small>
                    Após cadastrar, o aplicativo
                    selecionado será aberto com
                    a mensagem pronta.
                    O envio deverá ser confirmado
                    manualmente.
                  </small>

                </div>

              )}

            </section>

          )}

          {/* ==================================
              INFORMACOES CLINICAS
              ================================== */}

          <div className="sd-paciente-info">

            <strong>
              Informações clínicas
            </strong>

            <p>
              Alergias, intolerâncias e histórico
              de saúde serão coletados posteriormente
              na pré-consulta e validados durante
              a anamnese.
            </p>

          </div>

          {/* ==================================
              ERROS
              ================================== */}

          {erro && (

            <p
              className="sd-paciente-erro"
              role="alert"
            >
              {erro}
            </p>

          )}

          {/* ==================================
              ACOES
              ================================== */}

          <div className="sd-paciente-acoes">

            <button
              type="button"
              className="sd-paciente-cancelar"
              onClick={aoFechar}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="sd-paciente-salvar"
              disabled={salvando}
            >
              {salvando
                ? editando
                  ? 'Salvando alterações...'
                  : 'Cadastrando...'
                : editando
                  ? 'Salvar alterações'
                  : 'Cadastrar paciente'}
            </button>

          </div>

        </form>

      </div>

    </div>
  )
}