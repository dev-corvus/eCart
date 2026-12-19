import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { AtSign, ExternalLink, Lock, Mail, ShoppingBag, UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { auth, firebaseProjectId, googleProvider } from '../firebase';
import {
  completeUserOnboarding,
  isUsernameAvailable,
  normalizeUsername,
  validateUsernameFormat,
} from '../services/ecartService';
import { UserProfile } from '../types/ecart';

interface AuthScreenProps {
  pendingGoogleUser?: { uid: string; email: string; suggestedName: string } | null;
  onProfileReady: (profile: UserProfile) => void;
}

const KNOWN_USERNAMES_KEY = 'ecart_known_usernames_v1';

function saveKnownUsernameEmail(username: string, email: string) {
  try {
    const raw = window.localStorage.getItem(KNOWN_USERNAMES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[normalizeUsername(username).toLowerCase()] = email.trim().toLowerCase();
    window.localStorage.setItem(KNOWN_USERNAMES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
}

function resolveRememberedEmail(input: string): string | null {
  try {
    const raw = window.localStorage.getItem(KNOWN_USERNAMES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[normalizeUsername(input).toLowerCase()] ?? null;
  } catch {
    return null;
  }
}

export function AuthScreen({ pendingGoogleUser, onProfileReady }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState(pendingGoogleUser?.suggestedName ?? '');
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorHelp, setErrorHelp] = useState<'none' | 'enable-email' | 'authorize-domain'>('none');

  const handleCompleteGoogleUsername = async (e: FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleUser) return;
    const formatErr = validateUsernameFormat(username);
    if (formatErr) {
      setError(formatErr);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const available = await isUsernameAvailable(username);
      if (!available) {
        setError('Esse @usuário já está sendo usado. Escolha outro.');
        setLoading(false);
        return;
      }
      const profile = await completeUserOnboarding(
        pendingGoogleUser.uid,
        username,
        pendingGoogleUser.email
      );
      saveKnownUsernameEmail(profile.username, profile.email);
      onProfileReady(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar seu usuário.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setErrorHelp('none');

    if (mode === 'register') {
      const formatErr = validateUsernameFormat(username);
      if (formatErr) {
        setError(formatErr);
        return;
      }
      if (!email.trim().includes('@')) {
        setError('Digite um e-mail válido.');
        return;
      }
      if (password.length < 6) {
        setError('A senha precisa ter pelo menos 6 caracteres.');
        return;
      }

      setLoading(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanUsername = normalizeUsername(username);
        await updateProfile(cred.user, { displayName: cleanUsername });

        const available = await isUsernameAvailable(cleanUsername);
        const finalUsername = available
          ? cleanUsername
          : `${cleanUsername}_${cred.user.uid.slice(0, 4)}`;

        const profile = await completeUserOnboarding(
          cred.user.uid,
          finalUsername,
          email.trim()
        );
        saveKnownUsernameEmail(profile.username, profile.email);
        onProfileReady(profile);
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/operation-not-allowed') {
          setErrorHelp('enable-email');
          setError(
            'O login por E-mail e Senha ainda precisa ser ativado no Console do Firebase.'
          );
        } else if (code === 'auth/email-already-in-use') {
          setError('Este e-mail já possui uma conta. Tente entrar na aba "Entrar".');
        } else if (code === 'auth/weak-password') {
          setError('Escolha uma senha mais forte com pelo menos 6 caracteres.');
        } else {
          setError(err instanceof Error ? err.message : 'Erro ao criar conta.');
        }
      } finally {
        setLoading(false);
      }
    } else {
      const rawIdentifier = emailOrUsername.trim();
      if (!rawIdentifier) {
        setError('Informe seu e-mail ou @usuário salvo neste dispositivo.');
        return;
      }
      if (!password) {
        setError('Digite sua senha.');
        return;
      }

      let loginEmail = rawIdentifier;
      if (!rawIdentifier.includes('@') || rawIdentifier.startsWith('@')) {
        const remembered = resolveRememberedEmail(rawIdentifier);
        if (!remembered) {
          setError(
            'Por segurança, digite o e-mail completo da sua conta para entrar neste navegador.'
          );
          return;
        }
        loginEmail = remembered;
      }

      setLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, loginEmail, password);
        if (cred.user.displayName) {
          saveKnownUsernameEmail(cred.user.displayName, loginEmail);
        }
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (code === 'auth/operation-not-allowed') {
          setErrorHelp('enable-email');
          setError(
            'O login por E-mail e Senha ainda precisa ser ativado no Console do Firebase.'
          );
        } else if (
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found'
        ) {
          setError('E-mail ou senha incorretos.');
        } else {
          setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setErrorHelp('none');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname || 'este domínio';
        setErrorHelp('authorize-domain');
        setError(`O domínio "${host}" ainda não está autorizado no Firebase para login com Google.`);
      } else if (code === 'auth/popup-blocked') {
        setError('O navegador bloqueou a janela de login do Google. Libere pop-ups para este site e tente novamente.');
      } else if (code === 'auth/network-request-failed') {
        setError('Falha de rede ao conectar com o Google. Verifique sua conexão e tente novamente.');
      } else if (code === 'auth/operation-not-allowed') {
        setErrorHelp('enable-email');
        setError('O login com Google não está ativado no Console do Firebase.');
      } else if (code === 'auth/account-exists-with-different-credential') {
        setError('Este e-mail já está cadastrado com outro método de login. Entre com e-mail e senha.');
      } else {
        setError(
          code
            ? `Não foi possível entrar com o Google (${code}).`
            : 'Não foi possível entrar com o Google. Tente novamente.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (pendingGoogleUser) {
    return (
      <div className="min-h-screen bg-[#4a5759] text-[#dedbd2] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 p-6 sm:p-7 space-y-5 shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#edafb8] text-[#232b2d] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-[#f7e1d7]">Escolha seu @usuário</h1>
              <p className="text-xs text-[#b0c4b1]">
                Seus Amigos de Mercado vão encontrar você por este nome.
              </p>
            </div>
          </div>

          <form onSubmit={handleCompleteGoogleUsername} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="google-username" className="block text-sm font-semibold text-[#f7e1d7]">
                Nome de usuário
              </label>
              <div className="relative">
                <AtSign
                  className="w-4 h-4 text-[#b0c4b1] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="google-username"
                  type="text"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex.: ana.silva"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-[#edafb8]">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Salvando...' : 'Começar a usar o eCart'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#4a5759] text-[#dedbd2] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-3xl bg-[#edafb8] text-[#232b2d] flex items-center justify-center mx-auto shadow-lg shadow-black/15">
            <ShoppingBag className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold text-[#f7e1d7]">eCart</h1>
          <p className="text-sm text-[#dedbd2]/80 max-w-xs mx-auto">
            Organize faltas em casa, receitas e compras no supermercado com seus Amigos de Mercado.
          </p>
        </div>

        <div className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 p-5 sm:p-6 space-y-5 shadow-xl">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#364143]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#edafb8] text-[#232b2d]'
                  : 'text-[#dedbd2]/75 hover:text-[#f7e1d7]'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#edafb8] text-[#232b2d]'
                  : 'text-[#dedbd2]/75 hover:text-[#f7e1d7]'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-username" className="block text-xs font-bold text-[#f7e1d7]">
                  Nome de usuário (@usuário)
                </label>
                <div className="relative">
                  <AtSign
                    className="w-4 h-4 text-[#b0c4b1] absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ex.: maria_oliveira"
                    autoComplete="username"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-bold text-[#f7e1d7]">
                {mode === 'register' ? 'E-mail' : 'E-mail (ou @usuário salvo)'}
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#b0c4b1] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type={mode === 'register' ? 'email' : 'text'}
                  value={mode === 'register' ? email : emailOrUsername}
                  onChange={(e) =>
                    mode === 'register'
                      ? setEmail(e.target.value)
                      : setEmailOrUsername(e.target.value)
                  }
                  placeholder={mode === 'register' ? 'voce@exemplo.com' : 'voce@exemplo.com'}
                  autoComplete="email"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="block text-xs font-bold text-[#f7e1d7]">
                Senha
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#b0c4b1] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-[#364143] border border-[#edafb8]/40 p-3 space-y-2">
                <p className="text-xs font-semibold text-[#edafb8]">{error}</p>
                {errorHelp === 'enable-email' && (
                  <p className="text-xs text-[#dedbd2]/85 leading-relaxed">
                    No Console do Firebase, acesse{' '}
                    <span className="font-bold text-[#f7e1d7]">
                      Authentication → Sign-in method → E-mail/senha
                    </span>{' '}
                    e ative o provedor, ou use o botão Google abaixo.{' '}
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#b0c4b1] underline"
                    >
                      Abrir Console Firebase
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </p>
                )}
                {errorHelp === 'authorize-domain' && (
                  <p className="text-xs text-[#dedbd2]/85 leading-relaxed">
                    No Console do Firebase, acesse{' '}
                    <span className="font-bold text-[#f7e1d7]">
                      Authentication → Settings → Authorized domains
                    </span>{' '}
                    e adicione{' '}
                    <span className="font-bold text-[#f7e1d7] break-all">
                      {window.location.hostname}
                    </span>
                    .{' '}
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#b0c4b1] underline"
                    >
                      Abrir domínios autorizados
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {mode === 'register' && <UserPlus className="w-4 h-4" aria-hidden="true" />}
              <span>
                {loading
                  ? 'Aguarde...'
                  : mode === 'register'
                    ? 'Criar conta e entrar'
                    : 'Entrar no eCart'}
              </span>
            </button>
          </form>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[#dedbd2]/15" />
            <span className="text-xs text-[#dedbd2]/60 font-semibold">ou</span>
            <div className="h-px flex-1 bg-[#dedbd2]/15" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#364143] hover:bg-[#556466] text-[#f7e1d7] border border-[#dedbd2]/15 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            Continuar com Google
          </button>
        </div>
      </div>
    </div>
  );
}
