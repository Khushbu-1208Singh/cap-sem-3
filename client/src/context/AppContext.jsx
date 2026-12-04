import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';
import { useAuth } from './AuthContext';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [version, setVersion] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [txModal, setTxModal] = useState(null);

  const loadCategories = useCallback(() => api.get('/categories').then((r) => setCategories(r.data.items)), []);
  useEffect(() => {
    if (user) loadCategories().catch(() => {});
    else setCategories([]);
  }, [user, loadCategories]);

  const toast = useCallback((text, tone = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const openTx = useCallback((tx = {}) => setTxModal(tx), []);
  const closeTx = useCallback(() => setTxModal(null), []);

  const value = useMemo(
    () => ({ categories, loadCategories, version, bump, toast, txModal, openTx, closeTx }),
    [categories, loadCategories, version, bump, toast, txModal, openTx, closeTx]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>{t.text}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
