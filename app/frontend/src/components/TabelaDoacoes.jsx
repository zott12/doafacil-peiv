import Badge from './Badge';
import { STATUS_DOACAO } from '../utils/constantes';
import { dataHora } from '../utils/formatadores';

// Tabela no desktop; no celular cada linha vira um cartão (CSS: .tabela-responsiva)
export default function TabelaDoacoes({ doacoes, visao = 'doador', acoes }) {
  return (
    <table className="tabela-responsiva">
      <thead>
        <tr>
          <th>#</th>
          <th>{visao === 'doador' ? 'Campanha' : 'Doador'}</th>
          <th>Itens</th>
          <th>Entrega</th>
          <th>Status</th>
          {acoes && <th><span className="sr-only">Ações</span></th>}
        </tr>
      </thead>
      <tbody>
        {doacoes.map((d) => (
          <tr key={d.id}>
            <td data-rotulo="Doação">#{d.id}</td>
            <td data-rotulo={visao === 'doador' ? 'Campanha' : 'Doador'}>
              {visao === 'doador' ? (
                <>
                  <strong>{d.campanha.titulo}</strong>
                  <div className="texto-suave">{d.campanha.instituicao.nome}</div>
                </>
              ) : (
                <>
                  <strong>{d.doador.nome}</strong>
                  <div className="texto-suave">{d.campanha.titulo}</div>
                </>
              )}
            </td>
            <td data-rotulo="Itens">
              {d.itens.map((i) => <div key={i.id}>{i.quantidade} {i.itemCampanha.unidade} · {i.itemCampanha.nome}</div>)}
            </td>
            <td data-rotulo="Entrega">
              {d.agendamento ? (
                <>
                  {dataHora(d.agendamento.dataHora)}
                  <div className="texto-suave">{d.agendamento.tipo === 'COLETA' ? `Coleta: ${d.agendamento.endereco}` : 'Doador leva'}</div>
                </>
              ) : '—'}
            </td>
            <td data-rotulo="Status"><Badge cor={STATUS_DOACAO[d.status].cor}>{STATUS_DOACAO[d.status].rotulo}</Badge></td>
            {acoes && <td data-rotulo="Ações" className="tabela-responsiva__acoes">{acoes(d)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
