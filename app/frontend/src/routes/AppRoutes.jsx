import { Route, Routes } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';
import PublicRoute from './PublicRoute';
import HomePage from '../pages/HomePage';
import CampanhasPage from '../pages/CampanhasPage';
import CampanhaDetalhePage from '../pages/CampanhaDetalhePage';
import LoginPage from '../pages/LoginPage';
import CadastroPage from '../pages/CadastroPage';
import MinhasDoacoesPage from '../pages/MinhasDoacoesPage';
import PainelInstituicaoPage from '../pages/PainelInstituicaoPage';
import NovaCampanhaPage from '../pages/NovaCampanhaPage';
import TransparenciaPage from '../pages/TransparenciaPage';
import ContaPage from '../pages/ContaPage';
import NaoEncontradaPage from '../pages/NaoEncontradaPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/campanhas" element={<CampanhasPage />} />
      <Route path="/campanhas/:id" element={<CampanhaDetalhePage />} />
      <Route path="/transparencia" element={<TransparenciaPage />} />
      <Route path="/transparencia/:id" element={<TransparenciaPage />} />
      <Route path="/entrar" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/cadastro" element={<PublicRoute><CadastroPage /></PublicRoute>} />
      <Route path="/conta" element={<PrivateRoute><ContaPage /></PrivateRoute>} />
      <Route path="/minhas-doacoes" element={<PrivateRoute perfis={['DOADOR']}><MinhasDoacoesPage /></PrivateRoute>} />
      <Route path="/painel" element={<PrivateRoute perfis={['INSTITUICAO']}><PainelInstituicaoPage /></PrivateRoute>} />
      <Route path="/painel/nova-campanha" element={<PrivateRoute perfis={['INSTITUICAO']}><NovaCampanhaPage /></PrivateRoute>} />
      <Route path="*" element={<NaoEncontradaPage />} />
    </Routes>
  );
}
