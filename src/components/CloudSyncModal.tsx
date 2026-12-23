import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudUpload,
  FolderDown,
  LogIn,
  LogOut,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  deleteCloudScene,
  listCloudScenes,
  loadCloudScene,
  saveCloudScene,
} from '../services/cloudSync';
import type { CloudSceneSummary, SerializedScene } from '../types/scene';
import { fmt } from '../utils/math';

interface CloudSyncModalProps {
  user: User | null;
  activeSceneId: string | null;
  activeSceneName: string | null;
  getCurrentScene: () => SerializedScene;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLoadedScene: (sceneId: string, name: string, scene: SerializedScene) => Promise<void>;
  onSavedScene: (sceneId: string, name: string) => void;
  onToast: (type: 'info' | 'success' | 'warning' | 'error', msg: string) => void;
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  user,
  activeSceneId,
  activeSceneName,
  getCurrentScene,
  onSignIn,
  onSignOut,
  onLoadedScene,
  onSavedScene,
  onToast,
  onClose,
}) => {
  const [scenes, setScenes] = useState<CloudSceneSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sceneNameInput, setSceneNameInput] = useState(activeSceneName || 'Mi escena 3D');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const onToastRef = React.useRef(onToast);
  onToastRef.current = onToast;

  const userUid = user?.uid ?? null;

  const refreshList = useCallback(async () => {
    if (!userUid) return;
    setLoading(true);
    try {
      const items = await listCloudScenes(userUid);
      setScenes(items);
    } catch (err) {
      console.error(err);
      onToastRef.current('error', 'No se pudieron cargar las escenas desde la nube.');
    } finally {
      setLoading(false);
    }
  }, [userUid]);

  useEffect(() => {
    if (userUid) refreshList();
  }, [userUid, refreshList]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSaveNew = async () => {
    if (!user) return;
    setBusyId('__new__');
    try {
      const id = await saveCloudScene(user.uid, sceneNameInput, getCurrentScene(), null);
      onSavedScene(id, sceneNameInput.trim() || 'Mi escena 3D');
      onToast('success', 'Escena guardada en la nube.');
      await refreshList();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Error al guardar en la nube.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOverwrite = async (targetId: string, targetName: string) => {
    if (!user) return;
    setBusyId(targetId);
    try {
      const finalName = targetId === activeSceneId ? sceneNameInput : targetName;
      const id = await saveCloudScene(user.uid, finalName, getCurrentScene(), targetId);
      onSavedScene(id, finalName);
      onToast('success', `Escena «${finalName}» actualizada en la nube.`);
      await refreshList();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo actualizar la escena.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleLoad = async (item: CloudSceneSummary) => {
    if (!user) return;
    setBusyId(item.id);
    try {
      const loaded = await loadCloudScene(user.uid, item.id);
      await onLoadedScene(item.id, loaded.name, loaded.scene);
      onToast('success', `Escena «${loaded.name}» cargada desde la nube.`);
      onClose();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo abrir la escena.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: CloudSceneSummary) => {
    if (!user) return;
    setBusyId(item.id);
    try {
      await deleteCloudScene(user.uid, item.id);
      setConfirmDeleteId(null);
      onToast('info', `Escena «${item.name}» eliminada de la nube.`);
      await refreshList();
    } catch {
      onToast('error', 'No se pudo eliminar la escena de la nube.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-[min(640px,96vw)] max-h-[86vh] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="text-sm font-bold">Sincronización en la nube</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 mx-auto flex items-center justify-center">
              <Cloud className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold">
                Sincronizá tus escenas y atajos en la nube
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                Iniciá sesión con tu cuenta de Google para guardar escenas completas (incluyendo medidas, texturas y grupos), tus preferencias de tema y atajos personalizados entre computadoras.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Iniciar sesión con Google</span>
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Account & Quick Save Bar */}
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 space-y-3 bg-zinc-50/50 dark:bg-zinc-950/30">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 truncate">
                  Conectado como{' '}
                  <b className="text-zinc-900 dark:text-zinc-100">
                    {user.displayName || user.email}
                  </b>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] flex items-center gap-1 shrink-0"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Cerrar sesión</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={sceneNameInput}
                  onChange={(e) => setSceneNameInput(e.target.value)}
                  placeholder="Nombre de la escena…"
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {activeSceneId && (
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() =>
                      handleOverwrite(activeSceneId, activeSceneName || sceneNameInput)
                    }
                    className="px-3 py-1.5 rounded-lg border border-emerald-500/60 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Actualizar actual</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={handleSaveNew}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Guardar como nueva</span>
                </button>
              </div>
            </div>

            {/* Saved Scenes List */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 text-[11.5px] font-semibold text-zinc-500 dark:text-zinc-400">
              <span>Mis escenas en la nube ({scenes.length})</span>
              <button
                type="button"
                onClick={refreshList}
                disabled={loading}
                className="flex items-center gap-1 hover:text-sky-500 disabled:opacity-40"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto cad-scroll p-3 space-y-2">
              {loading && scenes.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-400">
                  Cargando escenas desde la nube…
                </div>
              ) : scenes.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-400">
                  Todavía no guardaste escenas en la nube.
                </div>
              ) : (
                scenes.map((item) => {
                  const isActive = item.id === activeSceneId;
                  const isBusy = busyId === item.id;
                  const confirming = confirmDeleteId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        isActive
                          ? 'border-sky-400 bg-sky-50/50 dark:bg-sky-950/25'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/40'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs truncate">
                            {item.name}
                          </span>
                          {item.mode === '2d' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold">
                              2D A4{item.sheetCount ? ` · ${item.sheetCount}h` : ''}
                            </span>
                          )}
                          {isActive && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold">
                              Abierta
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-num">
                          {item.objectCount} obj · {item.measureCount} med ·{' '}
                          {item.mode === '2d'
                            ? `${fmt(item.dim.x * 100, 1)}×${fmt(item.dim.y * 100, 1)} cm`
                            : `${fmt(item.dim.x)}×${fmt(item.dim.y)}×${fmt(item.dim.z)} m`}{' '}
                          ·{' '}
                          {new Date(item.updatedAt).toLocaleString('es-AR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleLoad(item)}
                          className="px-2.5 py-1 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-medium flex items-center gap-1 disabled:opacity-40"
                        >
                          <FolderDown className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Abriendo…' : 'Abrir'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleOverwrite(item.id, item.name)}
                          className="px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs disabled:opacity-40"
                          title="Sobrescribir con la escena actual"
                        >
                          Sobrescribir
                        </button>
                        {confirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => handleDelete(item)}
                              className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[11px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-1.5 rounded border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40"
                            title="Eliminar de la nube"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
