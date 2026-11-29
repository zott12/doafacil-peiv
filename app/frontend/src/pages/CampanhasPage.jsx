import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCampanhas } from '../hooks/useCampanhas';
import CardCampanha from '../components/CardCampanha';
import { Carregando, Vazio } from '../components/Carregando';
import Alerta from '../components/Alerta';
import Icone from '../components/Icone';

export default function CampanhasPage() {
  const [params, setParams] = useSearchParams();
  const busca = params.get('busca') || '';
  const status = params.get('status') || 'ATIVA';
  const pagina = Number(params.get('pagina') || 1);
  const [texto, setTexto] = useState(busca);

  // pesquisa com atraso para não chamar a API a cada letra
  useEffect(() => {
    const t = setTimeout(() => {
      if (texto !== busca) setParams((p) => { p.set('busca', texto); p.delete('pagina'); return p; }, { replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [texto, busca, setParams]);

  const { dados, carregando, erro, recarregar } = useCampanhas({ busca: busca || undefined, status, pagina, limite: 9 });

  const mudar = (chave, valor) => setParams((p) => { p.set(chave, valor); if (chave !== 'pagina') p.delete('pagina'); return p; });

  return (
    <div className="container secao">
      <h1>Campanhas</h1>
      <div className="filtros">
        <label className="campo-busca">
          <Icone nome="busca" tamanho={18} />
          <input type="search" placeholder="Buscar por item, campanha ou instituição" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar campanhas" />
        </label>
        <div className="segmentado segmentado--pequeno" role="group" aria-label="Situação">
          {[['ATIVA', 'Ativas'], ['ENCERRADA', 'Encerradas']].map(([v, r]) => (
            <button key={v} type="button" className={status === v ? 'ativo' : ''} onClick={() => mudar('status', v)} aria-pressed={status === v}>{r}</button>
          ))}
        </div>
      </div>

      {erro && <Alerta>{erro} <button className="link" onClick={recarregar}>Tentar de novo</button></Alerta>}
      {carregando ? <Carregando linhas={6} /> : dados && (
        dados.dados.length === 0 ? (
          <Vazio titulo="Nenhuma campanha encontrada">Tente outra palavra ou veja as campanhas encerradas.</Vazio>
        ) : (
          <>
            <p className="texto-suave">{dados.paginacao.total} campanha(s)</p>
            <div className="grade">{dados.dados.map((c) => <CardCampanha key={c.id} campanha={c} />)}</div>
            {dados.paginacao.paginas > 1 && (
              <nav className="paginacao" aria-label="Paginação">
                <button className="btn btn--fantasma" disabled={pagina <= 1} onClick={() => mudar('pagina', pagina - 1)}>Anterior</button>
                <span>{pagina} de {dados.paginacao.paginas}</span>
                <button className="btn btn--fantasma" disabled={pagina >= dados.paginacao.paginas} onClick={() => mudar('pagina', pagina + 1)}>Próxima</button>
              </nav>
            )}
          </>
        )
      )}
    </div>
  );
}
