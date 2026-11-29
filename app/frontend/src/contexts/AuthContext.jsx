import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import { tokenStorage } from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(Boolean(tokenStorage.get()));

  // restaura a sessão ao abrir o app
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authService
      .me()
      .then(setUsuario)
      .catch(() => tokenStorage.clear())
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    const sair = () => setUsuario(null);
    window.addEventListener('doafacil:sessao-expirada', sair);
    return () => window.removeEventListener('doafacil:sessao-expirada', sair);
  }, []);

  const entrar = useCallback(async (email, senha) => {
    const { token, usuario: u } = await authService.login(email, senha);
    tokenStorage.set(token);
    setUsuario(u);
    return u;
  }, []);

  const cadastrar = useCallback(async (dados) => {
    const { token, usuario: u } = await authService.registrar(dados);
    tokenStorage.set(token);
    setUsuario(u);
    return u;
  }, []);

  const sair = useCallback(() => {
    tokenStorage.clear();
    setUsuario(null);
  }, []);

  const valor = useMemo(
    () => ({ usuario, carregando, entrar, cadastrar, sair, ehInstituicao: usuario?.perfil === 'INSTITUICAO', ehDoador: usuario?.perfil === 'DOADOR' }),
    [usuario, carregando, entrar, cadastrar, sair],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
