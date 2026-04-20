import { createContext, useContext, useState } from 'react';
import api from '../api';

const Ctx = createContext(null);

const ROL_LABEL = { pastor:'Pastor', copastor:'Co-Pastor', secretario:'Secretario', tesorero:'Tesorero', sindico:'Síndico', multimedia:'Multimedia', miembro:'Miembro' };
const ROL_COLOR = { pastor:'bg-amber-100 text-amber-800', copastor:'bg-violet-100 text-violet-800', secretario:'bg-blue-100 text-blue-800', tesorero:'bg-emerald-100 text-emerald-800', sindico:'bg-teal-100 text-teal-800', multimedia:'bg-pink-100 text-pink-800', miembro:'bg-slate-100 text-slate-700' };
const CAN_PRINT = ['pastor','copastor','secretario','tesorero','sindico'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('ieapes_user')); } catch { return null; } });

  const login = async (email, password, extra = {}) => {
    const payload = extra.modo === 'miembro'
      ? { username: extra.username, password: extra.password, modo: 'miembro' }
      : { email, password };
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('ieapes_token', data.token);
    localStorage.setItem('ieapes_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('ieapes_token');
    localStorage.removeItem('ieapes_user');
    setUser(null);
  };

  const is = (...roles) => user && roles.includes(user.rol);
  const canPrint = () => user && CAN_PRINT.includes(user.rol);
  const isAdmin = () => is('pastor','copastor');
  const isPastor = () => is('pastor');

  const updateUser = (data) => {
    const updated = { ...user, ...data };
    localStorage.setItem('ieapes_user', JSON.stringify(updated));
    setUser(updated);
  };

  return (
    <Ctx.Provider value={{ user, login, logout, updateUser, is, canPrint, isAdmin, isPastor, ROL_LABEL, ROL_COLOR }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
