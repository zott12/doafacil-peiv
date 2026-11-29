import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import BotaoInstalar from '../components/BotaoInstalar';

export default function ContaPage() {
  const { usuario, sair, ehInstituicao } = useAuth();
  return (
    <div className="container secao container--estreito">
      <h1>Minha conta</h1>
      <div className="card">
        <p><strong>{usuario.nome}</strong></p>
        <p className="texto-suave">{usuario.email}</p>
        <p className="texto-suave">Perfil: {ehInstituicao ? `Instituição — ${usuario.instituicao?.nome}` : 'Doador'}</p>
      </div>
      <div className="lista-botoes">
        <Link className="btn btn--fantasma btn--bloco" to={ehInstituicao ? '/painel' : '/minhas-doacoes'}>{ehInstituicao ? 'Painel da instituição' : 'Minhas doações'}</Link>
        <BotaoInstalar />
        <button className="btn btn--perigo btn--bloco" onClick={sair}>Sair</button>
      </div>
    </div>
  );
}
