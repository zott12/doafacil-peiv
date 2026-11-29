import axios from 'axios';

// Em produção VITE_API_URL aponta para o App Service (ex.: https://doafacil-api-prod.azurewebsites.net/api/v1).
// Em desenvolvimento usa o proxy do Vite (/api -> localhost:8080).
export const API_URL = import.meta.env.VITE_API_URL || '/api/v1';
const CHAVE_TOKEN = 'doafacil.token';

export const tokenStorage = {
  get: () => localStorage.getItem(CHAVE_TOKEN),
  set: (t) => localStorage.setItem(CHAVE_TOKEN, t),
  clear: () => localStorage.removeItem(CHAVE_TOKEN),
};

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (erro) => {
    if (erro.response?.status === 401 && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event('doafacil:sessao-expirada'));
    }
    return Promise.reject(erro);
  },
);

// Mensagem amigável para exibir em alertas
export function mensagemDeErro(erro) {
  if (!erro.response) {
    return navigator.onLine ? 'Não foi possível falar com o servidor. Tente de novo.' : 'Você está sem internet.';
  }
  const { erro: msg, detalhes } = erro.response.data || {};
  if (detalhes?.length) return `${msg} ${detalhes.map((d) => d.mensagem).join('; ')}`;
  return msg || 'Algo deu errado.';
}

export default api;
