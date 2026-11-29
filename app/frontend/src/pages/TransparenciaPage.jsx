import { Link, useNavigate, useParams } from 'react-router-dom';
import useAsync from '../hooks/useAsync';
import * as relatorioService from '../services/relatorioService';
import * as campanhaService from '../services/campanhaService';
import BarraProgresso from '../components/BarraProgresso';
import Alerta from '../components/Alerta';
import { Carregando } from '../components/Carregando';
import { STATUS_DOACAO } from '../utils/constantes';
import { data, dataHora, numero } from '../utils/formatadores';

export default function TransparenciaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const lista = useAsync(async () => {
    const [a, e] = await Promise.all([campanhaService.listar({ limite: 50 }), campanhaService.listar({ status: 'ENCERRADA', limite: 50 })]);
    return [...a.dados, ...e.dados];
  }, []);
  const rel = useAsync(() => (id ? relatorioService.campanha(id) : Promise.resolve(null)), [id]);

  return (
    <div className="container secao">
      <h1>Transparência</h1>
      <p className="texto-suave">Quanto cada campanha já recebeu. Os dados dos doadores não aparecem aqui.</p>
      <label className="campo campo--curto">
        <span>Campanha</span>
        <select value={id || ''} onChange={(e) => navigate(`/transparencia/${e.target.value}`)}>
          <option value="" disabled>Escolha uma campanha</option>
          {lista.dados?.map((c) => <option key={c.id} value={c.id}>{c.titulo} — {c.instituicao.nome}</option>)}
        </select>
      </label>

      {rel.erro && <Alerta>{rel.erro}</Alerta>}
      {id && rel.carregando && <Carregando />}
      {rel.dados && (
        <div className="relatorio">
          <div className="relatorio__cabecalho card">
            <div>
              <h2>{rel.dados.campanha.titulo}</h2>
              <p className="texto-suave">{rel.dados.campanha.instituicao}</p>
            </div>
            <p className="relatorio__pct">{rel.dados.campanha.percentual}%</p>
          </div>

          <div className="relatorio__status">
            {Object.entries(STATUS_DOACAO).map(([k, v]) => (
              <div key={k} className="card"><span className="texto-suave">{v.rotulo}</span><strong>{rel.dados.doacoesPorStatus[k] || 0}</strong></div>
            ))}
          </div>

          <table className="tabela-responsiva">
            <thead><tr><th>Item</th><th>Meta</th><th>Recebido</th><th>Agendado</th><th>Progresso</th></tr></thead>
            <tbody>
              {rel.dados.itens.map((i) => (
                <tr key={i.id}>
                  <td data-rotulo="Item"><strong>{i.nome}</strong></td>
                  <td data-rotulo="Meta">{numero(i.meta)} {i.unidade}</td>
                  <td data-rotulo="Recebido">{numero(i.recebido)}</td>
                  <td data-rotulo="Agendado">{numero(i.prometido)}</td>
                  <td data-rotulo="Progresso" className="celula-progresso"><BarraProgresso percentual={i.percentual} /> {i.percentual}%</td>
                </tr>
              ))}
            </tbody>
          </table>

          {rel.dados.ultimasEntregas.length > 0 && (
            <>
              <h3>Últimas entregas recebidas</h3>
              <ul className="linha-tempo">
                {rel.dados.ultimasEntregas.map((e, k) => (
                  <li key={k}><span className="texto-suave">{data(e.data)}</span> {e.itens.join(', ')}</li>
                ))}
              </ul>
            </>
          )}
          <p className="texto-suave">Gerado em {dataHora(rel.dados.geradoEm)} · <Link to={`/campanhas/${id}`}>ver campanha</Link></p>
        </div>
      )}
    </div>
  );
}
