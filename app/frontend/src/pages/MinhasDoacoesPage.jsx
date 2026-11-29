import { Link } from 'react-router-dom';
import { useMinhasDoacoes } from '../hooks/useDoacoes';
import * as doacaoService from '../services/doacaoService';
import { mensagemDeErro } from '../services/api';
import TabelaDoacoes from '../components/TabelaDoacoes';
import Alerta from '../components/Alerta';
import { Carregando, Vazio } from '../components/Carregando';
import { useState } from 'react';

export default function MinhasDoacoesPage() {
  const { dados, carregando, erro, recarregar } = useMinhasDoacoes();
  const [msg, setMsg] = useState('');

  async function cancelar(d) {
    if (!window.confirm(`Cancelar a doação #${d.id}?`)) return;
    try {
      await doacaoService.alterarStatus(d.id, { status: 'CANCELADA' });
      recarregar();
    } catch (e) {
      setMsg(mensagemDeErro(e));
    }
  }

  return (
    <div className="container secao">
      <h1>Minhas doações</h1>
      <Alerta onFechar={() => setMsg('')}>{msg || erro}</Alerta>
      {carregando ? <Carregando /> : dados?.length === 0 ? (
        <Vazio titulo="Você ainda não fez nenhuma doação">
          <Link to="/campanhas" className="btn btn--primario">Ver campanhas</Link>
        </Vazio>
      ) : dados && (
        <TabelaDoacoes doacoes={dados} visao="doador"
          acoes={(d) => ['PENDENTE', 'AGENDADA'].includes(d.status) && (
            <button className="btn btn--fantasma btn--pequeno" onClick={() => cancelar(d)}>Cancelar</button>
          )} />
      )}
    </div>
  );
}
