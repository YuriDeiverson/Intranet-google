import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, User } from 'lucide-react';
import loginHeroImg from '../../assets/images/showroom_login.jpg';
import { useIntranet } from '../../context/IntranetContext';
import { BrandMark } from '../shared/BrandMark';

interface LoginPageProps {
  activationToken: string | null;
  onClearActivationToken: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ activationToken, onClearActivationToken }) => {
  const { portalConfig, loginWithCredentials, findEmployeeByActivationToken, activateAccount } = useIntranet();

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Activation form state
  const pendingEmployee = useMemo(
    () => (activationToken ? findEmployeeByActivationToken(activationToken) : undefined),
    [activationToken, findEmployeeByActivationToken]
  );
  const [actPassword, setActPassword] = useState('');
  const [actConfirm, setActConfirm] = useState('');
  const [showActPassword, setShowActPassword] = useState(false);
  const [actError, setActError] = useState('');

  React.useEffect(() => {
    if (pendingEmployee) {
      setActError('');
      setActPassword('');
      setActConfirm('');
    }
  }, [pendingEmployee]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const result = loginWithCredentials(username, password);
    if (!result.ok) {
      setLoginError(result.error || 'Não foi possível entrar. Verifique seus dados.');
    }
  };

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setActError('');
    if (!activationToken || !pendingEmployee) return;
    if (actPassword.length < 6) {
      setActError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (actPassword !== actConfirm) {
      setActError('As senhas digitadas não coincidem.');
      return;
    }
    const result = activateAccount(activationToken, pendingEmployee.name, actPassword);
    if (!result.ok) {
      setActError(result.error || 'Link de ativação inválido ou já utilizado.');
      return;
    }
    onClearActivationToken();
  };

  const isActivationMode = Boolean(activationToken);

  return (
    <div className="jrca-login min-h-dvh w-full grid grid-cols-1 lg:grid-cols-12 bg-white">
      <aside className="relative isolate grid min-h-[320px] grid-rows-[1fr_auto_1fr] gap-y-6 overflow-hidden bg-slate-950 px-6 py-7 sm:min-h-[380px] sm:px-10 sm:py-9 lg:col-span-7 lg:min-h-dvh lg:px-14 lg:py-12">
        <img
          src={loginHeroImg}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(2,6,23,.72)_0%,rgba(2,6,23,0)_30%),linear-gradient(90deg,rgba(2,6,23,.86)_0%,rgba(2,6,23,.73)_42%,rgba(2,6,23,.28)_78%,rgba(2,6,23,.12)_100%)]"
        />
        <div className="relative z-10 flex items-center gap-4 self-start">
          <BrandMark dark size="md" />
          <span className="border-l border-white/30 pl-4 text-sm text-slate-100">Intranet</span>
        </div>
        <div className="relative z-10 row-start-2 w-full max-w-[34rem]">
          <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight text-white [text-wrap:balance] sm:text-3xl lg:text-[2rem]">
            Tudo o que acontece na JRCA, mais perto de você.
          </h1>
          <div aria-hidden="true" className="my-4 h-px w-14 bg-white/65" />
          <p className="max-w-[30rem] text-sm leading-relaxed text-slate-100 [text-wrap:pretty] sm:text-base">
            {portalConfig.portalTagline ||
              'Avisos importantes, enquetes rápidas e um espaço aberto para trocar ideias.'}
          </p>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="lg:col-span-5 flex flex-col items-center justify-center px-5 py-10 sm:px-10 lg:px-12 bg-gradient-to-br from-slate-50 via-slate-100/70 to-slate-50">
        <div className="w-full max-w-[420px] space-y-5 animate-fade-up">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-7 sm:p-9 shadow-[0_18px_45px_-20px_rgba(15,23,42,0.14)] space-y-6">
            <div className="text-center space-y-1.5">
              {isActivationMode ? (
                <>
                  <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">Ativar sua conta</h2>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Confira seus dados cadastrados pelo DP e defina sua senha pessoal para acessar o{' '}
                    {portalConfig.portalName}.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">Acessar sua conta</h2>
                  <p className="text-sm text-slate-500">Entre com seu usuário e senha corporativos.</p>
                </>
              )}
            </div>

            {isActivationMode ? (
              !pendingEmployee ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <KeyRound className="h-4 w-4 text-slate-500" />
                      <span>Link inválido ou já utilizado</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Este link de ativação não foi encontrado ou a conta já foi ativada anteriormente. Caso precise,
                      solicite um novo link ao Departamento Pessoal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClearActivationToken}
                    className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                  >
                    Ir para o login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleActivate} className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Colaborador</span>
                      <span className="font-semibold text-slate-900 truncate">{pendingEmployee.name}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">E-mail</span>
                      <span className="font-medium text-slate-800 truncate">{pendingEmployee.email}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Usuário de acesso</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {pendingEmployee.username || pendingEmployee.email.split('@')[0]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Unidade</span>
                      <span className="font-medium text-slate-800 truncate">{pendingEmployee.unit}</span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="act-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Criar senha
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="act-pass"
                        type={showActPassword ? 'text' : 'password'}
                        value={actPassword}
                        onChange={e => setActPassword(e.target.value)}
                        placeholder="Mínimo de 6 caracteres"
                        autoComplete="new-password"
                        className="w-full h-11 pl-10 pr-10 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowActPassword(v => !v)}
                        aria-label={showActPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showActPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="act-confirm" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Confirmar senha
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="act-confirm"
                        type={showActPassword ? 'text' : 'password'}
                        value={actConfirm}
                        onChange={e => setActConfirm(e.target.value)}
                        placeholder="Repita a senha"
                        autoComplete="new-password"
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                      />
                    </div>
                  </div>

                  {actError && (
                    <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {actError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Ativar conta e entrar</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClearActivationToken}
                    className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-900 pt-1"
                  >
                    Voltar para o login
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Usuário
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={e => setUsername(e.target.value)}
                      placeholder="Digite seu usuário"
                      autoComplete="username"
                      aria-invalid={Boolean(loginError)}
                      aria-describedby={loginError ? 'login-error' : undefined}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Digite sua senha"
                      autoComplete="current-password"
                      aria-invalid={Boolean(loginError)}
                      aria-describedby={loginError ? 'login-error' : undefined}
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <p
                    id="login-error"
                    role="alert"
                    className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                  >
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  className="group w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm"
                >
                  <span>Entrar</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>

                <div className="pt-3 border-t border-slate-100 text-center space-y-2">
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Primeiro acesso? Utilize o link de ativação enviado pelo Departamento Pessoal.
                  </p>
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Acesso restrito a colaboradores do {portalConfig.companyName}
          </p>
        </div>
      </main>
    </div>
  );
};
