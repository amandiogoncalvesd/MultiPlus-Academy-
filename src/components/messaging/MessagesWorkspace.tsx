import ChatShell from './ChatShell';
import type { UserRole } from '../../types';

/**
 * O ecrã de mensagens dos três painéis — o mesmo, muda só quem pode escrever.
 *
 * O `ChatShell` já era um só, mas nenhum painel o mostrava: aluno e professor
 * tinham um cartão que dizia «os seus chats abrem num ecrã inteiro próprio» e um
 * botão para sair do painel. Este componente põe o chat dentro do andaime.
 *
 * `h-full` funciona porque o painel é montado com `contentMode="fill"`: o
 * `<main>` não rola e o chat fica com a altura toda.
 */
export default function MessagesWorkspace({ role }: { role: UserRole }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <ChatShell role={role} />
    </div>
  );
}
