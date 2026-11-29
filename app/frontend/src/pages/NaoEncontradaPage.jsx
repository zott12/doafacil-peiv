import { Link } from 'react-router-dom';

export default function NaoEncontradaPage() {
  return (
    <div className="container secao vazio">
      <p className="vazio__titulo">Página não encontrada</p>
      <Link to="/" className="btn btn--primario">Voltar ao início</Link>
    </div>
  );
}
