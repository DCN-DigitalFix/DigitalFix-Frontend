import { Component, DestroyRef, inject, output, signal } from '@angular/core';

const CONFIRM_WINDOW = 3000; // ms para el segundo clic

/** Confirmación en dos pasos sobre un <button>, que conserva sus propias clases. */
@Component({
  selector: 'button[appConfirmDelete]',
  template: `{{ armed() ? '¿Confirmar?' : 'Eliminar' }}`,
  styles: `
    :host {
      min-width: 118px;
    }

    :host(.armed) {
      border-color: var(--rojo);
      box-shadow:
        0 0 0 1px var(--rojo),
        0 0 12px var(--rojo);
      font-weight: 700;
    }
  `,
  host: {
    type: 'button',
    '[class.armed]': 'armed()',
    '(click)': 'press()',
  },
})
export class ConfirmDelete {
  readonly confirmed = output<void>();

  protected readonly armed = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected press(): void {
    clearTimeout(this.timer);
    if (this.armed()) {
      this.armed.set(false);
      this.confirmed.emit();
      return;
    }
    this.armed.set(true);
    this.timer = setTimeout(() => this.armed.set(false), CONFIRM_WINDOW);
  }
}
