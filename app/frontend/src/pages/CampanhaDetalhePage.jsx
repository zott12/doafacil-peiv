import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useCampanha } from '../hooks/useCampanhas';
import useAuth from '../hooks/useAuth';
import BarraProgresso from '../components/BarraProgresso';
import FormDoacao from '../components/FormDoacao';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Alerta from '../components/Alerta';
import Icone from '../components/Icone';
import { Carregando } from '../components/Carregando';
import { STATUS_CAMPANHA } from '../utils/constantes';
import { data, diasRestantes, numero } from '../utils/formatadores';

export default function CampanhaDetalhePage() {
  const { id } = useParams();
  const { dados: c, carregando, erro, recarregar } = useCampanha(id);
  const { usuario, ehDoador } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [doando, setDoando] = useState(false);
  const [sucesso, setSucesso] = useState(null);

  if (carregando) return <div className="container secao"><Carregando /></div>;
  if (erro) return <div className="container secao"><Alerta>{erro}</Alerta></div>;

  const podeDoar = c.status === 'ATIVA' && (!usuario || ehDoador);
  const quererDoar = () => (usuario ? setDoando(true) : navigate('/entrar', { state: { voltarPara: location.pathname } }));

  return (
    <div className={`container secao detalhe ${podeDoar ? 'detalhe--com-cta' : ''}`}>
      <Link to="/campanhas" className="voltar"><Icone nome="voltar" tamanho={18} /> Campanhas</Link>

      <div className="detalhe__layout">
        <div>
          <div className="detalhe__selos">
            <Badge cor={STATUS_CAMPANHA[c.status].cor}>{STATUS_CAMPANHA[c.status].rotulo}</Badge>
            {c.dataFim && <span className="chip"><Icone nome="relogio" tamanho={14} /> {diasRestantes(c.dataFim)} · até {data(c.dataFim)}</span>}
          </div>
          <h1>{c.titulo}</h1>
          <p className="detalhe__descricao">{c.descricao}</p>

          <h2>Itens da campanha</h2>
          <ul className="lista-metas">
            {c.itens.map((i) => (
              <li key={i.id}>
                <div className="lista-metas__linha">
                  <strong>{i.nome}</strong>
                  <span>{numero(i.recebido)} / {numero(i.meta)} {i.unidade}</span>
                </div>
                <BarraProgresso percentual={i.percentual} prometido={i.prometido} meta={i.meta} rotulo={`Progresso de ${i.nome}`} />
                <p className="texto-suave lista-metas__info">
                  {i.prometido > 0 && <>{numero(i.prometido)} a caminho · </>}
                  {i.faltam > 0 ? <>faltam {numero(i.faltam)}</> : <span className="texto-verde">meta coberta</span>}
                </p>
              </li>
            ))}
          </ul>
          <p className="legenda-progresso texto-suave">
            <span className="ponto ponto--recebido" /> recebido <span className="ponto ponto--prometido" /> agendado
          </p>
        </div>

        <aside className="card detalhe__lateral">
          <p className="detalhe__pct"><strong>{c.percentual}%</strong> da meta total</p>
          <BarraProgresso percentual={c.percentual} />
          <div className="detalhe__inst">
            <p className="texto-suave">Organizado por</p>
            <p><strong>{c.instituicao.nome}</strong></p>
            <p className="texto-suave"><Icone nome="local" tamanho={15} /> {c.instituicao.endereco}, {c.instituicao.cidade}/{c.instituicao.uf}</p>
            {c.instituicao.telefone && <p><a href={`tel:${c.instituicao.telefone.replace(/\D/g, '')}`}>{c.instituicao.telefone}</a></p>}
          </div>
          {sucesso && (
            <Alerta tipo="sucesso">
              Doação #{sucesso.id} registrada! Acompanhe em <Link to="/minhas-doacoes">Minhas doações</Link>.
            </Alerta>
          )}
          {podeDoar && <button className="btn btn--primario btn--bloco detalhe__cta" onClick={quererDoar}>Quero doar</button>}
          {usuario && !ehDoador && <p className="texto-suave">Doações são feitas com uma conta de doador.</p>}
          <Link to={`/transparencia/${c.id}`} className="btn btn--fantasma btn--bloco">Relatório de transparência</Link>
        </aside>
      </div>

      {podeDoar && (
        <div className="cta-fixa">
          <button className="btn btn--primario btn--bloco" onClick={quererDoar}>Quero doar</button>
        </div>
      )}

      <Modal aberto={doando} titulo={`Doar para: ${c.titulo}`} onFechar={() => setDoando(false)}>
        <FormDoacao campanha={c} onSucesso={(d) => { setDoando(false); setSucesso(d); recarregar(); }} />
      </Modal>
    </div>
  );
}
