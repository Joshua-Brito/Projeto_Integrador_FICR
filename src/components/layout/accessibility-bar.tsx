"use client";

import { useEffect, useState } from "react";
import { Contrast, RotateCcw } from "lucide-react";

const STORAGE_CONTRAST_KEY = "rcv_high_contrast";
const STORAGE_FONT_SCALE_KEY = "rcv_font_scale";

const MIN_SCALE = 90;
const MAX_SCALE = 130;
const STEP_SCALE = 10;
const DEFAULT_SCALE = 100;

/**
 * Barra global de acessibilidade (RNF01):
 * - Atalho de salto para o conteúdo principal via teclado;
 * - Alternância de Alto Contraste (.high-contrast);
 * - Controle de tamanho de fonte (A- / A+ / Reset) persistido em localStorage.
 */
export function AccessibilityBar() {
  const [highContrast, setHighContrast] = useState(false);
  const [fontScale, setFontScale] = useState(DEFAULT_SCALE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const savedContrast =
        window.localStorage.getItem(STORAGE_CONTRAST_KEY) === "true";
      const savedScaleRaw = window.localStorage.getItem(STORAGE_FONT_SCALE_KEY);
      const parsedScale = savedScaleRaw ? Number(savedScaleRaw) : DEFAULT_SCALE;
      const validScale =
        Number.isFinite(parsedScale) &&
        parsedScale >= MIN_SCALE &&
        parsedScale <= MAX_SCALE
          ? parsedScale
          : DEFAULT_SCALE;

      setHighContrast(savedContrast);
      setFontScale(validScale);

      document.documentElement.classList.toggle("high-contrast", savedContrast);
      document.documentElement.style.fontSize = `${validScale}%`;
    } catch {
      // Ignora erro caso o navegador bloqueie localStorage
    } finally {
      setMounted(true);
    }
  }, []);

  function toggleHighContrast() {
    const next = !highContrast;
    setHighContrast(next);
    document.documentElement.classList.toggle("high-contrast", next);
    try {
      window.localStorage.setItem(STORAGE_CONTRAST_KEY, String(next));
    } catch {
      // noop
    }
  }

  function updateFontScale(nextScale: number) {
    const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
    setFontScale(clamped);
    document.documentElement.style.fontSize = `${clamped}%`;
    try {
      window.localStorage.setItem(STORAGE_FONT_SCALE_KEY, String(clamped));
    } catch {
      // noop
    }
  }

  return (
    <div
      role="region"
      aria-label="Barra de acessibilidade"
      className="border-b bg-muted text-xs text-foreground"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
        <a
          href="#conteudo-principal"
          className="font-medium underline-offset-4 hover:underline"
        >
          Ir para o conteúdo principal
        </a>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="hidden text-muted-foreground sm:inline">
            Acessibilidade:
          </span>

          <div
            className="inline-flex items-center rounded-md border bg-card"
            role="group"
            aria-label="Ajustar tamanho da fonte"
          >
            <button
              type="button"
              id="btn-font-decrease"
              onClick={() => updateFontScale(fontScale - STEP_SCALE)}
              disabled={mounted && fontScale <= MIN_SCALE}
              aria-label="Diminuir tamanho da fonte"
              className="px-2 py-1 font-semibold hover:bg-accent hover:text-accent-foreground disabled:opacity-40"
            >
              A-
            </button>
            <button
              type="button"
              id="btn-font-reset"
              onClick={() => updateFontScale(DEFAULT_SCALE)}
              aria-label="Restaurar tamanho padrão da fonte"
              title="Restaurar tamanho padrão (100%)"
              className="border-x px-2 py-1 tabular-nums hover:bg-accent hover:text-accent-foreground"
            >
              {fontScale}%
            </button>
            <button
              type="button"
              id="btn-font-increase"
              onClick={() => updateFontScale(fontScale + STEP_SCALE)}
              disabled={mounted && fontScale >= MAX_SCALE}
              aria-label="Aumentar tamanho da fonte"
              className="px-2 py-1 font-semibold hover:bg-accent hover:text-accent-foreground disabled:opacity-40"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            id="btn-toggle-high-contrast"
            onClick={toggleHighContrast}
            aria-pressed={highContrast}
            className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2.5 py-1 font-medium hover:bg-accent hover:text-accent-foreground"
          >
            <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{highContrast ? "Contraste padrão" : "Alto contraste"}</span>
          </button>

          {(highContrast || fontScale !== DEFAULT_SCALE) && (
            <button
              type="button"
              onClick={() => {
                if (highContrast) toggleHighContrast();
                updateFontScale(DEFAULT_SCALE);
              }}
              aria-label="Restaurar preferências de acessibilidade"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Resetar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
