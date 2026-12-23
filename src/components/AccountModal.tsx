import { useEffect, useRef, useState } from 'react';
import type { AccountData } from '../utils/accountStore';
import { PokeCoinIcon } from './PokeCoinIcon';

interface AccountModalProps {
  isOpen: boolean;
  isOnboarding: boolean;
  activeAccount: AccountData | null;
  accountList: AccountData[];
  onClose: () => void;
  onCreateOrSwitch: (username: string) => boolean;
  onSwitchExisting: (usernameOrKey: string) => boolean;
  onExport: () => boolean;
  onImportJson: (jsonText: string) => { ok: true; username: string } | { ok: false; error: string };
}

export function AccountModal({
  isOpen,
  isOnboarding,
  activeAccount,
  accountList,
  onClose,
  onCreateOrSwitch,
  onSwitchExisting,
  onExport,
  onImportJson,
}: AccountModalProps) {
  const [usernameInput, setUsernameInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      setUsernameInput('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isOnboarding) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isOnboarding, onClose]);

  if (!isOpen) return null;

  function handleSubmitUsername(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = usernameInput.trim();
    if (!trimmed) {
      setFeedback({ type: 'error', text: 'Escribe un nombre de usuario válido.' });
      return;
    }

    const ok = onCreateOrSwitch(trimmed);
    if (ok) {
      setUsernameInput('');
      setFeedback(null);
      onClose();
    } else {
      setFeedback({ type: 'error', text: 'No se pudo activar el usuario.' });
    }
  }

  function handleSelectExisting(username: string) {
    if (onSwitchExisting(username)) {
      setFeedback(null);
      onClose();
    }
  }

  function handleExportClick() {
    if (onExport()) {
      setFeedback({ type: 'ok', text: 'Archivo JSON de cuenta descargado.' });
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = onImportJson(text);
      if (result.ok) {
        setFeedback({
          type: 'ok',
          text: `Cuenta «${result.username}» importada y activada correctamente.`,
        });
      } else {
        setFeedback({ type: 'error', text: result.error });
      }
    } catch {
      setFeedback({ type: 'error', text: 'No se pudo leer el archivo seleccionado.' });
    }
  }

  return (
    <div
      className="account-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isOnboarding ? 'Elegir o crear usuario' : 'Gestión de cuenta local'}
      onClick={() => {
        if (!isOnboarding) onClose();
      }}
    >
      <div className="account-modal retro-panel" onClick={(e) => e.stopPropagation()}>
        <div className="account-modal-header">
          <div>
            <h2>{isOnboarding ? '¡Bienvenido a Pokémon Games!' : 'Cuenta local'}</h2>
            <p className="account-modal-sub">
              {isOnboarding
                ? 'Crea o elige tu usuario para guardar tus pesos y tu colección en este navegador.'
                : 'Cambia de usuario, crea uno nuevo o respalda tu progreso en JSON.'}
            </p>
          </div>
          {!isOnboarding && (
            <button
              type="button"
              className="retro-btn btn-secondary account-close-btn"
              onClick={onClose}
              aria-label="Cerrar panel de cuenta"
            >
              ✕
            </button>
          )}
        </div>

        {activeAccount && (
          <div className="account-active-banner">
            <div>
              <span className="account-active-tag">Usuario activo</span>
              <strong className="account-active-name">{activeAccount.username}</strong>
            </div>
            <div className="account-active-stats">
              <span className="coin-pill">
                <PokeCoinIcon size={18} />
                <strong>{activeAccount.pesos}</strong> pesos
              </span>
              <span className="stat-pill">
                {activeAccount.inventory.length} Pokémon
              </span>
            </div>
          </div>
        )}

        <form className="account-form" onSubmit={handleSubmitUsername}>
          <label htmlFor="account-username-input" className="control-label">
            {isOnboarding ? 'Tu nombre de usuario' : 'Crear o entrar con otro usuario'}
          </label>
          <div className="account-form-row">
            <input
              id="account-username-input"
              type="text"
              className="retro-input"
              placeholder="Ej. Red, Dawn, Ash..."
              maxLength={32}
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              autoFocus
            />
            <button type="submit" className="retro-btn btn-primary">
              {isOnboarding ? 'Empezar' : 'Usar nombre'}
            </button>
          </div>
        </form>

        {accountList.length > 0 && (
          <div className="account-list-section">
            <span className="control-label">Cuentas guardadas en este navegador</span>
            <ul className="account-list">
              {accountList.map((acc) => {
                const isCurrent =
                  activeAccount?.username.trim().toLowerCase() ===
                  acc.username.trim().toLowerCase();
                return (
                  <li key={acc.username.toLowerCase()}>
                    <button
                      type="button"
                      className={`account-list-item ${isCurrent ? 'is-current' : ''}`}
                      onClick={() => handleSelectExisting(acc.username)}
                    >
                      <span className="account-item-name">
                        {acc.username}
                        {isCurrent && <span className="account-current-badge">Activa</span>}
                      </span>
                      <span className="account-item-meta">
                        <span className="coin-inline">
                          <PokeCoinIcon size={15} />
                          {acc.pesos}
                        </span>
                        <span>· {acc.inventory.length} inv.</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="account-transfer-section">
          {activeAccount && (
            <button
              type="button"
              className="retro-btn btn-secondary"
              onClick={handleExportClick}
            >
              Exportar cuenta (.json)
            </button>
          )}

          <button
            type="button"
            className="retro-btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Importar cuenta (.json)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only-input"
            onChange={handleFileChange}
          />
        </div>

        {feedback && (
          <div
            className={`account-feedback ${feedback.type === 'ok' ? 'is-ok' : 'is-error'}`}
            role="status"
          >
            {feedback.text}
          </div>
        )}
      </div>
    </div>
  );
}
