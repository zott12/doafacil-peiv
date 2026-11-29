import api from './api';

export const listar = (params) => api.get('/campanhas', { params }).then((r) => r.data);
export const minhas = (params) => api.get('/campanhas/minhas', { params }).then((r) => r.data);
export const buscar = (id) => api.get(`/campanhas/${id}`).then((r) => r.data);
export const criar = (dados) => api.post('/campanhas', dados).then((r) => r.data);
export const atualizar = (id, dados) => api.put(`/campanhas/${id}`, dados).then((r) => r.data);
export const alterarStatus = (id, status) => api.patch(`/campanhas/${id}/status`, { status }).then((r) => r.data);
