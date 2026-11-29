import { useEffect, useState } from 'react';

// Captura o evento beforeinstallprompt (Chrome/Edge/Android) para mostrar
// um botão "Instalar app". No iOS a instalação é pelo menu Compartilhar.
export default function useInstalarApp() {
  const [evento, setEvento] = useState(null);
  const [instalado, setInstalado] = useState(
    window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true,
  );

  useEffect(() => {
    const antes = (e) => {
      e.preventDefault();
      setEvento(e);
    };
    const depois = () => {
      setInstalado(true);
      setEvento(null);
    };
    window.addEventListener('beforeinstallprompt', antes);
    window.addEventListener('appinstalled', depois);
    return () => {
      window.removeEventListener('beforeinstallprompt', antes);
      window.removeEventListener('appinstalled', depois);
    };
  }, []);

  const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalar = async () => {
    if (!evento) return;
    evento.prompt();
    await evento.userChoice;
    setEvento(null);
  };
  return { podeInstalar: Boolean(evento), instalar, instalado, ehIOS };
}
