import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import Footer from './components/Footer';
import BannerOffline from './components/BannerOffline';
import AvisoAtualizacao from './components/AvisoAtualizacao';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="app">
      <a href="#conteudo" className="pular-link">Pular para o conteúdo</a>
      <Header />
      <BannerOffline />
      <main id="conteudo" className="app__main">
        <AppRoutes />
      </main>
      <Footer />
      <BottomNav />
      <AvisoAtualizacao />
    </div>
  );
}
