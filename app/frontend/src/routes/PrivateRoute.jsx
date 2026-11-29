import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { Carregando } from '../components/Carregando';

export default function PrivateRoute({ perfis, children }) {
  const { usuario, carregando } = useAuth();
  const location = useLocation();
  if (carregando) return <div className="container secao"><Carregando /></div>;
  if (!usuario) return <Navigate to="/entrar" replace state={{ voltarPara: location.pathname }} />;
  if (perfis && !perfis.includes(usuario.perfil)) return <Navigate to="/" replace />;
  return children;
}
