import api from './api';

export const resumo = () => api.get('/relatorios/resumo').then((r) => r.data);
export const campanha = (id) => api.get(`/relatorios/campanhas/${id}`).then((r) => r.data);
