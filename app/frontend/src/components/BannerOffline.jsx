import useOnline from '../hooks/useOnline';
import Icone from './Icone';

export default function BannerOffline() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="banner-offline" role="status">
      <Icone nome="offline" tamanho={18} />
      Você está offline. Mostrando as últimas campanhas salvas no aparelho.
    </div>
  );
}
