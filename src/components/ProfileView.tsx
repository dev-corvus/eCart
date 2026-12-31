import {
  AtSign,
  Camera,
  Check,
  ExternalLink,
  KeyRound,
  Leaf,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { auth, firebaseProjectId } from '../firebase';
import { StorePlace, UserProfile } from '../types/ecart';
import { StoreIcon } from './StoreIcon';

const PRESET_DIET_TAGS = [
  'Vegetariano',
  'Vegano',
  'Sem glúten',
  'Sem lactose',
  'Zero açúcar',
  'Low carb',
  'Sem amendoim',
  'Sem frutos do mar',
  'Sem nozes',
  'Proteico',
  'Orgânico',
  'Pouco sódio',
];

interface ProfileViewProps {
  currentUser: UserProfile;
  storePlaces: StorePlace[];
  spacesCount: number;
  friendsCount: number;
  onOpenStores: () => void;
  onUpdatePhoto: (photoDataUrl: string | null) => Promise<void>;
  onUpdateDietTags: (tags: string[]) => Promise<void>;
  onUpdateUsername: (rawUsername: string) => Promise<void>;
  onChangeEmail: (
    newEmail: string,
    currentPassword: string
  ) => Promise<{ status: 'updated' | 'verification_sent'; email: string }>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onCreatePassword: (newPassword: string) => Promise<void>;
  onSendPasswordReset: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar imagem.'));
          return;
        }
        // Center-crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'A senha atual está incorreta.';
    case 'auth/requires-recent-login':
      return 'Por segurança, saia e entre novamente na conta antes de fazer essa alteração.';
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use':
      return 'Esse e-mail já está em uso por outra conta.';
    case 'auth/invalid-email':
      return 'Digite um endereço de e-mail válido.';
    case 'auth/weak-password':
      return 'A nova senha precisa ter pelo menos 6 caracteres.';
    case 'auth/operation-not-allowed':
      return 'O método E-mail/senha ainda não está ativado no Console do Firebase.';
    case 'auth/unauthorized-domain':
      return `O domínio "${window.location.hostname}" não está autorizado no Firebase.`;
    case 'auth/provider-already-linked':
      return 'Sua conta já possui uma senha cadastrada. Atualize a página para alterá-la.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela de confirmação do Google. Libere pop-ups e tente novamente.';
    case 'auth/popup-closed-by-user':
      return 'Confirmação cancelada antes de concluir.';
    case 'auth/expired-action-code':
      return 'O link expirou ou já foi usado. Crie a senha diretamente aqui ou peça um novo link.';
    default:
      return err instanceof Error ? err.message : 'Não foi possível concluir a alteração.';
  }
}

export function ProfileView({
  currentUser,
  storePlaces,
  spacesCount,
  friendsCount,
  onOpenStores,
  onUpdatePhoto,
  onUpdateDietTags,
  onUpdateUsername,
  onChangeEmail,
  onChangePassword,
  onCreatePassword,
  onSendPasswordReset,
  onSignOut,
}: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [hasPasswordProvider, setHasPasswordProvider] = useState(
    () => auth.currentUser?.providerData.some((p) => p.providerId === 'password') ?? false
  );

  // Photo state
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Diet tags state
  const [customTagInput, setCustomTagInput] = useState('');
  const [tagsBusy, setTagsBusy] = useState(false);
  const [tagError, setTagError] = useState('');
  const dietTags = currentUser.dietTags ?? [];

  // Username state
  const [usernameInput, setUsernameInput] = useState(currentUser.username);
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [usernameSaved, setUsernameSaved] = useState(false);

  // Email state
  const [newEmail, setNewEmail] = useState(currentUser.email);
  const [emailPassword, setEmailPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailFeedback, setEmailFeedback] = useState('');

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordErrorHelp, setPasswordErrorHelp] = useState<'none' | 'enable-email' | 'authorize-domain'>('none');
  const [passwordFeedback, setPasswordFeedback] = useState('');

  useEffect(() => {
    setUsernameInput(currentUser.username);
  }, [currentUser.username]);

  useEffect(() => {
    setNewEmail(currentUser.email);
  }, [currentUser.email]);

  useEffect(() => {
    setHasPasswordProvider(
      auth.currentUser?.providerData.some((p) => p.providerId === 'password') ?? false
    );
  }, [currentUser.uid]);

  const initials = currentUser.username.slice(0, 2).toUpperCase();

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError('');
    if (!file.type.startsWith('image/')) {
      setPhotoError('Selecione um arquivo de imagem (JPG, PNG ou WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('A imagem deve ter no máximo 10 MB.');
      return;
    }

    setPhotoBusy(true);
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      await onUpdatePhoto(dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Erro ao salvar a foto.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoError('');
    setPhotoBusy(true);
    try {
      await onUpdatePhoto(null);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Erro ao remover a foto.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleTogglePresetTag = async (tag: string) => {
    setTagError('');
    const exists = dietTags.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (!exists && dietTags.length >= 20) {
      setTagError('Você pode adicionar até 20 tags.');
      return;
    }
    const next = exists
      ? dietTags.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...dietTags, tag];

    setTagsBusy(true);
    try {
      await onUpdateDietTags(next);
    } catch (err) {
      setTagError(err instanceof Error ? err.message : 'Não foi possível salvar suas tags.');
    } finally {
      setTagsBusy(false);
    }
  };

  const handleAddCustomTag = async (e: FormEvent) => {
    e.preventDefault();
    setTagError('');
    const clean = customTagInput.trim().slice(0, 40);
    if (!clean) return;
    if (dietTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setCustomTagInput('');
      return;
    }
    if (dietTags.length >= 20) {
      setTagError('Limite de 20 tags atingido.');
      return;
    }

    setTagsBusy(true);
    try {
      await onUpdateDietTags([...dietTags, clean]);
      setCustomTagInput('');
    } catch (err) {
      setTagError(err instanceof Error ? err.message : 'Não foi possível adicionar a tag.');
    } finally {
      setTagsBusy(false);
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    setTagError('');
    const next = dietTags.filter((t) => t !== tagToRemove);
    setTagsBusy(true);
    try {
      await onUpdateDietTags(next);
    } catch (err) {
      setTagError(err instanceof Error ? err.message : 'Não foi possível remover a tag.');
    } finally {
      setTagsBusy(false);
    }
  };

  const handleUsernameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUsernameError('');
    setUsernameSaved(false);
    setUsernameBusy(true);
    try {
      await onUpdateUsername(usernameInput);
      setUsernameSaved(true);
      window.setTimeout(() => setUsernameSaved(false), 3000);
    } catch (err) {
      setUsernameError(err instanceof Error ? err.message : 'Erro ao atualizar nome de usuário.');
    } finally {
      setUsernameBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setEmailFeedback('');
    setEmailBusy(true);
    try {
      const result = await onChangeEmail(newEmail, emailPassword);
      setEmailPassword('');
      if (result.status === 'verification_sent') {
        setEmailFeedback(
          `Enviamos um link de confirmação para ${result.email}. Após confirmar, seu e-mail será atualizado.`
        );
      } else {
        setEmailFeedback('E-mail atualizado com sucesso.');
      }
    } catch (err) {
      setEmailError(mapAuthError(err));
    } finally {
      setEmailBusy(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordErrorHelp('none');
    setPasswordFeedback('');

    if (newPassword.length < 6) {
      setPasswordError('A nova senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação não coincide com a nova senha.');
      return;
    }

    setPasswordBusy(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback('Senha atualizada com sucesso.');
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') setPasswordErrorHelp('enable-email');
      if (code === 'auth/unauthorized-domain') setPasswordErrorHelp('authorize-domain');
      setPasswordError(mapAuthError(err));
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleCreatePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordErrorHelp('none');
    setPasswordFeedback('');

    if (newPassword.length < 6) {
      setPasswordError('A nova senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação não coincide com a nova senha.');
      return;
    }

    setPasswordBusy(true);
    try {
      await onCreatePassword(newPassword);
      setHasPasswordProvider(true);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback('Senha criada com sucesso! Agora você também pode entrar com e-mail e senha.');
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') setPasswordErrorHelp('enable-email');
      if (code === 'auth/unauthorized-domain') setPasswordErrorHelp('authorize-domain');
      if (code === 'auth/provider-already-linked') setHasPasswordProvider(true);
      setPasswordError(mapAuthError(err));
    } finally {
      setPasswordBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setPasswordError('');
    setPasswordErrorHelp('none');
    setPasswordFeedback('');
    setPasswordBusy(true);
    try {
      await onSendPasswordReset();
      setPasswordFeedback(
        `Novo link enviado para ${currentUser.email}. Abra apenas o e-mail mais recente (links anteriores deixam de valer).`
      );
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') setPasswordErrorHelp('enable-email');
      if (code === 'auth/unauthorized-domain') setPasswordErrorHelp('authorize-domain');
      setPasswordError(mapAuthError(err));
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header / Identity + Photo Upload */}
      <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 text-center sm:text-left">
          <div className="relative shrink-0">
            {currentUser.photoDataUrl ? (
              <img
                src={currentUser.photoDataUrl}
                alt={`Foto de @${currentUser.username}`}
                className="w-24 h-24 rounded-3xl object-cover border-2 border-[#edafb8]/60 shadow-lg shadow-black/20"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-[#232b2d] border-2 border-[#edafb8]/45 flex items-center justify-center text-2xl font-display font-bold text-[#f7e1d7]">
                {initials}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoBusy}
              aria-label="Selecionar foto de perfil"
              className="absolute -bottom-1.5 -right-1.5 min-w-[40px] min-h-[40px] rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] flex items-center justify-center shadow-md shadow-black/25 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhotoSelect(e)}
              className="hidden"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <h2 className="text-2xl font-bold text-[#f7e1d7] truncate">
              @{currentUser.username}
            </h2>
            <p className="text-sm text-[#dedbd2]/80 truncate">{currentUser.email}</p>
            <p className="text-xs font-semibold text-[#b0c4b1] tabular-nums">
              {spacesCount} {spacesCount === 1 ? 'lista' : 'listas'} · {friendsCount}{' '}
              {friendsCount === 1 ? 'amigo' : 'amigos'} · {dietTags.length}{' '}
              {dietTags.length === 1 ? 'preferência' : 'preferências'}
            </p>

            <div className="flex items-center justify-center sm:justify-start gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoBusy}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#364143] hover:bg-[#556466] text-xs font-bold text-[#f7e1d7] transition-colors cursor-pointer disabled:opacity-60"
              >
                {photoBusy
                  ? 'Salvando...'
                  : currentUser.photoDataUrl
                    ? 'Trocar foto'
                    : 'Adicionar foto'}
              </button>

              {currentUser.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => void handleRemovePhoto()}
                  disabled={photoBusy}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#364143] hover:bg-[#556466] text-xs font-semibold text-[#edafb8] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remover</span>
                </button>
              )}
            </div>

            {photoError && <p className="text-xs font-semibold text-[#edafb8]">{photoError}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] hover:bg-[#556466] text-[#dedbd2] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4 text-[#edafb8]" aria-hidden="true" />
          <span>Sair da conta</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Diet & Food Preference Tags + Personalized Places */}
        <div className="lg:col-span-6 space-y-5">
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#364143] text-[#b0c4b1] flex items-center justify-center shrink-0">
                <Leaf className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <h3 className="text-lg font-bold text-[#f7e1d7]">
                  Dietas e preferências alimentares
                </h3>
                <p className="text-xs text-[#dedbd2]/80">
                  Selecione opções prontas ou crie suas próprias tags. O ajudante do eCart usa essas preferências ao sugerir itens.
                </p>
              </div>
            </div>

            {/* Active Selected Tags */}
            {dietTags.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#b0c4b1] tabular-nums">
                  Suas tags ativas ({dietTags.length}/20)
                </p>
                <div className="flex flex-wrap gap-2">
                  {dietTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      disabled={tagsBusy}
                      onClick={() => void handleRemoveTag(tag)}
                      aria-label={`Remover tag ${tag}`}
                      className="min-h-[38px] pl-3.5 pr-2.5 py-1.5 rounded-xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>{tag}</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Tag Form */}
            <form onSubmit={handleAddCustomTag} className="space-y-2">
              <label htmlFor="custom-diet-tag" className="block text-xs font-bold text-[#f7e1d7]">
                Adicionar tag personalizada
              </label>
              <div className="flex gap-2">
                <input
                  id="custom-diet-tag"
                  type="text"
                  value={customTagInput}
                  onChange={(e) => {
                    setCustomTagInput(e.target.value);
                    if (tagError) setTagError('');
                  }}
                  maxLength={40}
                  placeholder="Ex.: Alergia a soja, Prefiro integrais..."
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
                <button
                  type="submit"
                  disabled={tagsBusy || !customTagInput.trim()}
                  className="min-h-[44px] px-4 rounded-2xl bg-[#f7e1d7] hover:bg-[#edafb8] text-[#232b2d] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar</span>
                </button>
              </div>
              {tagError && <p className="text-xs font-semibold text-[#edafb8]">{tagError}</p>}
            </form>

            {/* Preset Quick-Select Buttons */}
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-[#f7e1d7]/80">Sugestões rápidas</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_DIET_TAGS.map((preset) => {
                  const isSelected = dietTags.some(
                    (t) => t.toLowerCase() === preset.toLowerCase()
                  );
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={tagsBusy}
                      onClick={() => void handleTogglePresetTag(preset)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                        isSelected
                          ? 'bg-[#b0c4b1] text-[#232b2d] font-bold'
                          : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466] border border-[#dedbd2]/10'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{preset}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Personalized Places to Buy */}
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#364143] text-[#edafb8] flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <h3 className="text-base font-bold text-[#f7e1d7]">Meus locais de compra</h3>
                  <p className="text-xs text-[#dedbd2]/80">
                    Personalize os nomes e ícones dos lugares onde você costuma comprar.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenStores}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
            </div>

            {storePlaces.length === 0 ? (
              <p className="text-xs text-[#dedbd2]/70">
                Nenhum local salvo ainda. Toque em Editar para adicionar os seus.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {storePlaces.map((place) => (
                  <span
                    key={place.id}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#364143] text-[#dedbd2] border border-[#dedbd2]/10 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <StoreIcon icon={place.icon} className="w-3.5 h-3.5 text-[#b0c4b1]" />
                    <span>{place.name}</span>
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Account Credentials */}
        <div className="lg:col-span-6 space-y-5">
          {/* Change Username */}
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <AtSign className="w-5 h-5 text-[#edafb8]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#f7e1d7]">Alterar nome de usuário</h3>
            </div>

            <form onSubmit={handleUsernameSubmit} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    if (usernameError) setUsernameError('');
                  }}
                  aria-label="Novo nome de usuário"
                  placeholder="ex.: maria_silva"
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
                <button
                  type="submit"
                  disabled={
                    usernameBusy ||
                    usernameInput.trim().replace(/^@+/, '') === currentUser.username
                  }
                  className="min-h-[44px] px-4 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {usernameBusy ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
              {usernameError && (
                <p className="text-xs font-semibold text-[#edafb8]">{usernameError}</p>
              )}
              {usernameSaved && (
                <p className="text-xs font-semibold text-[#b0c4b1]">
                  Nome de usuário atualizado com sucesso.
                </p>
              )}
            </form>
          </section>

          {/* Change Email */}
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <Mail className="w-5 h-5 text-[#edafb8]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#f7e1d7]">Alterar e-mail</h3>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="profile-new-email" className="block text-xs font-semibold text-[#f7e1d7]/85">
                  Novo e-mail
                </label>
                <input
                  id="profile-new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => {
                    setNewEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder="novo@email.com"
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
              </div>

              {hasPasswordProvider && (
                <div className="space-y-1.5">
                  <label htmlFor="profile-email-pw" className="block text-xs font-semibold text-[#f7e1d7]/85">
                    Senha atual (para confirmar)
                  </label>
                  <input
                    id="profile-email-pw"
                    type="password"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    autoComplete="current-password"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                  />
                </div>
              )}

              {emailError && <p className="text-xs font-semibold text-[#edafb8]">{emailError}</p>}
              {emailFeedback && (
                <p className="text-xs font-semibold text-[#b0c4b1] leading-relaxed">
                  {emailFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={
                  emailBusy ||
                  newEmail.trim().toLowerCase() === currentUser.email.toLowerCase()
                }
                className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {emailBusy ? 'Atualizando...' : 'Atualizar e-mail'}
              </button>
            </form>
          </section>

          {/* Change Password */}
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-[#edafb8]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#f7e1d7]">Alterar senha</h3>
            </div>

            {hasPasswordProvider ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="profile-cur-pw" className="block text-xs font-semibold text-[#f7e1d7]/85">
                    Senha atual
                  </label>
                  <input
                    id="profile-cur-pw"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    autoComplete="current-password"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="profile-new-pw" className="block text-xs font-semibold text-[#f7e1d7]/85">
                      Nova senha
                    </label>
                    <input
                      id="profile-new-pw"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete="new-password"
                      className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="profile-confirm-pw" className="block text-xs font-semibold text-[#f7e1d7]/85">
                      Confirmar nova senha
                    </label>
                    <input
                      id="profile-confirm-pw"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a nova senha"
                      autoComplete="new-password"
                      className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                    />
                  </div>
                </div>

                {passwordError && (
                  <div className="rounded-2xl bg-[#364143] border border-[#edafb8]/40 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-[#edafb8]">{passwordError}</p>
                    {passwordErrorHelp === 'enable-email' && (
                      <a
                        href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#b0c4b1] underline"
                      >
                        Ativar E-mail/senha no Console Firebase
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {passwordErrorHelp === 'authorize-domain' && (
                      <a
                        href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#b0c4b1] underline"
                      >
                        Autorizar domínio no Console Firebase
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
                {passwordFeedback && (
                  <p className="text-xs font-semibold text-[#b0c4b1]">{passwordFeedback}</p>
                )}

                <button
                  type="submit"
                  disabled={passwordBusy || !currentPassword || !newPassword || !confirmPassword}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {passwordBusy ? 'Salvando...' : 'Atualizar senha'}
                </button>

                <button
                  type="button"
                  disabled={passwordBusy}
                  onClick={() => void handlePasswordReset()}
                  className="w-full min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#b0c4b1] hover:underline cursor-pointer disabled:opacity-60"
                >
                  Esqueceu a senha atual? Enviar link por e-mail
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreatePasswordSubmit} className="space-y-3">
                <p className="text-xs text-[#dedbd2]/80 leading-relaxed">
                  Sua conta entra com o Google. Defina uma senha diretamente abaixo (sem precisar de link por e-mail) para também poder entrar com e-mail e senha.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="profile-create-pw" className="block text-xs font-semibold text-[#f7e1d7]/85">
                      Nova senha
                    </label>
                    <input
                      id="profile-create-pw"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete="new-password"
                      className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="profile-create-confirm-pw" className="block text-xs font-semibold text-[#f7e1d7]/85">
                      Confirmar senha
                    </label>
                    <input
                      id="profile-create-confirm-pw"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a senha"
                      autoComplete="new-password"
                      className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                    />
                  </div>
                </div>

                {passwordError && (
                  <div className="rounded-2xl bg-[#364143] border border-[#edafb8]/40 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-[#edafb8]">{passwordError}</p>
                    {passwordErrorHelp === 'enable-email' && (
                      <a
                        href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#b0c4b1] underline"
                      >
                        Ativar E-mail/senha no Console Firebase
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {passwordErrorHelp === 'authorize-domain' && (
                      <a
                        href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#b0c4b1] underline"
                      >
                        Autorizar domínio no Console Firebase
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
                {passwordFeedback && (
                  <p className="text-xs font-semibold text-[#b0c4b1]">{passwordFeedback}</p>
                )}

                <button
                  type="submit"
                  disabled={passwordBusy || !newPassword || !confirmPassword}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {passwordBusy ? 'Salvando...' : 'Criar senha'}
                </button>

                <button
                  type="button"
                  disabled={passwordBusy}
                  onClick={() => void handlePasswordReset()}
                  className="w-full min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#b0c4b1] hover:underline cursor-pointer disabled:opacity-60"
                >
                  Prefiro receber um link por e-mail
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
