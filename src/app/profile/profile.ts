import { Component, computed, inject } from '@angular/core';
import { Auth } from '../auth/auth';
import { SessionCard } from './session-card';
import { TokenClaims } from './token-claims';

@Component({
  selector: 'app-profile',
  imports: [SessionCard, TokenClaims],
  template: `
    <h2>Perfil del usuario</h2>

    @if (auth.account(); as a) {
      <div class="grid">
        <section class="card">
          <h3>&gt; Identidad</h3>

          <div class="who">
            <div class="avatar" aria-hidden="true">{{ initials() }}</div>
            <div>
              <p class="name">{{ a.name }}</p>
              <p class="meta">{{ a.username }}</p>
              <p class="meta">Tenant {{ a.tenantId }}</p>
            </div>
          </div>

          <h4>Roles</h4>
          <ul>
            @for (role of auth.roles(); track role) {
              <li [class]="'role role--' + role.toLowerCase()">{{ role }}</li>
            } @empty {
              <li class="none">Sin roles asignados</li>
            }
          </ul>

          <h4>Scopes</h4>
          <ul>
            @for (scope of auth.scopes(); track scope) {
              <li class="scope">{{ scope }}</li>
            } @empty {
              <li class="none">Sin scopes</li>
            }
          </ul>
        </section>

        <app-session-card class="card" [claims]="auth.accessTokenClaims()" />
        <app-token-claims class="card wide" [claims]="auth.accessTokenClaims()" />
      </div>
    } @else {
      <p>No hay sesión activa.</p>
    }
  `,
  styles: `
    h2 {
      font: var(--t-xl) var(--mono);
      text-transform: uppercase;
    }

    .grid {
      display: grid;
      gap: 16px;
      grid-template-columns: minmax(0, 1fr);
    }

    .card {
      min-width: 0;
      padding: 20px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
    }

    @media (min-width: 760px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .wide {
        grid-column: 1 / -1;
      }
    }

    h3 {
      margin: 0 0 16px;
      color: var(--text-dim);
      font: var(--t-lg) var(--mono);
      text-transform: uppercase;
    }

    h4 {
      margin: 20px 0 8px;
      color: var(--text-dim);
      font: var(--t-xs) var(--mono);
      text-transform: uppercase;
    }

    .who {
      display: flex;
      align-items: center;
      gap: 16px;
      overflow-wrap: anywhere;
    }

    .avatar {
      display: grid;
      flex: none;
      place-items: center;
      width: 64px;
      height: 64px;
      border: 2px solid var(--ambar);
      border-radius: 50%;
      background: var(--surface-alt);
      color: var(--ambar);
      font: var(--t-xl) var(--mono);
    }

    .name {
      margin: 0 0 4px;
      font: var(--t-lg) var(--mono);
    }

    .meta {
      margin: 0;
      color: var(--text-dim);
      font: var(--t-xs) var(--mono);
    }

    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .role,
    .scope {
      padding: 3px 10px;
      border: 1px solid;
      border-radius: var(--radius);
      font: var(--t-xs) var(--mono);
    }

    .role {
      color: var(--text-dim);
      font-weight: 700;
      text-transform: uppercase;
    }

    .role--admin {
      color: var(--ambar);
    }

    .role--supervisor {
      color: var(--cyan);
    }

    .role--auditor {
      color: var(--verde);
    }

    .scope {
      border-color: var(--border-fuerte);
    }

    .none {
      color: var(--text-dim);
      font-size: var(--t-sm);
    }
  `,
})
export class Profile {
  protected readonly auth = inject(Auth);

  /** Primera letra de las dos primeras palabras del nombre. */
  protected readonly initials = computed(() => {
    const words = this.auth.displayName().trim().split(/\s+/).filter(Boolean);
    const letters = words.slice(0, 2).map((word) => [...word][0]);
    return letters.join('').toUpperCase() || '?';
  });
}
