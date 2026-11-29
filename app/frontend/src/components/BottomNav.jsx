import { NavLink } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Icone from './Icone';

// Barra de navegação inferior, visível apenas em telas pequenas (padrão de app mobile)
export default function BottomNav() {
  const { usuario, ehInstituicao } = useAuth();
  const itens = [
    { to: '/', icone: 'inicio', rotulo: 'Início', end: true },
    { to: '/campanhas', icone: 'campanhas', rotulo: 'Campanhas' },
    ehInstituicao
      ? { to: '/painel', icone: 'painel', rotulo: 'Painel' }
      : { to: '/minhas-doacoes', icone: 'doacoes', rotulo: 'Doações' },
    { to: '/transparencia', icone: 'relatorio', rotulo: 'Transparência' },
    { to: usuario ? '/conta' : '/entrar', icone: 'usuario', rotulo: usuario ? 'Conta' : 'Entrar' },
  ];
  return (
    <nav className="bottom-nav" aria-label="Navegação inferior">
      {itens.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className="bottom-nav__item">
          <Icone nome={i.icone} />
          <span>{i.rotulo}</span>
        </NavLink>
      ))}
    </nav>
  );
}
