import useAsync from './useAsync';
import * as campanhaService from '../services/campanhaService';

export function useCampanhas(filtros) {
  const chave = JSON.stringify(filtros);
  return useAsync(() => campanhaService.listar(filtros), [chave]);
}

export function useCampanha(id) {
  return useAsync(() => campanhaService.buscar(id), [id]);
}
