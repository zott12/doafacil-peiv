import { Navigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

// páginas como login/cadastro não fazem sentido para quem já está logado
export default function PublicRoute({ children }) {
  const { usuario } = useAuth();
  return usuario ? <Navigate to="/" replace /> : children;
}
