import { useState } from 'react'
import './App.css'

type Feature = {
  id: string
  icon: string
  title: string
  description: string
  details: string
  highlight?: boolean
}

const features: Feature[] = [
  {
    id: '01',
    icon: '◎',
    title: 'Metas nutricionais conectadas',
    description: 'Conecte atividade física, gasto energético e planejamento nutricional.',
    details: 'Integração planejada com dispositivos vestíveis para acompanhar estimativas de gasto energético, atividade física e indicadores de evolução. A proposta é comparar esses dados com metas de ingestão energética definidas pelo nutricionista, respeitando as limitações das estimativas.',
    highlight: true
  },
  {
    id: '02',
    icon: '⌕',
    title: 'Inteligência artificial científica',
    description: 'Explore evidências científicas com o apoio da inteligência artificial.',
    details: 'Assistente planejado para consultar publicações científicas, apresentar referências verificáveis, comparar resultados de estudos e facilitar a interpretação crítica das evidências, sem substituir o julgamento profissional.',
    highlight: true
  },
  {
    id: '03',
    icon: '▤',
    title: 'Pesquisa e publicação científica',
    description: 'Da elaboração do manuscrito à escolha do periódico.',
    details: 'Guias de preparação e submissão de artigos, organização de referências, identificação de periódicos e compreensão dos requisitos editoriais de revistas científicas relevantes e de alto impacto nas áreas de saúde e nutrição.',
    highlight: true
  },
  {
    id: '04',
    icon: '◫',
    title: 'Gestão inteligente do consultório',
    description: 'Mais organização administrativa e menos tarefas repetitivas.',
    details: 'Controle de receitas e despesas, organização financeira, apoio à emissão de notas fiscais e conteúdos informativos sobre mudanças tributárias, incluindo possíveis impactos da reforma tributária na atividade profissional.'
  },
  {
    id: '05',
    icon: '▥',
    title: 'Planejamento nutricional integrado',
    description: 'Organize objetivos e indicadores em um único ambiente.',
    details: 'Estruture metas nutricionais, acompanhe indicadores de evolução e organize informações relevantes para o planejamento alimentar individualizado, mantendo o profissional responsável pelas decisões.'
  },
  {
    id: '06',
    icon: '✎',
    title: 'Anamnese inteligente',
    description: 'Avaliações estruturadas e adaptáveis a cada paciente.',
    details: 'Formulários personalizáveis para registrar histórico de saúde, hábitos alimentares, rotina, objetivos e informações relevantes, com modelos adequados a diferentes perfis de atendimento.'
  },
  {
    id: '07',
    icon: '☷',
    title: 'Questionários pré-consulta',
    description: 'Prepare o atendimento antes mesmo da chegada do paciente.',
    details: 'Envio antecipado de questionários para coletar informações sobre rotina, hábitos, objetivos e histórico de saúde, facilitando a organização dos dados para a consulta.'
  },
  {
    id: '08',
    icon: '◉',
    title: 'Avaliação e monitoramento de saúde',
    description: 'Acompanhe indicadores relevantes ao longo do tempo.',
    details: 'Instrumentos de avaliação e questionários relacionados a padrões alimentares, sono, atividade física e outros aspectos da saúde, respeitando a finalidade e a validação de cada instrumento.'
  },
  {
    id: '09',
    icon: '♡',
    title: 'Acompanhamento materno-infantil',
    description: 'Apoio especializado para diferentes fases da vida.',
    details: 'Organização de informações nutricionais e indicadores de acompanhamento durante a gestação e a infância, utilizando referências técnicas apropriadas para cada fase do desenvolvimento.'
  },
  {
    id: '10',
    icon: '▣',
    title: 'Educação e atualização profissional',
    description: 'Conhecimento organizado para sua evolução profissional.',
    details: 'Trilhas de aprendizagem, materiais educativos e conteúdos de atualização em nutrição, tecnologia, pesquisa científica e gestão profissional.'
  },
  {
    id: '11',
    icon: '✦',
    title: 'Comunicação visual profissional',
    description: 'Transforme informações técnicas em materiais claros.',
    details: 'Modelos personalizáveis para materiais educativos, orientações visuais e conteúdos de apoio ao atendimento, facilitando a comunicação com pacientes.'
  }
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [gasto, setGasto] = useState('2400')
  const [ingestao, setIngestao] = useState('2100')
  const [resultado, setResultado] = useState<number | null>(null)
  const [erro, setErro] = useState('')

  function calcular() {
    const g = Number(gasto)
    const i = Number(ingestao)

    if (
      !gasto.trim() ||
      !ingestao.trim() ||
      !Number.isFinite(g) ||
      !Number.isFinite(i) ||
      g <= 0 ||
      i <= 0 ||
      g > 20000 ||
      i > 20000
    ) {
      setErro('Informe valores válidos entre 1 e 20.000 kcal.')
      setResultado(null)
      return
    }

    setErro('')
    setResultado(i - g)
  }

  return (
    <div className="site">
      <header className="header">
        <div className="container nav">
          <a className="logo" href="#inicio" onClick={() => setMenuOpen(false)}>
            <span className="logo-symbol">✳</span>
            Smart<span>Diet</span>
          </a>

          <button
            className="menu-toggle"
            type="button"
            aria-label="Abrir ou fechar menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            ☰
          </button>

          <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
            <a href="#funcionalidades" onClick={() => setMenuOpen(false)}>
              Funcionalidades
            </a>
            <a href="#tecnologia" onClick={() => setMenuOpen(false)}>
              Tecnologia
            </a>
            <a href="#ciencia" onClick={() => setMenuOpen(false)}>
              Ciência
            </a>
            <a href="#visao" onClick={() => setMenuOpen(false)}>
              Nossa visão
            </a>

            <a
              href="/login"
              className="mobile-login-link"
              onClick={() => setMenuOpen(false)}
            >
              Entrar
            </a>
          </nav>

          <div className="nav-actions">
            <a className="nav-cta" href="#funcionalidades">
              Conhecer a plataforma
            </a>

            <a className="login-nav-button" href="/login">
              Entrar
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="container hero-grid">
            <div>
              <span className="badge">TECNOLOGIA PARA PROFISSIONAIS DE NUTRIÇÃO</span>

              <h1>
                Ciência, tecnologia
                <br />
                e gestão em
                <span> um só lugar.</span>
              </h1>

              <p className="hero-description">
                Uma plataforma em desenvolvimento para transformar
                a rotina do nutricionista. Conecte dados de dispositivos
                inteligentes, explore evidências científicas e simplifique
                a gestão do seu consultório.
              </p>

              <div className="hero-actions">
                <a className="button primary" href="#funcionalidades">
                  Explorar funcionalidades
                </a>
                <a className="button secondary" href="#tecnologia">
                  Conhecer a tecnologia
                </a>
              </div>

              <p className="small-note">
                Plataforma em desenvolvimento • Conheça nossa proposta
              </p>
            </div>

            <div className="hero-card">
              <div className="card-header">
                <span className="online-dot"></span>
                Visão da plataforma
                <span className="status-pill">Conceito</span>
              </div>

              <div className="hero-card-body">
                <div className="large-symbol">✳</div>
                <h3>Uma nova forma de conectar nutrição e tecnologia</h3>
                <p>
                  Dados, ciência e gestão reunidos para apoiar
                  decisões profissionais.
                </p>

                <div className="tags">
                  <span>Wearables</span>
                  <span>IA científica</span>
                  <span>Gestão</span>
                </div>

                <div className="card-divider"></div>

                <ul className="preview-list">
                  <li>✓ Integração de indicadores</li>
                  <li>✓ Evidências científicas</li>
                  <li>✓ Gestão profissional</li>
                </ul>

                <p className="disclaimer">
                  Representação conceitual das funcionalidades planejadas.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section features-section" id="funcionalidades">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">ECOSSISTEMA SMARTDIET</span>
              <h2>Tecnologia que transforma a prática nutricional</h2>
              <p>
                Conheça as funcionalidades planejadas para a SmartDiet.
                Nossos principais diferenciais conectam dispositivos
                inteligentes, inteligência artificial científica e
                apoio à pesquisa.
              </p>
            </div>

            <div className="group-heading">
              <div>
                <span className="eyebrow">NOSSO DIFERENCIAL</span>
                <h3>O que queremos fazer diferente</h3>
              </div>
              <span className="group-label">3 pilares estratégicos</span>
            </div>

            <div className="features-grid">
              {features.filter(f => f.highlight).map(feature => (
                <article className="feature-card featured" key={feature.id}>
                  <div className="feature-top">
                    <span className="feature-icon">{feature.icon}</span>
                    <span className="feature-number">{feature.id}</span>
                  </div>
                  <span className="feature-badge">Diferencial planejado</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>

                  <button
                    className="feature-more"
                    type="button"
                    aria-expanded={expanded === feature.id}
                    onClick={() =>
                      setExpanded(expanded === feature.id ? null : feature.id)
                    }
                  >
                    {expanded === feature.id ? 'Mostrar menos −' : 'Saiba mais +'}
                  </button>

                  {expanded === feature.id && (
                    <div className="feature-details">
                      <p>{feature.details}</p>
                      <span>Em desenvolvimento</span>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <div className="group-heading secondary-group">
              <div>
                <span className="eyebrow">ROTINA PROFISSIONAL</span>
                <h3>Ferramentas para o dia a dia</h3>
              </div>
              <span className="group-label">Gestão e atendimento</span>
            </div>

            <div className="features-grid">
              {features.filter(f => !f.highlight).map(feature => (
                <article className="feature-card" key={feature.id}>
                  <div className="feature-top">
                    <span className="feature-icon">{feature.icon}</span>
                    <span className="feature-number">{feature.id}</span>
                  </div>

                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>

                  <button
                    className="feature-more"
                    type="button"
                    aria-expanded={expanded === feature.id}
                    onClick={() =>
                      setExpanded(expanded === feature.id ? null : feature.id)
                    }
                  >
                    {expanded === feature.id ? 'Mostrar menos −' : 'Saiba mais +'}
                  </button>

                  {expanded === feature.id && (
                    <div className="feature-details">
                      <p>{feature.details}</p>
                      <span>Em desenvolvimento</span>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <p className="features-note">
              As funcionalidades apresentadas representam a visão de
              desenvolvimento da SmartDiet. Sua disponibilidade dependerá
              das próximas etapas do projeto.
            </p>
          </div>
        </section>

        <section className="section technology-section" id="tecnologia">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">TECNOLOGIA APLICADA À NUTRIÇÃO</span>
              <h2>Dados que ajudam a compreender cada objetivo</h2>
              <p>
                Nossa proposta é aproximar informações de dispositivos
                inteligentes do planejamento nutricional realizado
                pelo profissional.
              </p>
            </div>

            <div className="technology-grid">
              <div className="technology-text">
                <span className="eyebrow">INTEGRAÇÃO COM WEARABLES</span>
                <h3>Conectando atividade física e planejamento nutricional</h3>

                <p>
                  Dispositivos vestíveis podem fornecer estimativas
                  de gasto energético e informações sobre atividade física.
                </p>
                <p>
                  A SmartDiet pretende integrar esses indicadores às
                  metas nutricionais definidas pelo profissional.
                </p>

                <ul className="check-list">
                  <li>Acompanhamento de gasto energético estimado</li>
                  <li>Comparação com a ingestão calórica planejada</li>
                  <li>Visualização de indicadores de evolução</li>
                  <li>Apoio ao acompanhamento individualizado</li>
                </ul>

                <p className="small-note">
                  As estimativas dos wearables possuem limitações
                  e não substituem avaliação profissional.
                </p>
              </div>

              <div className="simulator-card">
                <div className="simulator-heading">
                  <div>
                    <span className="eyebrow">DEMONSTRAÇÃO CONCEITUAL</span>
                    <h3>Simulador de balanço energético</h3>
                  </div>
                  <span className="status-pill">Demo</span>
                </div>

                <p>
                  Compare dois valores informados manualmente para
                  visualizar a diferença energética diária.
                </p>

                <div className="form-group">
                  <label htmlFor="gasto">Gasto energético estimado (kcal/dia)</label>
                  <input
                    id="gasto"
                    type="number"
                    min="1"
                    max="20000"
                    value={gasto}
                    onChange={e => setGasto(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="ingestao">Ingestão planejada (kcal/dia)</label>
                  <input
                    id="ingestao"
                    type="number"
                    min="1"
                    max="20000"
                    value={ingestao}
                    onChange={e => setIngestao(e.target.value)}
                  />
                </div>

                <button className="button primary calculate" type="button" onClick={calcular}>
                  Calcular diferença energética
                </button>

                {erro && <p className="error" role="alert">{erro}</p>}

                {resultado !== null && (
                  <div className="result" aria-live="polite">
                    <span>DIFERENÇA ENERGÉTICA DIÁRIA</span>
                    <strong>
                      {resultado > 0 ? '+' : ''}
                      {resultado.toLocaleString('pt-BR')} kcal
                    </strong>
                    <p>
                      {resultado < 0
                        ? 'A ingestão informada está abaixo do gasto estimado.'
                        : resultado > 0
                          ? 'A ingestão informada está acima do gasto estimado.'
                          : 'Os valores informados são iguais.'}
                    </p>
                  </div>
                )}

                <p className="disclaimer">
                  Simulação matemática ilustrativa. Não utiliza dados
                  reais de wearables e não constitui prescrição nutricional.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section science-section" id="ciencia">
          <div className="container science-grid">
            <div className="science-panel">
              <div className="large-symbol">✳</div>
              <span>CIÊNCIA + INTELIGÊNCIA ARTIFICIAL</span>
              <h3>Conhecimento científico conectado à prática</h3>
              <div className="tags">
                <span>Artigos</span>
                <span>Referências</span>
                <span>Evidências</span>
              </div>
            </div>

            <div className="science-text">
              <span className="eyebrow">INTELIGÊNCIA CIENTÍFICA</span>
              <h2>A ciência como base para decisões mais informadas</h2>
              <p>
                A SmartDiet pretende oferecer um assistente de inteligência
                artificial fundamentado em publicações científicas.
              </p>
              <p>
                O objetivo é facilitar a consulta a evidências, a
                compreensão de estudos e o acesso a referências verificáveis.
              </p>
              <div className="science-note">
                A inteligência artificial será uma ferramenta de apoio,
                não uma substituta do julgamento clínico do nutricionista.
              </div>
            </div>
          </div>
        </section>

        <section className="section vision-section" id="visao">
          <div className="container vision-content">
            <span className="eyebrow">NOSSA VISÃO</span>
            <h2>A tecnologia deve simplificar o trabalho, não complicá-lo.</h2>
            <p>
              A SmartDiet nasce da ideia de que profissionais de nutrição
              precisam de ferramentas capazes de conectar ciência, dados
              e gestão de maneira simples e acessível.
            </p>
            <p>
              Queremos reduzir tarefas administrativas, facilitar o acesso
              ao conhecimento científico e apoiar o acompanhamento
              nutricional com informações relevantes.
            </p>

            <div className="values">
              <div><strong>01</strong><span>Ciência</span></div>
              <div><strong>02</strong><span>Tecnologia</span></div>
              <div><strong>03</strong><span>Simplicidade</span></div>
            </div>
          </div>
        </section>

        <section className="cta-section">
          <div className="container cta-content">
            <span className="eyebrow">SMARTDIET</span>
            <h2>O futuro da nutrição começa com novas conexões.</h2>
            <p>
              Estamos desenvolvendo um ecossistema que aproxima ciência,
              tecnologia e gestão da rotina do nutricionista.
            </p>
            <a className="button primary" href="#funcionalidades">
              Conhecer nossa proposta
            </a>
            <p className="small-note">Projeto em desenvolvimento</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-content">
          <a className="logo" href="#inicio">
            <span className="logo-symbol">✳</span>
            Smart<span>Diet</span>
          </a>
          <p>© {new Date().getFullYear()} SmartDiet. Projeto em desenvolvimento.</p>
          <span className="status-pill">Em desenvolvimento</span>
        </div>
      </footer>
    </div>
  )
}

export default App
