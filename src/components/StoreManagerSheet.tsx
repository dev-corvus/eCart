import { Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { DEFAULT_STORE_PLACES } from '../data/defaults';
import { StoreIconKey, StorePlace } from '../types/ecart';
import { STORE_ICON_OPTIONS, StoreIcon } from './StoreIcon';

interface StoreManagerSheetProps {
  isOpen: boolean;
  stores: StorePlace[];
  onClose: () => void;
  onSaveStores: (nextStores: StorePlace[]) => Promise<void>;
}

const MAX_STORES = 30;

export function StoreManagerSheet({
  isOpen,
  stores,
  onClose,
  onSaveStores,
}: StoreManagerSheetProps) {
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState<StoreIconKey>('store');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState<StoreIconKey>('store');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim().slice(0, 60);
    if (!trimmed) {
      setError('Digite um nome para o local.');
      return;
    }
    if (stores.length >= MAX_STORES) {
      setError(`Você pode salvar até ${MAX_STORES} locais.`);
      return;
    }
    if (stores.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Já existe um local com esse nome.');
      return;
    }

    const next: StorePlace[] = [
      ...stores,
      {
        id: `store_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: trimmed,
        icon: newIcon,
      },
    ];

    setBusy(true);
    setError('');
    try {
      await onSaveStores(next);
      setNewName('');
      setNewIcon('store');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o local.');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (store: StorePlace) => {
    setEditingId(store.id);
    setEditName(store.name);
    setEditIcon(store.icon);
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setError('');
  };

  const handleSaveEdit = async (storeId: string) => {
    const trimmed = editName.trim().slice(0, 60);
    if (!trimmed) {
      setError('Digite um nome válido para o local.');
      return;
    }
    if (
      stores.some(
        (s) => s.id !== storeId && s.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError('Já existe outro local com esse nome.');
      return;
    }

    const next = stores.map((s) =>
      s.id === storeId ? { ...s, name: trimmed, icon: editIcon } : s
    );

    setBusy(true);
    setError('');
    try {
      await onSaveStores(next);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível atualizar o local.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (storeId: string) => {
    const next = stores.filter((s) => s.id !== storeId);
    setBusy(true);
    setError('');
    try {
      await onSaveStores(next);
      if (editingId === storeId) setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível remover o local.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetDefaults = async () => {
    setBusy(true);
    setError('');
    try {
      await onSaveStores(DEFAULT_STORE_PLACES);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível restaurar os locais.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-manager-title"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 text-[#dedbd2] shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#dedbd2]/25 mx-auto mt-3" />

        <div className="px-5 pt-4 pb-3 border-b border-[#dedbd2]/10 flex items-center justify-between">
          <div>
            <h2 id="store-manager-title" className="text-lg font-bold text-[#f7e1d7]">
              Meus locais de compra
            </h2>
            <p className="text-xs text-[#dedbd2]/70">
              Personalize nomes e ícones apenas para a sua conta.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[#dedbd2]/75 hover:text-[#f7e1d7] hover:bg-[#364143] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Add New Place Form */}
          <form onSubmit={handleAdd} className="space-y-3 rounded-2xl bg-[#364143] p-4">
            <label htmlFor="new-store-name" className="block text-sm font-bold text-[#f7e1d7]">
              Adicionar novo local
            </label>
            <div className="flex gap-2">
              <input
                id="new-store-name"
                type="text"
                maxLength={60}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ex.: Feira de sábado, Drogasil, Empório..."
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#3f4b4d] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-4 rounded-xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Criar</span>
              </button>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-xs text-[#dedbd2]/75">Escolha um ícone</span>
              <div className="grid grid-cols-6 gap-2">
                {STORE_ICON_OPTIONS.map((opt) => {
                  const active = newIcon === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setNewIcon(opt.key)}
                      aria-label={opt.label}
                      title={opt.label}
                      className={`min-h-[42px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#edafb8] text-[#232b2d]'
                          : 'bg-[#3f4b4d] text-[#dedbd2] hover:bg-[#556466]'
                      }`}
                    >
                      <StoreIcon icon={opt.key} className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {error && <p className="text-xs font-semibold text-[#edafb8]">{error}</p>}

          {/* Existing Stores List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#f7e1d7] tabular-nums">
                Locais salvos ({stores.length}/{MAX_STORES})
              </h3>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleResetDefaults()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#b0c4b1] hover:underline cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restaurar padrão</span>
              </button>
            </div>

            {stores.length === 0 ? (
              <div className="rounded-2xl bg-[#364143] p-5 text-center text-xs text-[#dedbd2]/75">
                Nenhum local salvo. Adicione um acima ou restaure os locais padrão.
              </div>
            ) : (
              <ul className="divide-y divide-[#dedbd2]/10 rounded-2xl bg-[#364143] overflow-hidden">
                {stores.map((store) => {
                  const isEditing = editingId === store.id;

                  if (isEditing) {
                    return (
                      <li key={store.id} className="p-3.5 space-y-3 bg-[#364143]">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={60}
                            autoFocus
                            value={editName}
                            onChange={(e) => {
                              setEditName(e.target.value);
                              if (error) setError('');
                            }}
                            aria-label="Novo nome do local"
                            className="flex-1 min-h-[42px] px-3 py-1.5 rounded-xl bg-[#3f4b4d] text-[#dedbd2] border border-[#edafb8]/60 focus:outline-none text-sm"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSaveEdit(store.id)}
                            aria-label="Salvar alterações do local"
                            className="min-w-[42px] min-h-[42px] rounded-xl bg-[#b0c4b1] text-[#232b2d] flex items-center justify-center cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            aria-label="Cancelar edição"
                            className="min-w-[42px] min-h-[42px] rounded-xl bg-[#3f4b4d] text-[#dedbd2] flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-6 gap-2">
                          {STORE_ICON_OPTIONS.map((opt) => {
                            const active = editIcon === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setEditIcon(opt.key)}
                                aria-label={opt.label}
                                title={opt.label}
                                className={`min-h-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#edafb8] text-[#232b2d]'
                                    : 'bg-[#3f4b4d] text-[#dedbd2] hover:bg-[#556466]'
                                }`}
                              >
                                <StoreIcon icon={opt.key} className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={store.id}
                      className="min-h-[54px] px-4 py-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[#3f4b4d] text-[#edafb8] flex items-center justify-center shrink-0">
                          <StoreIcon icon={store.icon} className="w-4 h-4" />
                        </span>
                        <p className="text-sm font-bold text-[#dedbd2] truncate">{store.name}</p>
                      </div>

                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => startEdit(store)}
                          aria-label={`Editar ${store.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#dedbd2]/65 hover:text-[#f7e1d7] hover:bg-[#3f4b4d] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(store.id)}
                          aria-label={`Excluir ${store.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#dedbd2]/65 hover:text-[#edafb8] hover:bg-[#3f4b4d] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
