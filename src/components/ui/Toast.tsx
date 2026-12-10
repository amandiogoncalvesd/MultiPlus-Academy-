import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
}

const ToastContext = createContext<ToastContextType>({
  success: () => {},
  error: () => {},
  info: () => {}
});

export const useToast = () => useContext(ToastContext);

// Barramento global: permite emitir toasts fora de componentes React
// (handlers imperativos, helpers), sem prop drilling.
let globalAdd: (message: string, type: ToastType) => void = () => {};
export const toast = {
  success: (message: string) => globalAdd(message, 'success'),
  error: (message: string) => globalAdd(message, 'error'),
  info: (message: string) => globalAdd(message, 'info'),
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: ToastType) => {
    const id = Date.now().toString() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  React.useEffect(() => {
    globalAdd = addToast;
    return () => { globalAdd = () => {}; };
  }, [addToast]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const value: ToastContextType = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error'),
    info: (msg) => addToast(msg, 'info')
  };

  const iconMap = {
    success: <CheckCircle size={16} className="text-emerald-500" />,
    error: <XCircle size={16} className="text-red-500" />,
    info: <Info size={16} className="text-blue-500" />
  };

  const bgMap = {
    success: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40',
    error: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/40',
    info: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/40'
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-3 top-3 z-[9999] space-y-2 sm:left-auto sm:right-4 sm:top-4 sm:w-[min(380px,calc(100vw-2rem))]">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, x: 80, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 80, scale: 0.95 }}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border p-3 shadow-lg ${bgMap[toast.type]}`}
            >
              <div className="shrink-0 mt-0.5">{iconMap[toast.type]}</div>
              <p className="text-xs text-ink-900 dark:text-cream-100 flex-1 leading-relaxed m-0">{toast.message}</p>
              <button
                onClick={() => removeToast(toast.id)}
                aria-label="Fechar notificação"
                className="shrink-0 rounded p-0.5 text-muted-strong hover:text-neutral-600 dark:hover:text-cream-200 border-0 bg-transparent cursor-pointer"
              >
                <X size={12} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
