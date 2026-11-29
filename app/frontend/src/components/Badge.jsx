export default function Badge({ cor = 'cinza', children }) {
  return <span className={`badge badge--${cor}`}>{children}</span>;
}
