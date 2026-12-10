import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase/client';
import type { Course } from '../types';

/**
 * A única leitura de programas do site público.
 *
 * Existe para que a página inicial e o catálogo não repitam a consulta nem a
 * conversão de linhas: cada um consome o mesmo `Course`. Nada é inventado —
 * um campo que não existe na base de dados fica vazio e não é mostrado.
 */

export type CoursesStatus = 'loading' | 'ready' | 'empty' | 'error';

/** Colunas que a interface pública sabe mostrar. */
const PUBLIC_COLUMNS = 'id, title, slug, description, thumbnail, category, level, duration, price, status';

function mapRow(row: Record<string, any>): Course {
  const description = row.description ?? '';

  return {
    id: String(row.id),
    slug: row.slug || String(row.id),
    title: row.title || '',
    subtitle: description,
    summary: description,
    duration: row.duration || '',
    hours: row.hours || '',
    language: row.language || '',
    modality: row.modality || '',
    schedule: row.schedule || '',
    price: row.price ?? undefined,
    startDate: row.start_date || '',
    targetAudience: [],
    modules: [],
    status: row.status,
    level: row.level || '',
    category: row.category || '',
    thumbnail: row.thumbnail || '',
    teacher: row.teacher,
  } as Course;
}

export function usePublishedCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [status, setStatus] = useState<CoursesStatus>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const { data, error } = await supabase
        .from('courses')
        .select(PUBLIC_COLUMNS)
        .eq('status', 'PUBLISHED');

      if (error) throw error;

      const mapped = (data ?? []).map(mapRow).filter((course) => course.title);
      setCourses(mapped);
      setStatus(mapped.length > 0 ? 'ready' : 'empty');
    } catch {
      setCourses([]);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { courses, status, reload: load };
}
