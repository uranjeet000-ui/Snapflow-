/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../utils/i18n';
import { Globe, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface LanguageSelectorModalProps {
  onClose?: () => void;
  isInitialSetup?: boolean;
}

export function LanguageSelectorModal({ onClose, isInitialSetup = false }: LanguageSelectorModalProps) {
  const { language, setLanguage, t } = useApp();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={() => {
        if (!isInitialSetup && onClose) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-zinc-950 border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {!isInitialSetup && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 mb-1">
            <Globe className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
            {isInitialSetup ? 'Choose Your Language / भाषा चुनें' : t('language')}
          </h2>
          <p className="text-xs text-zinc-400">
            {isInitialSetup
              ? 'Select your preferred language for the entire SnapFlow experience.'
              : t('selectLanguage')}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[50vh] overflow-y-auto pr-1">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setLanguage(lang.code);
                  if (onClose) onClose();
                }}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-lg'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-800 text-zinc-200'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold">{lang.nativeName}</div>
                  <div className="text-[11px] text-zinc-400 font-mono">{lang.name}</div>
                </div>
                {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {isInitialSetup && (
          <button
            type="button"
            onClick={() => {
              if (onClose) onClose();
            }}
            className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl text-sm transition-colors cursor-pointer shadow-lg"
          >
            {t('continue')} 🚀
          </button>
        )}
      </div>
    </div>
  );
}
