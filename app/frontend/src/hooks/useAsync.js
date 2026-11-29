import { useCallback, useEffect, useState } from 'react';
import { mensagemDeErro } from '../services/api';

// executa uma função assíncrona e controla dados/carregando/erro
export default function useAsync(fn, deps = []) {
  const [estado, setEstado] = useState({ dados: null, carregando: true, erro: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const executar = useCallback(fn, deps);

  const recarregar = useCallback(() => {
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    executar()
      .then((dados) => ativo && setEstado({ dados, carregando: false, erro: null }))
      .catch((e) => ativo && setEstado({ dados: null, carregando: false, erro: mensagemDeErro(e) }));
    return () => {
      ativo = false;
    };
  }, [executar]);

  useEffect(() => recarregar(), [recarregar]);
  return { ...estado, recarregar };
}
