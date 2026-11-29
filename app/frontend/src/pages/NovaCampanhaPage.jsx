import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as campanhaService from '../services/campanhaService';
import { mensagemDeErro } from '../services/api';
import Alerta from '../components/Alerta';
import Icone from '../components/Icone';

const itemVazio = () => ({ chave: crypto.randomUUID?.() || String(Math.random()), nome: '', unidade: 'un', meta: '' });

export default function NovaCampanhaPage() {
  const navigate = useNavigate();
  const [f, setF] = useState({ titulo: '', descricao: '', dataFim: '' });
  const [itens, setItens] = useState([itemVazio()]);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const mudarItem = (chave, campo, valor) => setItens((l) => l.map((i) => (i.chave === chave ? { ...i, [campo]: valor } : i)));

  async function salvar(status) {
    setErro('');
    const validos = itens.filter((i) => i.nome.trim() && Number(i.meta) > 0);
    if (f.titulo.trim().length < 5) return setErro('O título precisa ter pelo menos 5 letras.');
    if (f.descricao.trim().length < 10) return setErro('Descreva a campanha com pelo menos 10 letras.');
    if (!validos.length) return setErro('Adicione pelo menos um item com meta.');
    setEnviando(true);
    try {
      const c = await campanhaService.criar({
        titulo: f.titulo.trim(),
        descricao: f.descricao.trim(),
        dataFim: f.dataFim || undefined,
        status,
        itens: validos.map(({ nome, unidade, meta }) => ({ nome: nome.trim(), unidade: unidade.trim() || 'un', meta: Number(meta) })),
      });
      navigate(`/campanhas/${c.id}`);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container secao container--estreito">
      <Link to="/painel" className="voltar"><Icone nome="voltar" tamanho={18} /> Painel</Link>
      <h1>Nova campanha</h1>
      <form className="form" onSubmit={(e) => { e.preventDefault(); salvar('ATIVA'); }} noValidate>
        <label className="campo"><span>Título</span>
          <input value={f.titulo} maxLength={120} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder="Ex.: Cesta básica de dezembro" />
        </label>
        <label className="campo"><span>Descrição</span>
          <textarea rows={4} value={f.descricao} maxLength={2000} onChange={(e) => setF({ ...f, descricao: e.target.value })} placeholder="Para quem é, por que agora, como será usada" />
        </label>
        <label className="campo campo--curto"><span>Termina em (opcional)</span>
          <input type="date" value={f.dataFim} onChange={(e) => setF({ ...f, dataFim: e.target.value })} />
        </label>

        <fieldset className="form__grupo">
          <legend>Itens e metas</legend>
          {itens.map((i, idx) => (
            <div key={i.chave} className="linha-item">
              <label className="campo"><span>Item {idx + 1}</span><input value={i.nome} onChange={(e) => mudarItem(i.chave, 'nome', e.target.value)} placeholder="Arroz 5 kg" /></label>
              <label className="campo"><span>Unidade</span><input value={i.unidade} onChange={(e) => mudarItem(i.chave, 'unidade', e.target.value)} /></label>
              <label className="campo"><span>Meta</span><input inputMode="numeric" value={i.meta} onChange={(e) => mudarItem(i.chave, 'meta', e.target.value.replace(/\D/g, ''))} /></label>
              <button type="button" className="btn btn--fantasma btn--icone" aria-label={`Remover item ${idx + 1}`} disabled={itens.length === 1}
                onClick={() => setItens((l) => l.filter((x) => x.chave !== i.chave))}><Icone nome="fechar" /></button>
            </div>
          ))}
          <button type="button" className="btn btn--fantasma" onClick={() => setItens((l) => [...l, itemVazio()])}><Icone nome="mais" tamanho={18} /> Adicionar item</button>
        </fieldset>

        <Alerta onFechar={() => setErro('')}>{erro}</Alerta>
        <div className="acoes-form">
          <button type="button" className="btn btn--fantasma" disabled={enviando} onClick={() => salvar('RASCUNHO')}>Salvar rascunho</button>
          <button className="btn btn--primario" disabled={enviando}>{enviando ? 'Publicando…' : 'Publicar campanha'}</button>
        </div>
      </form>
    </div>
  );
}
