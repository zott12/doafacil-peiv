import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDoacoesRecebidas } from '../hooks/useDoacoes';
import useAsync from '../hooks/useAsync';
import useAuth from '../hooks/useAuth';
import * as doacaoService from '../services/doacaoService';
import * as campanhaService from '../services/campanhaService';
import { mensagemDeErro } from '../services/api';
import TabelaDoacoes from '../components/TabelaDoacoes';
import BarraProgresso from '../components/BarraProgresso';
import Badge from '../components/Badge';
import Alerta from '../components/Alerta';
import Icone from '../components/Icone';
import { Carregando, Vazio } from '../components/Carregando';
import { STATUS_CAMPANHA, STATUS_DOACAO } from '../utils/constantes';

export default function PainelInstituicaoPage() {
  const { usuario } = useAuth();
  const [aba, setAba] = useState('doacoes');
  const [filtro, setFiltro] = useState('');
  const doacoes = useDoacoesRecebidas(filtro || undefined);
  const campanhas = useAsync(() => campanhaService.minhas({ limite: 50 }), []);
  const pendentes = useAsync(() => doacaoService.recebidas('PENDENTE'), [doacoes.dados]);
  const [msg, setMsg] = useState('');

  async function mudarDoacao(d, status) {
    try {
      await doacaoService.alterarStatus(d.id, { status });
      doacoes.recarregar();
      campanhas.recarregar();
    } catch (e) {
      setMsg(mensagemDeErro(e));
    }
  }
  async function mudarCampanha(c, status) {
    try {
      await campanhaService.alterarStatus(c.id, status);
      campanhas.recarregar();
    } catch (e) {
      setMsg(mensagemDeErro(e));
    }
  }

  return (
    <div className="container secao">
      <div className="secao__cabecalho">
        <div>
          <p className="sobretitulo">{usuario.instituicao?.nome}</p>
          <h1>Painel da instituição</h1>
        </div>
        <Link to="/painel/nova-campanha" className="btn btn--primario"><Icone nome="mais" tamanho={18} /> Nova campanha</Link>
      </div>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'doacoes'} className={aba === 'doacoes' ? 'ativo' : ''} onClick={() => setAba('doacoes')}>
          Doações {pendentes.dados?.length > 0 && <span className="contador-badge">{pendentes.dados.length}</span>}
        </button>
        <button role="tab" aria-selected={aba === 'campanhas'} className={aba === 'campanhas' ? 'ativo' : ''} onClick={() => setAba('campanhas')}>
          Campanhas
        </button>
      </div>
      <Alerta onFechar={() => setMsg('')}>{msg}</Alerta>

      {aba === 'doacoes' && (
        <>
          <div className="chips-filtro" role="group" aria-label="Filtrar por status">
            {[['', 'Todas'], ...Object.entries(STATUS_DOACAO).map(([k, v]) => [k, v.rotulo])].map(([k, r]) => (
              <button key={k} className={filtro === k ? 'ativo' : ''} onClick={() => setFiltro(k)} aria-pressed={filtro === k}>{r}</button>
            ))}
          </div>
          {doacoes.carregando ? <Carregando /> : doacoes.dados?.length === 0 ? <Vazio titulo="Nenhuma doação aqui" /> : doacoes.dados && (
            <TabelaDoacoes doacoes={doacoes.dados} visao="instituicao"
              acoes={(d) => ['PENDENTE', 'AGENDADA'].includes(d.status) && (
                <div className="acoes-linha">
                  {d.status === 'PENDENTE' && <button className="btn btn--secundario btn--pequeno" onClick={() => mudarDoacao(d, 'AGENDADA')}>Confirmar agenda</button>}
                  <button className="btn btn--primario btn--pequeno" onClick={() => mudarDoacao(d, 'RECEBIDA')}><Icone nome="check" tamanho={16} /> Recebida</button>
                  <button className="btn btn--fantasma btn--pequeno" onClick={() => mudarDoacao(d, 'CANCELADA')}>Cancelar</button>
                </div>
              )} />
          )}
        </>
      )}

      {aba === 'campanhas' && (
        campanhas.carregando ? <Carregando /> : campanhas.dados?.dados.length === 0 ? (
          <Vazio titulo="Nenhuma campanha ainda"><Link to="/painel/nova-campanha">Criar a primeira</Link></Vazio>
        ) : (
          <div className="grade">
            {campanhas.dados?.dados.map((c) => (
              <article key={c.id} className="card card-campanha">
                <div className="card-campanha__topo">
                  <Badge cor={STATUS_CAMPANHA[c.status].cor}>{STATUS_CAMPANHA[c.status].rotulo}</Badge>
                </div>
                <h3><Link to={`/campanhas/${c.id}`}>{c.titulo}</Link></h3>
                <div className="card-campanha__meta"><BarraProgresso percentual={c.percentual} /><span><strong>{c.percentual}%</strong></span></div>
                <div className="acoes-linha">
                  {c.status !== 'ATIVA' && <button className="btn btn--secundario btn--pequeno" onClick={() => mudarCampanha(c, 'ATIVA')}>Publicar</button>}
                  {c.status === 'ATIVA' && <button className="btn btn--fantasma btn--pequeno" onClick={() => mudarCampanha(c, 'ENCERRADA')}>Encerrar</button>}
                  <Link className="btn btn--fantasma btn--pequeno" to={`/transparencia/${c.id}`}>Relatório</Link>
                </div>
              </article>
            ))}
          </div>
        )
      )}
    </div>
  );
}
