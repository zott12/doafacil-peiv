export function Carregando({ linhas = 3 }) {
  return (
    <div className="esqueleto-lista" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }).map((_, i) => <div key={i} className="esqueleto" />)}
    </div>
  );
}

export function Vazio({ titulo, children }) {
  return (
    <div className="vazio">
      <p className="vazio__titulo">{titulo}</p>
      {children && <div className="texto-suave">{children}</div>}
    </div>
  );
}
