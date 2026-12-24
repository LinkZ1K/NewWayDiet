/* =========================================
   SMARTDIET
   TIPOS DO CONSULTORIO
   ========================================= */

export interface Paciente {
  id: string

  profissional_id: string

  nome_completo: string
  apelido: string | null

  data_nascimento: string | null

  cpf: string | null
  telefone: string | null
  email: string | null

  tags: string[]
  ativo: boolean

  criado_em: string
  atualizado_em: string
}

export type NovoPaciente = {
  nome_completo: string

  apelido?: string | null
  data_nascimento?: string | null

  cpf?: string | null
  telefone?: string | null
  email?: string | null

  tags?: string[]
  ativo?: boolean
}

export type ModalidadeAtendimento =
  | 'online'
  | 'presencial'

export type StatusAtendimento =
  | 'agendado'
  | 'realizado'
  | 'cancelado'
  | 'faltou'

export interface Atendimento {
  id: string
  profissional_id: string
  paciente_id: string

  inicio: string
  fim: string

  modalidade: ModalidadeAtendimento
  status: StatusAtendimento

  observacoes: string | null

  criado_em: string
  atualizado_em: string
}