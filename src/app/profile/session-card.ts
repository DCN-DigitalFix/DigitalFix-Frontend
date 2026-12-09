import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { CopyToken } from './copy-token';

const WARNING_SECONDS = 5 * 60;

const dateTime = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'medium' });

/** Convierte un claim de tiempo (segundos desde 1970) a la hora local. */
export function formatEpoch(seconds: number): string {
  return dateTime.format(seconds * 1000);
}

/** Vigencia del access token, con cuenta regresiva. */
@Component({
  selector: 'app-session-card',
  imports: [CopyToken],
  template: `
    <h3>&gt; Sesión</h3>

    @if (lifetime(); as t) {
      <dl>
        <dt>Emitido</dt>
        <dd>{{ t.issued }}</dd>
        <dt>Expira</dt>
        <dd>{{ t.expires }}</dd>
      </dl>
      <div [class.urgent]="remaining() < warningSeconds">
        <p class="countdown">{{ countdown() }}</p>
        <div class="bar" aria-hidden="true"><div [style.width.%]="percent()"></div></div>
      </div>
    } @else {
      <p>Sin datos del token todavía.</p>
    }

    <p class="note">MSAL renueva el token de forma silenciosa antes de que expire.</p>

    <app-copy-token />
  `,
  styles: `
    h3 {
      margin: 0 0 16px;
      color: var(--text-dim);
      font: var(--t-lg) var(--mono);
      text-transform: uppercase;
    }

    dl {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 6px 16px;
      margin: 0 0 20px;
      font: var(--t-sm) var(--mono);
    }

    dt {
      color: var(--text-dim);
    }

    dd {
      margin: 0;
    }

    .countdown {
      margin: 0 0 8px;
      color: var(--cyan);
      font: var(--t-xl) var(--mono);
    }

    .bar {
      height: 6px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
    }

    .bar div {
      height: 100%;
      background: var(--cyan);
    }

    .urgent .countdown {
      color: var(--rojo);
    }

    .urgent .bar div {
      background: var(--rojo);
    }

    .note {
      margin: 16px 0 0;
      color: var(--text-dim);
      font-size: var(--t-sm);
    }
  `,
})
export class SessionCard {
  readonly claims = input<Record<string, unknown> | null>(null);

  protected readonly warningSeconds = WARNING_SECONDS;
  private readonly now = signal(Date.now());

  private readonly times = computed(() => {
    const iat = this.claims()?.['iat'];
    const exp = this.claims()?.['exp'];
    return typeof iat === 'number' && typeof exp === 'number' ? { iat, exp } : null;
  });

  protected readonly lifetime = computed(() => {
    const t = this.times();
    return t && { issued: formatEpoch(t.iat), expires: formatEpoch(t.exp) };
  });

  protected readonly remaining = computed(() => {
    const exp = this.times()?.exp ?? 0;
    return Math.max(0, Math.floor(exp - this.now() / 1000));
  });

  protected readonly countdown = computed(() => {
    const seconds = this.remaining();
    if (seconds === 0) return 'Token expirado';
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `Expira en ${mm}:${ss}`;
  });

  /** Porcentaje de vida que le queda al token, entre iat y exp. */
  protected readonly percent = computed(() => {
    const t = this.times();
    if (!t || t.exp <= t.iat) return 0;
    return Math.min(100, (this.remaining() / (t.exp - t.iat)) * 100);
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
