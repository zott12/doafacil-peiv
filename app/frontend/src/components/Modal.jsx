import { useEffect, useRef } from 'react';
import Icone from './Icone';

// No celular abre como "bottom sheet"; no desktop, centralizado.
export default function Modal({ aberto, titulo, onFechar, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog ref={ref} className="modal" onClose={onFechar} onClick={(e) => e.target === ref.current && onFechar()}>
      <div className="modal__corpo">
        <div className="modal__cabecalho">
          <h2>{titulo}</h2>
          <button type="button" className="btn btn--fantasma btn--icone" onClick={onFechar} aria-label="Fechar">
            <Icone nome="fechar" />
          </button>
        </div>
        {aberto && children}
      </div>
    </dialog>
  );
}
