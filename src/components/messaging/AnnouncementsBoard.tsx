import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { messageService, SupabaseAnnouncement } from '../../services/supabase/messageService';
import { useAuth } from '../auth/AuthProvider';
import { toast } from '../ui/Toast';
import type { UserRole } from '../../types';

interface AnnouncementsBoardProps {
  role: UserRole;
  /** Só a administração escreve comunicados por aqui; os restantes lêem. */
  canCompose?: boolean;
}

const DESTINATARIOS: Array<{ value: SupabaseAnnouncement['destinatarios']; label: string }> = [
  { value: 'ALL', label: 'Toda a academia' },
  { value: 'ALUNO', label: 'Só alunos' },
  { value: 'PROFESSOR', label: 'Só professores' },
];

function destinatariosLabel(valor: SupabaseAnnouncement['destinatarios']) {
  return DESTINATARIOS.find((d) => d.value === valor)?.label ?? 'Toda a academia';
}

function dataCurta(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Comunicados da academia.
 *
 * A tabela `announcements` já existia e só o professor a lia, no mural dele: um
 * comunicado escrito pela administração não chegava a ninguém. Aqui é o mesmo
 * sítio para quem escreve e para quem lê — a administração publica, alunos e
 * professores vêem.
 */
export default function AnnouncementsBoard({ role, canCompose = false }: AnnouncementsBoardProps) {
  const { user } = useAuth();
  const [comunicados, setComunicados] = useState<SupabaseAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [aberto, setAberto] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [destinatarios, setDestinatarios] = useState<SupabaseAnnouncement['destinatarios']>('ALL');
  const [aPublicar, setAPublicar] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const lista = await messageService.getAnnouncements(role === 'ADMIN' ? 'ALL' : role);
      setComunicados(lista);
    } catch (err) {
      console.error('Erro ao carregar comunicados:', err);
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const publicar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user?.id || !titulo.trim() || !mensagem.trim()) return;
    setAPublicar(true);
    try {
      const novo = await messageService.createAnnouncement({
        author_id: user.id,
        titulo: titulo.trim(),
        mensagem: mensagem.trim(),
        destinatarios,
      });
      setComunicados((prev) => [novo, ...prev]);
      setTitulo('');
      setMensagem('');
      toast.success('Comunicado publicado.');
    } catch (err: any) {
      console.error('Erro ao publicar comunicado:', err);
      toast.error('Não foi possível publicar o comunicado.');
    } finally {
      setAPublicar(false);
    }
  };

  return (
    <section
      aria-labelledby="comunicados-titulo"
      className="rounded-2xl border border-gray-150 bg-cream-100 dark:border-ink-800 dark:bg-ink-900"
    >
      <div className="flex items-center gap-2 p-3">
        <Megaphone size={16} className="text-gold-600" aria-hidden="true" />
        <h2 id="comunicados-titulo" className="text-sm font-semibold text-ink-900 dark:text-cream-100">
          Comunicados
        </h2>
        <span className="text-2xs text-muted-strong">
          {loading ? 'a carregar…' : `${comunicados.length} ${comunicados.length === 1 ? 'publicado' : 'publicados'}`}
        </span>
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls="comunicados-corpo"
          className="ml-auto rounded-full border border-gray-250 px-3 py-1 text-2xs font-mono uppercase text-ink-900 transition-colors hover:bg-cream-200 dark:border-ink-800 dark:text-cream-100 dark:hover:bg-ink-950 cursor-pointer bg-transparent"
        >
          {aberto ? 'Fechar' : canCompose ? 'Escrever / ver' : 'Ver'}
        </button>
      </div>

      {aberto && (
        <div id="comunicados-corpo" className="space-y-4 border-t border-gray-150 p-3 dark:border-ink-800">
          {canCompose && (
            <form onSubmit={publicar} className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <div>
                  <label htmlFor="comunicado-titulo" className="mb-1 block text-2xs font-mono uppercase text-muted-strong">
                    Título
                  </label>
                  <input
                    id="comunicado-titulo"
                    type="text"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    required
                    maxLength={120}
                    placeholder="Ex.: Início do semestre"
                    className="w-full rounded-xl border border-gray-250 bg-white px-3 py-2 text-sm text-ink-900 dark:border-ink-800 dark:bg-ink-950 dark:text-cream-100"
                  />
                </div>
                <div>
                  <label htmlFor="comunicado-destino" className="mb-1 block text-2xs font-mono uppercase text-muted-strong">
                    Destinatários
                  </label>
                  <select
                    id="comunicado-destino"
                    value={destinatarios}
                    onChange={(e) => setDestinatarios(e.target.value as SupabaseAnnouncement['destinatarios'])}
                    className="w-full rounded-xl border border-gray-250 bg-white px-3 py-2 text-sm text-ink-900 dark:border-ink-800 dark:bg-ink-950 dark:text-cream-100"
                  >
                    {DESTINATARIOS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="comunicado-texto" className="mb-1 block text-2xs font-mono uppercase text-muted-strong">
                  Mensagem
                </label>
                <textarea
                  id="comunicado-texto"
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  rows={3}
                  required
                  className="w-full rounded-xl border border-gray-250 bg-white px-3 py-2 text-sm text-ink-900 dark:border-ink-800 dark:bg-ink-950 dark:text-cream-100"
                />
              </div>
              <button
                type="submit"
                disabled={aPublicar || !titulo.trim() || !mensagem.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-gold-600 px-4 py-2 text-2xs font-mono uppercase text-ink-900 transition-colors hover:bg-gold-500 disabled:opacity-50 cursor-pointer border-0"
              >
                <Send size={12} aria-hidden="true" />
                {aPublicar ? 'A publicar…' : 'Publicar comunicado'}
              </button>
            </form>
          )}

          {comunicados.length === 0 ? (
            <p className="text-xs text-muted-strong">Ainda não há comunicados publicados.</p>
          ) : (
            <ul className="space-y-2">
              {comunicados.map((c) => (
                <li key={c.id} className="rounded-xl border border-gray-150 bg-white p-3 dark:border-ink-800 dark:bg-ink-950">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="text-sm font-semibold text-ink-900 dark:text-cream-100">{c.titulo}</h3>
                    <span className="text-2xs font-mono uppercase text-muted-strong">
                      {destinatariosLabel(c.destinatarios)} · {dataCurta(c.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-strong">{c.mensagem}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
