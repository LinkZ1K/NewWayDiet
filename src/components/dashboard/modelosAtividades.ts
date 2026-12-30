export type CategoriaAtividade =
  | 'educacao'
  | 'conteudo'
  | 'financeiro'
  | 'gestao'
  | 'pesquisa'
  | 'pessoal'
  | 'outros'

export type ModeloAtividade = {
  id: string
  titulo: string
  categoria: CategoriaAtividade
  subcategoria: string
  descricao: string
  duracaoMinutos: number
  prioridade: 'baixa' | 'media' | 'alta'
}

export const modelosAtividades: ModeloAtividade[] = [
  {
    id: 'curso',
    titulo: 'Realizar curso',
    categoria: 'educacao',
    subcategoria: 'Curso',
    descricao: 'Reservar tempo para estudar e avançar nos módulos de um curso.',
    duracaoMinutos: 60,
    prioridade: 'media'
  },
  {
    id: 'artigo',
    titulo: 'Ler artigo científico',
    categoria: 'pesquisa',
    subcategoria: 'Leitura científica',
    descricao: 'Ler e analisar criticamente uma publicação científica.',
    duracaoMinutos: 45,
    prioridade: 'media'
  },
  {
    id: 'video',
    titulo: 'Gravar vídeo',
    categoria: 'conteudo',
    subcategoria: 'Produção audiovisual',
    descricao: 'Preparar e gravar conteúdo educativo.',
    duracaoMinutos: 90,
    prioridade: 'media'
  },
  {
    id: 'publicacao',
    titulo: 'Preparar publicação',
    categoria: 'conteudo',
    subcategoria: 'Redes sociais',
    descricao: 'Produzir conteúdo para comunicação profissional.',
    duracaoMinutos: 60,
    prioridade: 'media'
  },
  {
    id: 'financeiro',
    titulo: 'Revisão financeira',
    categoria: 'financeiro',
    subcategoria: 'Controle financeiro',
    descricao: 'Conferir receitas, despesas e resultados do consultório.',
    duracaoMinutos: 60,
    prioridade: 'alta'
  },
  {
    id: 'notas',
    titulo: 'Organizar notas fiscais',
    categoria: 'financeiro',
    subcategoria: 'Documentação fiscal',
    descricao: 'Conferir documentos e organizar registros fiscais.',
    duracaoMinutos: 30,
    prioridade: 'media'
  },
  {
    id: 'planejamento',
    titulo: 'Planejamento semanal',
    categoria: 'gestao',
    subcategoria: 'Organização',
    descricao: 'Revisar compromissos e organizar as prioridades da semana.',
    duracaoMinutos: 30,
    prioridade: 'alta'
  },
  {
    id: 'congresso',
    titulo: 'Participar de congresso',
    categoria: 'educacao',
    subcategoria: 'Evento científico',
    descricao: 'Participar de evento de atualização profissional.',
    duracaoMinutos: 240,
    prioridade: 'media'
  }
]