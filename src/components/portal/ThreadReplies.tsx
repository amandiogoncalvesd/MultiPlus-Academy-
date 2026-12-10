import { FormEvent, useEffect, useState } from 'react';
import { CornerDownRight } from 'lucide-react';
import { DiscussionPost, DiscussionThread, learningService } from '../../services/supabase/learningService';
import { useToast } from '../ui/Toast';

export default function ThreadReplies({ thread, userId }: { thread: DiscussionThread; userId: string }) {
  const toast = useToast();
  const [posts, setPosts] = useState<DiscussionPost[]>([]);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const load = async () => {
    try {
      setPosts(await learningService.getPosts(thread.id));
    } catch {
      setPosts([]);
    }
  };

  useEffect(() => {
    if (open) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, thread.id]);

  const reply = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 2) return;
    setSending(true);
    try {
      await learningService.createPost(thread.id, userId, text.trim());
      setText('');
      await load();
      toast.success('Resposta publicada.');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível publicar a resposta.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-3 border-t border-cream-250 pt-3 dark:border-ink-750">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="min-h-9 text-sm font-semibold text-accent underline-offset-4 hover:underline dark:text-gold-400"
      >
        {open ? 'Ocultar respostas' : 'Ver e responder'}
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <div className="space-y-2">
            {posts.map((post) => (
              <div key={post.id} className="ml-2 rounded-lg bg-cream-150 p-3 text-sm dark:bg-ink-800">
                <p className="text-body/90 dark:text-cream-200/90">{post.body}</p>
                <p className="mt-1 text-2xs text-muted-strong">{post.author?.nome_completo || 'Participante'}</p>
              </div>
            ))}
            {!posts.length && <p className="text-sm text-muted-strong">Sem respostas ainda.</p>}
          </div>

          <form onSubmit={reply} className="flex items-end gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Responder ao tópico</span>
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="ledger-input"
                placeholder="Escreva a sua resposta"
              />
            </label>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition-colors hover:bg-accent-strong disabled:opacity-60"
              aria-label="Publicar resposta"
            >
              <CornerDownRight size={16} aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
