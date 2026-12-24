import { supabase } from '../Lib/supabase'

import type {
  Paciente,
  NovoPaciente
} from '../types/consultorio'

async function obterUsuarioAutenticado() {
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    throw new Error(
      'Sessão expirada. Faça login novamente.'
    )
  }

  return data.user
}

export async function listarPacientes(): Promise<Paciente[]> {
  const usuario = await obterUsuarioAutenticado()

  const { data, error } = await supabase
    .from('pacientes')
    .select('*')
    .eq('profissional_id', usuario.id)
    .order('nome_completo', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as Paciente[]
}

export async function cadastrarPaciente(
  paciente: NovoPaciente
): Promise<Paciente> {
  const usuario = await obterUsuarioAutenticado()

  const nome = paciente.nome_completo.trim()

  if (!nome) {
    throw new Error(
      'Informe o nome completo do paciente.'
    )
  }

  const { data, error } = await supabase
    .from('pacientes')
    .insert({
      profissional_id: usuario.id,
      nome_completo: nome,
      apelido: paciente.apelido?.trim() || null,
      data_nascimento: paciente.data_nascimento || null,
      telefone: paciente.telefone?.trim() || null,
      email: paciente.email?.trim() || null,
      tags: paciente.tags ?? [],
      ativo: true
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Paciente
}

export async function contarPacientes(): Promise<number> {
  const usuario = await obterUsuarioAutenticado()

  const { count, error } = await supabase
    .from('pacientes')
    .select('id', {
      count: 'exact',
      head: true
    })
    .eq('profissional_id', usuario.id)

  if (error) {
    throw new Error(error.message)
  }

  return count ?? 0
}

export async function contarPacientesAtivos(): Promise<number> {
  const usuario = await obterUsuarioAutenticado()

  const { count, error } = await supabase
    .from('pacientes')
    .select('id', {
      count: 'exact',
      head: true
    })
    .eq('profissional_id', usuario.id)
    .eq('ativo', true)

  if (error) {
    throw new Error(error.message)
  }

  return count ?? 0
}