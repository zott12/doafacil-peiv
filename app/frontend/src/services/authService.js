import api from './api';

export const login = (email, senha) => api.post('/auth/login', { email, senha }).then((r) => r.data);
export const registrar = (dados) => api.post('/auth/registrar', dados).then((r) => r.data);
export const me = () => api.get('/auth/me').then((r) => r.data);
