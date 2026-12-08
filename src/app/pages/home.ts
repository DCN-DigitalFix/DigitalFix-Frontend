import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { Auth } from '../auth/auth';

function greetingFor(hour: number): string {
  if (hour >= 6 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

@Component({
  selector: 'app-home',
  template: `
    <div class="content">
      <h2 class="title" data-text="DIGITALFIX" aria-label="DigitalFix">
        @for (letter of letters; track $index) {
          <span aria-hidden="true" [style.--i]="$index">{{ letter }}</span>
        }
      </h2>
      <p class="subtitle">Plataforma de órdenes de trabajo</p>

      @if (auth.isLoggedIn()) {
        <p class="greeting">{{ greeting }}, {{ auth.displayName() }}</p>
        <p class="roles">Roles: {{ auth.roles().join(', ') || 'sin roles asignados' }}</p>
      } @else {
        <button type="button" (click)="auth.login()">Iniciar sesión con Microsoft</button>
      }
    </div>
  `,
  styles: `
    :host {
      --hero-top: 60px;
      --glow: 0 0 18px color-mix(in srgb, var(--ambar) 60%, transparent);
      position: absolute;
      left: 0;
      right: 0;
      margin-top: -32px; /* anula el padding superior de <main> */
      min-height: calc(100dvh - var(--hero-top));
      display: grid;
      place-items: center;
      overflow: hidden;
    }

    .content {
      position: relative;
      max-width: 100%;
      padding: 32px 20px;
      text-align: center;
      overflow-wrap: anywhere;
    }

    .title {
      display: inline-block;
      position: relative;
      margin: 0;
      padding-left: 0.08em; /* compensa el letter-spacing de la última letra */
      font: 700 clamp(2rem, 11vw, 7rem) / 1.2 var(--mono);
      letter-spacing: 0.08em;
      white-space: nowrap;
      animation:
        sombras 0.5s 0.85s steps(2),
        brillo 1s 1.35s forwards;
    }

    .title span {
      display: inline-block;
      animation: letra 0.12s calc(var(--i) * 80ms) both;
    }

    .title::before,
    .title::after {
      content: attr(data-text);
      position: absolute;
      inset: 0;
      padding-left: inherit;
      opacity: 0;
      text-shadow: none;
      animation: cortes 0.5s 0.85s steps(1);
    }

    .title::before {
      color: var(--ambar);
    }

    .title::after {
      color: var(--cyan);
      animation-direction: reverse;
    }

    .subtitle {
      margin: 8px 0 32px;
      color: var(--text-dim);
      font: var(--t-lg) var(--mono);
    }

    .greeting {
      margin: 0 0 8px;
      font-size: var(--t-xl);
    }

    .roles {
      margin: 0;
      color: var(--verde);
      font: var(--t-sm) var(--mono);
    }

    button {
      padding: 12px 20px;
      border: 1px solid var(--ambar);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--ambar);
      font: var(--t-sm) var(--mono);
      text-transform: uppercase;
      cursor: pointer;
    }

    button:hover {
      background: var(--ambar);
      color: var(--bg);
    }

    button:focus-visible {
      outline: 2px solid var(--cyan);
      outline-offset: 2px;
    }

    @keyframes letra {
      from {
        opacity: 0;
        transform: translateY(0.2em);
      }
    }

    @keyframes sombras {
      from {
        text-shadow:
          -4px 0 var(--ambar),
          4px 0 var(--cyan);
      }
      to {
        text-shadow:
          4px 0 var(--ambar),
          -4px 0 var(--cyan);
      }
    }

    @keyframes cortes {
      from,
      to {
        opacity: 1;
      }
      0% {
        clip-path: inset(8% 0 68% 0);
        transform: translateX(-8px);
      }
      25% {
        clip-path: inset(62% 0 12% 0);
        transform: translateX(6px);
      }
      50% {
        clip-path: inset(34% 0 42% 0);
        transform: translateX(-5px);
      }
      75% {
        clip-path: inset(78% 0 2% 0);
        transform: translateX(8px);
      }
    }

    @keyframes brillo {
      to {
        text-shadow: var(--glow);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .title,
      .title span {
        animation: none;
      }

      .title {
        text-shadow: var(--glow);
      }

      .title::before,
      .title::after {
        content: none;
      }
    }
  `,
})
export class Home {
  protected readonly auth = inject(Auth);
  protected readonly letters = [...'DIGITALFIX'];
  protected readonly greeting = greetingFor(new Date().getHours());

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: ResizeObserver | undefined;

    // El hero mide el viewport menos la barra superior, cuyo alto cambia con la sesión y el ancho.
    afterNextRender(() => {
      observer = new ResizeObserver(() => {
        const top = host.getBoundingClientRect().top + window.scrollY;
        host.style.setProperty('--hero-top', `${top}px`);
      });
      observer.observe(document.body);
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}
