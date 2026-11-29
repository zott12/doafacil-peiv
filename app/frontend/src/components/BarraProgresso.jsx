export default function BarraProgresso({ percentual = 0, prometido = 0, meta = 0, rotulo }) {
  const pctPrometido = meta ? Math.min((prometido / meta) * 100, 100 - percentual) : 0;
  return (
    <div className="progresso" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentual} aria-label={rotulo || 'Progresso da meta'}>
      <span className="progresso__recebido" style={{ width: `${percentual}%` }} />
      {pctPrometido > 0 && <span className="progresso__prometido" style={{ width: `${pctPrometido}%` }} />}
    </div>
  );
}
