import { Link } from 'react-router-dom';
import useAsync from '../hooks/useAsync';
import { useCampanhas } from '../hooks/useCampanhas';
import * as relatorioService from '../services/relatorioService';
import CardCampanha from '../components/CardCampanha';
import BotaoInstalar from '../components/BotaoInstalar';
import { Carregando } from '../components/Carregando';
import { numero } from '../utils/formatadores';

export default function HomePage() {
  const resumo = useAsync(() => relatorioService.resumo(), []);
  const destaques = useCampanhas({ limite: 3 });

  return (
    <>
      <section className="hero">
        <div className="container hero__conteudo">
          <div>
            <p className="sobretitulo">São Miguel do Oeste e região</p>
            <h1>Doe o que falta, para quem precisa, perto de você.</h1>
            <p className="hero__texto">
              Bancos de alimentos, associações e pastorais publicam aqui o que estão precisando.
              Você escolhe os itens, agenda a entrega e acompanha até chegar.
            </p>
            <div className="hero__acoes">
              <Link to="/campanhas" className="btn btn--primario">Ver campanhas</Link>
              <BotaoInstalar />
            </div>
          </div>
          <dl className="numeros">
            {[
              ['Campanhas ativas', resumo.dados?.campanhasAtivas],
              ['Instituições', resumo.dados?.instituicoes],
              ['Doações entregues', resumo.dados?.doacoesRecebidas],
              ['Itens arrecadados', resumo.dados?.itensArrecadados],
            ].map(([rotulo, valor]) => (
              <div key={rotulo}>
                <dd>{resumo.carregando ? '…' : numero(valor)}</dd>
                <dt>{rotulo}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container secao">
        <div className="secao__cabecalho">
          <h2>Precisando agora</h2>
          <Link to="/campanhas">Ver todas</Link>
        </div>
        {destaques.carregando ? <Carregando /> : (
          <div className="grade">
            {destaques.dados?.dados.map((c) => <CardCampanha key={c.id} campanha={c} />)}
          </div>
        )}
      </section>

      <section className="container secao">
        <h2>Como funciona</h2>
        <ol className="passos">
          <li><strong>Escolha uma campanha</strong><span>Veja o que cada instituição precisa e quanto já foi arrecadado.</span></li>
          <li><strong>Registre sua doação</strong><span>Informe os itens e se você leva ou se a instituição busca.</span></li>
          <li><strong>Acompanhe</strong><span>Você recebe a confirmação quando a doação chega, e o resultado aparece no relatório público.</span></li>
        </ol>
      </section>
    </>
  );
}
