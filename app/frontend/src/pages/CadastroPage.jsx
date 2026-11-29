import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { mensagemDeErro } from '../services/api';
import Alerta from '../components/Alerta';
import { UFS } from '../utils/constantes';
import { cnpjValido, emailValido, somenteDigitos } from '../utils/validadores';

export default function CadastroPage() {
  const { cadastrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [perfil, setPerfil] = useState('DOADOR');
  const [f, setF] = useState({ nome: '', email: '', senha: '', telefone: '' });
  const [inst, setInst] = useState({ nome: '', cnpj: '', descricao: '', endereco: '', cidade: 'São Miguel do Oeste', uf: 'SC' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = (setter) => (e) => setter((a) => ({ ...a, [e.target.name]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    if (!emailValido(f.email)) return setErro('Informe um e-mail válido.');
    if (f.senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.');
    if (perfil === 'INSTITUICAO' && !cnpjValido(inst.cnpj)) return setErro('CNPJ deve ter 14 números (ou deixe em branco).');
    setErro('');
    setEnviando(true);
    try {
      const dados = { ...f, telefone: f.telefone || undefined, perfil };
      if (perfil === 'INSTITUICAO') dados.instituicao = { ...inst, cnpj: somenteDigitos(inst.cnpj) || undefined };
      const u = await cadastrar(dados);
      navigate(location.state?.voltarPara || (u.perfil === 'INSTITUICAO' ? '/painel' : '/campanhas'), { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container secao pagina-auth">
      <div className="card pagina-auth__card pagina-auth__card--largo">
        <h1>Criar conta</h1>
        <div className="segmentado" role="group" aria-label="Tipo de conta">
          <button type="button" className={perfil === 'DOADOR' ? 'ativo' : ''} onClick={() => setPerfil('DOADOR')}>Quero doar</button>
          <button type="button" className={perfil === 'INSTITUICAO' ? 'ativo' : ''} onClick={() => setPerfil('INSTITUICAO')}>Sou uma instituição</button>
        </div>
        <form className="form" onSubmit={enviar} noValidate>
          <div className="form__linha">
            <label className="campo"><span>{perfil === 'INSTITUICAO' ? 'Nome do responsável' : 'Nome completo'}</span>
              <input name="nome" autoComplete="name" value={f.nome} onChange={campo(setF)} required minLength={3} />
            </label>
            <label className="campo"><span>Telefone (opcional)</span>
              <input name="telefone" type="tel" autoComplete="tel" value={f.telefone} onChange={campo(setF)} />
            </label>
          </div>
          <div className="form__linha">
            <label className="campo"><span>E-mail</span>
              <input name="email" type="email" autoComplete="email" value={f.email} onChange={campo(setF)} required />
            </label>
            <label className="campo"><span>Senha</span>
              <input name="senha" type="password" autoComplete="new-password" value={f.senha} onChange={campo(setF)} required minLength={6} />
            </label>
          </div>

          {perfil === 'INSTITUICAO' && (
            <fieldset className="form__grupo">
              <legend>Dados da instituição</legend>
              <div className="form__linha">
                <label className="campo"><span>Nome da instituição</span><input name="nome" value={inst.nome} onChange={campo(setInst)} required /></label>
                <label className="campo"><span>CNPJ (opcional)</span><input name="cnpj" inputMode="numeric" value={inst.cnpj} onChange={campo(setInst)} /></label>
              </div>
              <label className="campo"><span>O que a instituição faz</span><textarea name="descricao" rows={3} value={inst.descricao} onChange={campo(setInst)} required /></label>
              <label className="campo"><span>Endereço para entregas</span><input name="endereco" autoComplete="street-address" value={inst.endereco} onChange={campo(setInst)} required /></label>
              <div className="form__linha form__linha--cidade">
                <label className="campo"><span>Cidade</span><input name="cidade" value={inst.cidade} onChange={campo(setInst)} required /></label>
                <label className="campo"><span>UF</span>
                  <select name="uf" value={inst.uf} onChange={campo(setInst)}>{UFS.map((u) => <option key={u}>{u}</option>)}</select>
                </label>
              </div>
            </fieldset>
          )}
          <Alerta onFechar={() => setErro('')}>{erro}</Alerta>
          <button className="btn btn--primario btn--bloco" disabled={enviando}>{enviando ? 'Criando…' : 'Criar conta'}</button>
        </form>
        <p>Já tem conta? <Link to="/entrar" state={location.state}>Entrar</Link></p>
      </div>
    </div>
  );
}
