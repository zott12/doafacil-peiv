import { Link, NavLink } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Logo from './Logo';
import Icone from './Icone';
import BotaoInstalar from './BotaoInstalar';

// Cabeçalho: no celular mostra só logo + ações; no desktop mostra a navegação completa.
export default function Header() {
  const { usuario, sair, ehInstituicao, ehDoador } = useAuth();
  return (
    <header className="header">
      <div className="container header__conteudo">
        <Link to="/" className="marca" aria-label="DoaFácil — início">
          <Logo />
          <span>Doa<strong>Fácil</strong></span>
        </Link>

        <nav className="header__nav" aria-label="Principal">
          <NavLink to="/" end>Início</NavLink>
          <NavLink to="/campanhas">Campanhas</NavLink>
          <NavLink to="/transparencia">Transparência</NavLink>
          {ehDoador && <NavLink to="/minhas-doacoes">Minhas doações</NavLink>}
          {ehInstituicao && <NavLink to="/painel">Painel da instituição</NavLink>}
        </nav>

        <div className="header__acoes">
          <BotaoInstalar compacto />
          {usuario ? (
            <>
              <span className="header__ola">Olá, {usuario.nome.split(' ')[0]}</span>
              <button type="button" className="btn btn--fantasma btn--icone" onClick={sair} aria-label="Sair">
                <Icone nome="sair" />
              </button>
            </>
          ) : (
            <Link to="/entrar" className="btn btn--primario btn--pequeno">Entrar</Link>
          )}
        </div>
      </div>
    </header>
  );
}
