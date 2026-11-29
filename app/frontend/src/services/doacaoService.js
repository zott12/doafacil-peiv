import api from './api';

export const registrar = (dados) => api.post('/doacoes', dados).then((r) => r.data);
export const minhas = () => api.get('/doacoes/minhas').then((r) => r.data);
export const recebidas = (status) => api.get('/doacoes/recebidas', { params: { status } }).then((r) => r.data);
export const alterarStatus = (id, dados) => api.patch(`/doacoes/${id}/status`, dados).then((r) => r.data);
