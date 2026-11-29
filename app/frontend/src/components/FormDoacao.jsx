import { useState } from 'react';
import * as doacaoService from '../services/doacaoService';
import { mensagemDeErro } from '../services/api';
import { paraInputDataHora } from '../utils/formatadores';
import useOnline from '../hooks/useOnline';
import Alerta from './Alerta';

export default function FormDoacao({ campanha, onSucesso }) {
  const online = useOnline();
  const [qtd, setQtd] = useState({});
  const [tipo, setTipo] = useState('ENTREGA');
  const amanha = new Date(Date.now() + 86400000);
  amanha.setHours(14, 0, 0, 0);
  const [dataHora, setDataHora] = useState(paraInputDataHora(amanha));
  const [endereco, setEndereco] = useState('');
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const itens = Object.entries(qtd)
    .filter(([, q]) => Number(q) > 0)
    .map(([id, q]) => ({ itemCampanhaId: Number(id), quantidade: Number(q) }));

  const alterar = (id, delta) => setQtd((a) => ({ ...a, [id]: Math.max(0, (Number(a[id]) || 0) + delta) }));

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (!itens.length) return setErro('Escolha a quantidade de pelo menos um item.');
    if (tipo === 'COLETA' && endereco.trim().length < 5) return setErro('Informe o endereço para a coleta.');
    setEnviando(true);
    try {
      const doacao = await doacaoService.registrar({
        campanhaId: campanha.id,
        itens,
        observacao: observacao.trim() || undefined,
        agendamento: { tipo, dataHora: new Date(dataHora).toISOString(), endereco: tipo === 'COLETA' ? endereco.trim() : undefined },
      });
      onSucesso(doacao);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <fieldset className="form__grupo">
        <legend>O que você vai doar?</legend>
        <ul className="lista-itens-doacao">
          {campanha.itens.map((i) => (
            <li key={i.id}>
              <div>
                <strong>{i.nome}</strong>
                <span className="texto-suave"> · faltam {i.faltam} {i.unidade}</span>
              </div>
              <div className="contador" role="group" aria-label={`Quantidade de ${i.nome}`}>
                <button type="button" onClick={() => alterar(i.id, -1)} aria-label="Diminuir">−</button>
                <input inputMode="numeric" pattern="[0-9]*" value={qtd[i.id] || 0} aria-label={`Quantidade de ${i.nome} em ${i.unidade}`}
                  onChange={(e) => setQtd((a) => ({ ...a, [i.id]: e.target.value.replace(/\D/g, '') }))} />
                <button type="button" onClick={() => alterar(i.id, 1)} aria-label="Aumentar">+</button>
              </div>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset className="form__grupo">
        <legend>Como os itens chegam até a instituição?</legend>
        <div className="segmentado">
          <label className={tipo === 'ENTREGA' ? 'ativo' : ''}>
            <input type="radio" name="tipo" value="ENTREGA" checked={tipo === 'ENTREGA'} onChange={() => setTipo('ENTREGA')} />
            Eu levo
          </label>
          <label className={tipo === 'COLETA' ? 'ativo' : ''}>
            <input type="radio" name="tipo" value="COLETA" checked={tipo === 'COLETA'} onChange={() => setTipo('COLETA')} />
            Buscar em casa
          </label>
        </div>
        {tipo === 'ENTREGA' && (
          <p className="texto-suave">Endereço da instituição: {campanha.instituicao.endereco}, {campanha.instituicao.cidade}</p>
        )}
        <div className="form__linha">
          <label className="campo">
            <span>Dia e horário</span>
            <input type="datetime-local" value={dataHora} min={paraInputDataHora(new Date())} onChange={(e) => setDataHora(e.target.value)} required />
          </label>
          {tipo === 'COLETA' && (
            <label className="campo">
              <span>Endereço para coleta</span>
              <input value={endereco} onChange={(e) => setEndereco(e.target.value)} autoComplete="street-address" placeholder="Rua, número, bairro" required />
            </label>
          )}
        </div>
        <label className="campo">
          <span>Observação (opcional)</span>
          <textarea rows={2} value={observacao} maxLength={500} onChange={(e) => setObservacao(e.target.value)} />
        </label>
      </fieldset>

      <Alerta onFechar={() => setErro('')}>{erro}</Alerta>
      <button className="btn btn--primario btn--bloco" disabled={enviando || !online}>
        {!online ? 'Sem internet — conecte para doar' : enviando ? 'Enviando…' : `Confirmar doação${itens.length ? ` (${itens.length} ${itens.length > 1 ? 'itens' : 'item'})` : ''}`}
      </button>
    </form>
  );
}
