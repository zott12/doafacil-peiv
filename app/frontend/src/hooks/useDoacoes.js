import useAsync from './useAsync';
import * as doacaoService from '../services/doacaoService';

export const useMinhasDoacoes = () => useAsync(() => doacaoService.minhas(), []);
export const useDoacoesRecebidas = (status) => useAsync(() => doacaoService.recebidas(status), [status]);
