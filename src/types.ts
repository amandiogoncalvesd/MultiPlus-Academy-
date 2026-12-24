export type PageId =
  | 'home'
  | 'about'
  | 'courses'
  | 'instructors'
  | 'blog'
  | 'contact'
  | 'student-dashboard'
  | 'instructor-dashboard'
  | 'admin-dashboard'
  | 'login'
  | 'register'
  | 'verify-certificate'
  | 'account'
  | 'messages'
  | 'not-found';

export type UserRole = 'ALUNO' | 'PROFESSOR' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatarUrl?: string; // Unified avatar field — always use this in components. Maps from DB column foto_perfil.
  phone?: string;
  whatsapp?: string;
  /** `INACTIVE` existe no banco e não é o mesmo que suspenso: ver `StatusBadge`. */
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  /** Frase curta escrita pelo próprio. Distinta de `status`, que é o estado da conta. */
  statusText?: string;
  /** Ainda usa a palavra-passe padrão entregue pela secretaria. */
  mustChangePassword?: boolean;
  streak: number;
  longestStreak: number;
  totalHoursLearned: number;
}

export interface Enrollment {
  courseId: string;
  progressPercent: number;
  enrolledAt: string;
  status: 'ACTIVE' | 'COMPLETED';
}

export interface LessonNote {
  id: string;
  lessonId: string;
  courseId: string;
  content: string;
  timestamp: number; // video timestamp in seconds
  createdAt: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  texto: string;
  lido: boolean;
  created_at: string;
  sender_nome?: string;
  sender_avatar?: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  summary: string;
  duration: string;
  // Campos de montra: só existem quando alguém os escreveu. Ficam opcionais para
  // que o painel possa mostrar o que está na base em vez de os inventar.
  hours?: string;
  language?: string;
  modality?: 'Híbrido' | 'Online' | 'Presencial';
  schedule?: string;
  price?: string;
  startDate?: string;
  targetAudience: string[];
  modules: {
    number: string;
    title: string;
    topics: string[];
  }[];
  teacher_id?: string;
  teacher?: {
    id: string;
    nome_completo: string;
    email: string;
  };
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  level?: string;
  category?: string;
  thumbnail?: string;
}

export interface Instructor {
  id: string;
  name: string;
  role: string;
  credentials: string[];
  bio: string;
  experienceYears: number;
  specializations: string[];
  institutions: string[];
  photo: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
}

export interface ContactMessage {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface Assignment {
  id: string;
  course_id: string;
  lesson_id?: string | null;
  teacher_id: string;
  titulo: string;
  descricao?: string | null;
  due_date?: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  course_title?: string;
  created_at: string;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  submission_url?: string | null;
  submission_text?: string | null;
  feedback?: string | null;
  grade?: number | null;
  submitted_at: string;
}
