/**
 * Contratos das páginas de administração.
 *
 * Antes, o portal esticava as linhas do banco até caberem no tipo `Course`,
 * que exige `schedule`, `hours`, `language`, `modules` e `startDate` — colunas
 * que a tabela `courses` não tem. Para o compilar, o portal inventava
 * `'Terças e Quintas, 18h30'`, `'72 Horas'` e `'450.000 Kz'` para todos os
 * cursos. Estes tipos dizem apenas o que existe, e o que falta mostra-se como
 * falta.
 */

import type { User } from '../../types';

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/** Uma linha de `courses` com o professor já resolvido por join. */
export interface AdminCourse {
  id: string;
  title: string;
  description: string | null;
  duration: string | null;
  status: CourseStatus | null;
  /** `numeric` na base; `null` quando a academia ainda não fixou o preço. */
  price: number | null;
  teacherId: string | null;
  teacherName: string | null;
  createdAt: string | null;
}

/** Uma linha de `certificates` com aluno e curso resolvidos. */
export interface AdminCertificate {
  id: string;
  /** Código público de verificação (`codigo_validacao`). Nunca nulo na base. */
  verificationCode: string;
  recipientName: string;
  courseName: string;
  issuedAt: string;
  /** `numeric` opcional: sem nota lançada, não há nada para mostrar. */
  finalGrade: number | null;
  pdfUrl: string | null;
}

/** Uma linha de `enrollments`, o suficiente para contar matrículas activas. */
export interface AdminEnrollment {
  id: string;
  courseId: string;
  status: string | null;
}

/** Estado de um vínculo aluno↔curso, para a fila de atenção. */
export const COURSE_STATUS_LABEL: Record<CourseStatus, string> = {
  DRAFT: 'Rascunho',
  PUBLISHED: 'Publicado',
  ARCHIVED: 'Arquivado',
};

/**
 * Uma conta vista pelo diretório: o `User` do produto mais a biografia, que vive
 * em `profiles` e não em `users`.
 */
export type AdminUser = User & { bio?: string };
