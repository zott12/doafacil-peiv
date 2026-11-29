import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { mensagemDeErro } from '../services/api';
import Alerta from '../components/Alerta';
import Logo from '../components/Logo';

export default function LoginPage() {
  const { entrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const u = await entrar(email, senha);
      navigate(location.state?.voltarPara || (u.perfil === 'INSTITUICAO' ? '/painel' : '/campanhas'), { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container secao pagina-auth">
      <div className="card pagina-auth__card">
        <Logo tamanho={44} />
        <h1>Entrar</h1>
        <form className="form" onSubmit={enviar}>
          <label className="campo"><span>E-mail</span>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="campo"><span>Senha</span>
            <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </label>
          <Alerta onFechar={() => setErro('')}>{erro}</Alerta>
          <button className="btn btn--primario btn--bloco" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <p>Ainda não tem conta? <Link to="/cadastro" state={location.state}>Cadastre-se</Link></p>
      </div>
    </div>
  );
}
