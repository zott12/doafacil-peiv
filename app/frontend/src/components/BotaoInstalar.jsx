import { useState } from 'react';
import useInstalarApp from '../hooks/useInstalarApp';
import Icone from './Icone';
import Modal from './Modal';

export default function BotaoInstalar({ compacto = false }) {
  const { podeInstalar, instalar, instalado, ehIOS } = useInstalarApp();
  const [ajudaIOS, setAjudaIOS] = useState(false);
  if (instalado || (!podeInstalar && !ehIOS)) return null;
  return (
    <>
      <button type="button" className={`btn btn--secundario ${compacto ? 'btn--pequeno' : ''}`}
        onClick={() => (podeInstalar ? instalar() : setAjudaIOS(true))}>
        <Icone nome="baixar" tamanho={18} /> {compacto ? 'Instalar' : 'Instalar o app'}
      </button>
      <Modal aberto={ajudaIOS} titulo="Instalar no iPhone" onFechar={() => setAjudaIOS(false)}>
        <ol className="lista-passos">
          <li>Toque no botão <strong>Compartilhar</strong> do Safari.</li>
          <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
          <li>Confirme em <strong>Adicionar</strong>. O DoaFácil abre como um app.</li>
        </ol>
      </Modal>
    </>
  );
}
