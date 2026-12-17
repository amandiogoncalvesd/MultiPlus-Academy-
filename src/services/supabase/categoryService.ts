import { supabase } from '../../lib/supabase/client';
import { checkNewCategory, sortCategoryNames } from '../../lib/courses/category';

/**
 * Categorias de curso: uma tabela, não uma lista no código.
 *
 * Qualquer professor cria a sua; fica visível para todos e para o site. A
 * leitura é pública porque a montra mostra a categoria de cada programa.
 */

export interface CourseCategory {
  id: string;
  name: string;
  created_by: string | null;
  is_active: boolean;
  created_at?: string;
}

export const categoryService = {
  async list(): Promise<CourseCategory[]> {
    const { data, error } = await supabase
      .from('course_categories')
      .select('id, name, created_by, is_active, created_at')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;

    // A base impede duplicados; a ordenação portuguesa e a limpeza ficam do lado
    // de cá para o seletor não mostrar «Inglês» e «inglês» a seguir um do outro.
    const byName = new Map<string, CourseCategory>();
    for (const row of (data ?? []) as CourseCategory[]) {
      if (!byName.has(row.name)) byName.set(row.name, row);
    }
    const order = sortCategoryNames([...byName.keys()]);
    return order.map((name) => byName.get(name)!).filter(Boolean);
  },

  /** Cria a categoria e devolve-a. Recusa nomes repetidos antes de ir à base. */
  async create(rawName: string, existing: string[] = []): Promise<CourseCategory> {
    const check = checkNewCategory(rawName, existing);
    if (!check.ok) throw new Error(check.error);

    const { data: auth } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('course_categories')
      .insert({ name: check.name, created_by: auth?.user?.id ?? null })
      .select('id, name, created_by, is_active, created_at')
      .single();

    if (error) {
      // 23505 = nome repetido na base (alguém criou a mesma entretanto).
      if ((error as { code?: string }).code === '23505') {
        throw new Error('Já existe uma categoria com esse nome.');
      }
      throw error;
    }
    return data as CourseCategory;
  },
};
