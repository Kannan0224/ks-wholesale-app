import { WritableSignal } from '@angular/core';

export type FieldErrorMap = Record<string, string>;

/**
 * Removes a single key from a field-error signal if present.
 */
export function clearFieldError(sig: WritableSignal<FieldErrorMap>, key: string): void {
  const current = sig();
  if (!current[key]) {
    return;
  }
  const next = { ...current };
  delete next[key];
  sig.set(next);
}

/**
 * Sets a single error key on a field-error signal and scrolls/focuses that field.
 */
export function setFieldErrorAndScroll(
  sig: WritableSignal<FieldErrorMap>,
  key: string,
  message: string,
  root?: ParentNode | null
): void {
  sig.update((prev) => ({ ...prev, [key]: message }));
  focusAndScrollToField(key, root);
}

/**
 * Scrolls an invalid field into view (centered) and moves keyboard focus to its control.
 */
export function focusAndScrollToField(key: string | null | undefined, root?: ParentNode | null): void {
  if (!key || typeof document === 'undefined') {
    return;
  }

  const run = () => {
    const scope: ParentNode = root ?? document;
    const escapedKey = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(key) : key;
    const selector = `[data-field-key="${escapedKey}"]`;
    const target = scope.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>(selector);
    if (!target) {
      return;
    }

    const scrollTarget =
      target.closest<HTMLElement>('.field, .v-field, .input-group, .field-col, .addr-field-wrap') ?? target;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    scrollTarget.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest',
    });

    const isDirectlyFocusable =
      target.matches('input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    const focusEl = isDirectlyFocusable
      ? target
      : target.querySelector<HTMLElement>(
          'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [role="combobox"], [tabindex]:not([tabindex="-1"]), button:not([disabled])'
        );

    focusEl?.focus({ preventScroll: true });
  };

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => run());
  } else {
    queueMicrotask(run);
  }
}
