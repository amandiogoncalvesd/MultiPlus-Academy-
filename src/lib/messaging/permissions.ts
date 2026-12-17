import type { UserRole } from '../../types';

/**
 * Quem pode escrever a quem — uma função só.
 *
 * O `PLANO.md` §3 pede «um ecrã, três permissões» e uma regra testada, não três
 * ecrãs com regras parecidas. Antes disto a regra vivia dentro de uma consulta
 * ao Supabase (`messageService.getAllowedContacts`), onde não se testa e onde o
 * aluno só via professores — nem colegas de turma, nem a administração.
 *
 * A tabela:
 *
 * | Quem | Pode escrever a |
 * |---|---|
 * | Administração | toda a gente |
 * | Professor | alunos dos seus cursos, outros professores, administração |
 * | Aluno | colegas do mesmo curso, professores desses cursos, administração |
 *
 * O aluno chega à administração porque há pedidos que só a secretaria resolve
 * (matrícula, documento, pagamento). O que a regra impede é o que ninguém deve
 * poder fazer: um aluno escrever a um aluno com quem não partilha turma, ou um
 * professor a um aluno que não é seu.
 */

export type MessagingPerson = {
  id: string;
  role: UserRole;
  name?: string;
};

/** O que se sabe da relação entre duas pessoas, já resolvido por quem chama. */
export type MessagingContext = {
  /** Cursos que as duas frequentam ou leccionam. */
  sharedCourseIds: string[];
};

export type MessagingDenial = 'self' | 'no-shared-course' | 'role';

export type MessagingDecision =
  | { allowed: true }
  | { allowed: false; denial: MessagingDenial; reason: string };

const ALLOWED: MessagingDecision = { allowed: true };

function denied(denial: MessagingDenial, reason: string): MessagingDecision {
  return { allowed: false, denial, reason };
}

export function canMessage(
  sender: MessagingPerson,
  recipient: MessagingPerson,
  context: MessagingContext = { sharedCourseIds: [] },
): MessagingDecision {
  if (sender.id === recipient.id) {
    return denied('self', 'Não se escreve a si próprio.');
  }

  const sharesCourse = context.sharedCourseIds.length > 0;

  if (sender.role === 'ADMIN') return ALLOWED;

  if (sender.role === 'PROFESSOR') {
    switch (recipient.role) {
      case 'ALUNO':
        return sharesCourse
          ? ALLOWED
          : denied('no-shared-course', 'Este aluno não está matriculado em nenhum dos seus cursos.');
      case 'PROFESSOR':
      case 'ADMIN':
        return ALLOWED;
      default:
        return denied('role', 'Papel desconhecido.');
    }
  }

  // Aluno
  switch (recipient.role) {
    case 'ALUNO':
      return sharesCourse
        ? ALLOWED
        : denied('no-shared-course', 'Não partilham nenhum curso, por isso a conversa não é possível.');
    case 'PROFESSOR':
      return sharesCourse
        ? ALLOWED
        : denied('no-shared-course', 'Este professor não lecciona nenhum dos seus cursos.');
    case 'ADMIN':
      return ALLOWED;
    default:
      return denied('role', 'Papel desconhecido.');
  }
}

/** Texto curto para o estado vazio da lista de contactos. */
export function denialHint(role: UserRole): string {
  if (role === 'ALUNO') {
    return 'Escreva aos colegas e professores dos cursos em que está matriculado. A administração também recebe mensagens suas.';
  }
  if (role === 'PROFESSOR') {
    return 'Escreva aos alunos dos seus cursos, aos outros professores e à administração.';
  }
  return 'A administração escreve a qualquer pessoa da academia.';
}
