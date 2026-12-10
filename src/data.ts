import { Instructor, BlogPost } from './types';

export const MAIN_INSTRUCTOR: Instructor = {
  id: 'esmeralda-sumbelelo',
  name: 'Esmeralda Bruno Sumbelelo',
  role: 'Formadora',
  credentials: [
    'Licenciada em Linguística / Inglês',
    '15 anos dedicados ao ensino, com experiência na FISK e no ISCED',
    'Capacitações em metodologias de ensino pelas Embaixadas Americana e Britânica, além da ANELTA',
    'Membro da ATIA (Associação dos Tradutores e Intérpretes de Angola) com Cédula Profissional'
  ],
  bio: 'Licenciada em Linguística / Inglês, com 15 anos dedicados ao ensino. Possui experiência profissional em instituições como a FISK e o ISCED, capacitações internacionais em metodologias de ensino pelas Embaixadas Americana e Britânica e pela ANELTA. É membro da ATIA, com Cédula Profissional, e possui vivência linguística e cultural em Inglaterra, Brasil, África do Sul, Namíbia e Zimbabué.',
  experienceYears: 15,
  specializations: [
    'Metodologias de ensino',
    'Ensino de Inglês',
    'Vivência linguística e cultural internacional'
  ],
  institutions: [
    'FISK',
    'ISCED',
    'Embaixadas Americana e Britânica',
    'ANELTA',
    'ATIA'
  ],
  photo: 'https://res.cloudinary.com/deeki0eou/image/upload/v1782520966/multiplus-academy-esmeralda-bruno-sumbelelo_qtuere.jpg'
};

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'post-1',
    title: 'A Importância do Inglês Jurídico no Contexto do Setor de Petróleos em Angola',
    slug: 'importancia-ingles-juridico-petroleos-angola',
    excerpt: 'Com a nova dinâmica regulatória do Conteúdo Local, o domínio da linguagem técnica contratual em inglês tornou-se um requisito obrigatório de carreira.',
    content: `O mercado de petróleo, gás e biocombustíveis em Angola é inerentemente internacional. Embora a legislação angolana seja redigida e interpretada em Língua Portuguesa, quase todas as negociações de consórcios, acordos de partilha de produção (APPs), contratos de prestação de serviços (JOAs - Joint Operating Agreements) e litígios internacionais ocorrem de forma predominante em Língua Inglesa.

Para o jovem jurista ou mesmo de nível sênior, a falta de familiaridade com o jargão do e-commerce das concessões pode significar a exclusão de oportunidades decisivas. Termos como "Farm-in", "Farm-out", "Lifting Agreement" ou "Decommissioning" trazem consigo uma bagagem conceitual profunda que vai muito além de uma simples tradução literal.

A MultiPlus Academy estruturou o curso de Inglês Jurídico precisamente para que o profissional consiga navegar nas nuances e garantir propostas assertivas sob a égide jurídica vigente em Angola.`,
    category: 'Setor de Petróleo e Gás',
    date: '02 Junho, 2026',
    readTime: '5 min de leitura',
    image: 'https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&q=80&w=800&h=500', // Offshore rig/industrial energy
    author: {
      name: 'Esmeralda Sumbelelo',
      role: 'Formadora MultiPlus',
      avatar: 'https://res.cloudinary.com/deeki0eou/image/upload/v1782520966/multiplus-academy-esmeralda-bruno-sumbelelo_qtuere.jpg'
    }
  },
  {
    id: 'post-2',
    title: 'Drafting: Como Traduzir e Redigir Cláusulas "Boilerplate" sem Erros Críticos',
    slug: 'drafting-clausulas-boilerplate-sem-erros',
    excerpt: 'Análise minuciosa de cláusulas de Força Maior e Resolução de Diferendos na perspetiva comparada.',
    content: `As cláusulas standard, vulgarmente conhecidas como "Boilerplate", muitas vezes recebem pouca atenção por parte de negociadores, sendo copiadas de modelos genéricos ou mal traduzidas de contratos originais americanos ou britânicos.

Esse erro acarreta perigo severo de nulidade ou fragilidade jurídica, especialmente quando a jurisdição do contrato é a República de Angola (onde o Código Civil impõe regras estritas sobre a boa fé contratual e teoria da imprevisão).

Neste artigo, avaliamos os termos em inglês usados para definir:
1. "Force Majeure" (Força Maior e Caso Fortuito)
2. "Severability" (Divisibilidade das Cláusulas)
3. "Governing Law" (Lei Reguladora)

Entender o significado técnico destes termos garante que eventuais imprevistos não impliquem perdas catastróficas nas transações de comércio internacional.`,
    category: 'Redação de Contratos',
    date: '28 Maio, 2026',
    readTime: '7 min de leitura',
    image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&q=80&w=800&h=500', // Legal document / pen
    author: {
      name: 'Esmeralda Sumbelelo',
      role: 'Formadora MultiPlus',
      avatar: 'https://res.cloudinary.com/deeki0eou/image/upload/v1782520966/multiplus-academy-esmeralda-bruno-sumbelelo_qtuere.jpg'
    }
  },
  {
    id: 'post-3',
    title: 'Arbitragem Internacional vs. Resolução judicial em Angola',
    slug: 'arbitragem-internacional-vs-judicial-angola',
    excerpt: 'Entenda os termos mais comuns aplicados nas cláusulas arbitrais e na estruturação do tribunal de arbitragem.',
    content: `A Arbitragem Comercial Internacional tem sido o meio preferencial dos parceiros internacionais para dirimir desavenças no mercado angolano, devido à rapidez nos trâmites se comparada com tribunais estaduais.

Neste cenário de arbitragem, todos os articulados, despachos e audiências costumam desenrolar-se inteiramente em inglês, empregando conceitos britânicos e sob regulamentos da ICC ou de outras câmaras internacionais.

Estudar vocabulário prático como "arbitral award" (sentença arbitral), "interim relief" (medidas cautelares) e o funcionamento do "arbitral chamber" é fundamental para qualquer assessor jurídico corporativo no Huambo ou em Luanda.`,
    category: 'Resolução de Conflitos',
    date: '15 Maio, 2026',
    readTime: '6 min de leitura',
    image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=800&h=500', // Courtroom / library
    author: {
      name: 'Esmeralda Sumbelelo',
      role: 'Formadora MultiPlus',
      avatar: 'https://res.cloudinary.com/deeki0eou/image/upload/v1782520966/multiplus-academy-esmeralda-bruno-sumbelelo_qtuere.jpg'
    }
  }
];
