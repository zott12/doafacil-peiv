import { Link } from 'react-router-dom';
import BarraProgresso from './BarraProgresso';
import Icone from './Icone';
import { diasRestantes } from '../utils/formatadores';

export default function CardCampanha({ campanha }) {
  const prazo = diasRestantes(campanha.dataFim);
  const faltando = campanha.itens.filter((i) => i.faltam > 0).slice(0, 3);
  return (
    <article className="card card-campanha">
      <div className="card-campanha__topo">
        <span className="texto-suave card-campanha__inst">{campanha.instituicao.nome}</span>
        {prazo && <span className="chip"><Icone nome="relogio" tamanho={14} /> {prazo}</span>}
      </div>
      <h3>
        <Link to={`/campanhas/${campanha.id}`} className="link-card">{campanha.titulo}</Link>
      </h3>
      <p className="card-campanha__local texto-suave">
        <Icone nome="local" tamanho={15} /> {campanha.instituicao.cidade}/{campanha.instituicao.uf}
      </p>
      <div className="card-campanha__meta">
        <BarraProgresso percentual={campanha.percentual} />
        <span><strong>{campanha.percentual}%</strong> da meta</span>
      </div>
      {faltando.length > 0 && (
        <p className="card-campanha__falta">
          <span className="texto-suave">Precisa de: </span>
          {faltando.map((i) => i.nome).join(' · ')}
        </p>
      )}
    </article>
  );
}
