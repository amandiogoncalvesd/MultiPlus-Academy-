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

/**
 * Notas editoriais.
 *
 * Vazio de propósito: os artigos do blog passam a ser criados pela
 * administração. O que aqui estava era conteúdo sobre um programa específico
 * (inglês jurídico), não sobre a academia — e nenhum programa vive no
 * front-end. O BlogPanel mostra um estado vazio até haver artigos na base de
 * dados.
 */
export const BLOG_POSTS: BlogPost[] = [];
