import { useRegisterSW } from 'virtual:pwa-register/react';

// Registra o service worker e avisa quando há uma versão nova publicada
export default function AvisoAtualizacao() {
  const {
    needRefresh: [precisaAtualizar, setPrecisaAtualizar],
    offlineReady: [prontoOffline, setProntoOffline],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // verifica atualização a cada hora enquanto o app está aberto
      if (reg) setInterval(() => reg.update(), 60 * 60 * 1000);
    },
  });

  if (!precisaAtualizar && !prontoOffline) return null;
  return (
    <div className="toast" role="status">
      {precisaAtualizar ? (
        <>
          <span>Nova versão do DoaFácil disponível.</span>
          <button type="button" className="btn btn--primario btn--pequeno" onClick={() => updateServiceWorker(true)}>Atualizar</button>
        </>
      ) : (
        <span>Pronto! O app também funciona sem internet.</span>
      )}
      <button type="button" className="alerta__fechar" aria-label="Fechar"
        onClick={() => { setPrecisaAtualizar(false); setProntoOffline(false); }}>×</button>
    </div>
  );
}
