import type { UserRole } from '../../types';

/**
 * Quem pode escrever a quem — a mesma tabela de `can_send_message` na base.
 *
 * Onde é que a regra manda? **No servidor.** A política de INSERT de `messages`
 * chama `public.can_send_message`, e a lista de contactos vem de
 * `public.messaging_contacts()` (migração `021`). Não é possível contornar isto
 * pelo browser, e é por isso que a lista de contactos não se calcula com
 * consultas ao cliente: a RLS de `users` esconde colegas uns dos outros.
 *
 * Então o que faz este ficheiro? Explica. A mesma decisão, com o mesmo texto,
 * para o ecrã poder dizer «não pode» antes de o servidor recusar, e para a regra
 * poder ser testada sem base de dados. Se um dia as duas divergirem, quem manda é
 * o servidor — mas o teste abaixo existe para que não divirjam.
 *
 * | Quem      | Escreve a                                                     |
 * |-----------|---------------------------------------------------------------|
 * | ADM       | toda a gente                                                  |
 * | PROFESSOR | alunos das suas turmas/cursos, professores e administração    |
 * | ALUNO     | colegas de turma/curso, docentes dessas turmas, administração |
 *
 * Em todos os casos, uma conversa já aberta continua aberta dos dois lados: só a
 * primeira mensagem tem de passar a regra da turma.
 */

export type MessagingPerson = {
  id: string;
  role: UserRole;
  name?: string;
};

/** O que se sabe da relação entre duas pessoas. */
export type MessagingContext = {
  /** Turmas e cursos em comum (os nomes, para o ecrã os poder mostrar). */
  sharedGroups: string[];
  /** Já existe conversa entre os dois — a partir daí ambos podem responder. */
  hasConversation?: boolean;
};

export type MessagingDenial = 'self' | 'no-shared-group' | 'role';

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
  context: MessagingContext = { sharedGroups: [] },
): MessagingDecision {
  if (sender.id === recipient.id) {
    return denied('self', 'Não se escreve a si próprio.');
  }

  if (context.hasConversation) {
    return ALLOWED;
  }

  const sharesGroup = context.sharedGroups.length > 0;

  if (sender.role === 'ADMIN') return ALLOWED;

  if (sender.role === 'PROFESSOR') {
    switch (recipient.role) {
      case 'ALUNO':
        return sharesGroup
          ? ALLOWED
          : denied(
              'no-shared-group',
              'Este aluno não está inscrito em nenhuma das suas turmas.',
            );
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
      return sharesGroup
        ? ALLOWED
        : denied(
            'no-shared-group',
            'Não partilham nenhuma turma, por isso a conversa não é possível.',
          );
    case 'PROFESSOR':
      return sharesGroup
        ? ALLOWED
        : denied('no-shared-group', 'Este professor não lhe dá aulas em nenhuma turma sua.');
    case 'ADMIN':
      return ALLOWED;
    default:
      return denied('role', 'Papel desconhecido.');
  }
}

/** Texto curto para o estado vazio da lista de contactos. */
export function denialHint(role: UserRole): string {
  if (role === 'ALUNO') {
    return 'Escreva aos colegas da sua turma e aos professores que lhe dão aulas. A administração também recebe mensagens suas.';
  }
  if (role === 'PROFESSOR') {
    return 'Escreva aos alunos das suas turmas, aos outros professores e à administração.';
  }
  return 'A administração escreve a qualquer pessoa da academia.';
}

/** Rótulo do papel, para o ecrã não mostrar «aluno» em código. */
export function roleLabel(role: UserRole): string {
  if (role === 'ADMIN') return 'Administração';
  if (role === 'PROFESSOR') return 'Professor';
  return 'Aluno';
}
