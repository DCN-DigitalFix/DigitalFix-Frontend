import { Component, DestroyRef, inject, signal } from '@angular/core';
import { BrowserAuthErrorCodes } from '@azure/msal-browser';
import { Auth } from '../auth/auth';

const MESSAGE_DURATION = 5000; // ms
const POPUP_BLOCKED: string[] = [
  BrowserAuthErrorCodes.popupWindowError,
  BrowserAuthErrorCodes.emptyWindowError,
];
const time = new Intl.DateTimeFormat('es-CL', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Hora local de expiración del token, para el aviso. */
function expiryTime(token: string): string {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return time.format(JSON.parse(atob(payload)).exp * 1000);
}

/** Copia el access token al portapapeles, previa autenticación nueva con Microsoft. */
@Component({
  selector: 'app-copy-token',
  template: `
    <button type="button" [disabled]="waiting()" (click)="copy()">
      {{ waiting() ? 'Esperando a Microsoft...' : 'Copiar access token' }}
    </button>
    <p class="note">
      La contraseña la valida Microsoft Entra ID; esta aplicación nunca la recibe. El token se copia
      sin mostrarse.
    </p>
    <p class="message" role="status" [class.error]="failed()">{{ message() }}</p>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 20px;
    }

    button {
      padding: 9px 16px;
      border: 1px solid var(--ambar);
      border-radius: var(--radius);
      background: transparent;
      color: var(--ambar);
      font: var(--t-xs) var(--mono);
      text-transform: uppercase;
      cursor: pointer;
    }

    button:hover:not(:disabled) {
      background: var(--ambar);
      color: var(--bg);
    }

    button:focus-visible {
      outline: 2px solid var(--cyan);
      outline-offset: 2px;
    }

    button:disabled {
      cursor: wait;
      opacity: 0.6;
    }

    .note {
      margin: 8px 0 0;
      color: var(--text-dim);
      font-size: var(--t-xs);
    }

    .message {
      margin: 8px 0 0;
      color: var(--verde);
      font: var(--t-sm) var(--mono);
    }

    .error {
      color: var(--rojo);
    }
  `,
})
export class CopyToken {
  private readonly auth = inject(Auth);

  protected readonly waiting = signal(false);
  protected readonly message = signal('');
  protected readonly failed = signal(false);

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copy(): Promise<void> {
    clearTimeout(this.timer);
    this.message.set('');
    this.failed.set(false);
    this.waiting.set(true);

    try {
      // El token solo existe en esta variable local, de paso al portapapeles.
      // No guardarlo en el componente ni escribirlo en la consola.
      const token = await this.auth.reautenticarYObtenerToken();
      await navigator.clipboard.writeText(token);
      this.message.set(`Token copiado. Expira a las ${expiryTime(token)}`);
      this.timer = setTimeout(() => this.message.set(''), MESSAGE_DURATION);
    } catch (error) {
      const code = (error as { errorCode?: string }).errorCode ?? '';
      this.failed.set(true);
      this.message.set(
        POPUP_BLOCKED.includes(code)
          ? 'Permite ventanas emergentes para este sitio'
          : 'No se copió el token',
      );
    } finally {
      this.waiting.set(false);
    }
  }
}
