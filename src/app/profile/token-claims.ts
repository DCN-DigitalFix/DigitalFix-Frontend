import { Component, computed, input } from '@angular/core';
import { formatEpoch } from './session-card';

/** Solo se muestran estos claims; el token completo nunca llega a la plantilla. */
const CLAIMS = [
  { name: 'iss', help: 'Quién emitió el token (el tenant de Entra ID).' },
  { name: 'aud', help: 'Para qué API fue emitido.' },
  { name: 'tid', help: 'Identificador del tenant.' },
  { name: 'oid', help: 'Identificador único del usuario en el tenant.' },
  { name: 'ver', help: 'Versión del formato del token.' },
  { name: 'iat', help: 'Momento de emisión.' },
  { name: 'exp', help: 'Momento de expiración.' },
];

function display(name: string, value: unknown): string {
  if (value === undefined || value === null) return '—';
  const isTime = (name === 'iat' || name === 'exp') && typeof value === 'number';
  return isTime ? `${value} (${formatEpoch(value)})` : String(value);
}

/** Sección desplegable con los claims del access token. */
@Component({
  selector: 'app-token-claims',
  template: `
    <details>
      <summary>Claims del token</summary>

      @if (claims()) {
        <table>
          <thead>
            <tr>
              <th>Claim</th>
              <th>Valor</th>
              <th>Qué significa</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.name) {
              <tr>
                <th scope="row">{{ row.name }}</th>
                <td class="value">{{ row.value }}</td>
                <td class="help">{{ row.help }}</td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <p>Sin datos del token todavía.</p>
      }

      <p class="warning">
        Estos datos se decodifican en el navegador solo para mostrarlos; aquí no se valida la firma.
        La validación la hacen el API Gateway y cada microservicio con las claves públicas de Entra
        ID.
      </p>
    </details>
  `,
  styles: `
    summary {
      color: var(--text-dim);
      cursor: pointer;
      font: var(--t-lg) var(--mono);
      text-transform: uppercase;
    }

    /* Despliegue y cierre suaves; sin soporte del navegador, abre de golpe como siempre. */
    @media (prefers-reduced-motion: no-preference) {
      details {
        interpolate-size: allow-keywords;
      }

      details::details-content {
        height: 0;
        opacity: 0;
        overflow: clip;
        transition:
          height 0.35s,
          opacity 0.35s,
          content-visibility 0.35s allow-discrete;
      }

      details[open]::details-content {
        height: auto;
        opacity: 1;
      }
    }

    table {
      width: 100%;
      margin-top: 16px;
      border-collapse: collapse;
      font-size: var(--t-sm);
    }

    th,
    td {
      padding: 8px 12px 8px 0;
      border-bottom: 1px solid var(--border);
      text-align: left;
      vertical-align: top;
    }

    th {
      color: var(--text-dim);
      font-family: var(--mono);
    }

    tbody th {
      color: var(--ambar);
    }

    .value {
      font-family: var(--mono);
      overflow-wrap: anywhere;
    }

    .help {
      color: var(--text-dim);
    }

    .warning {
      margin: 16px 0 0;
      padding: 10px 12px;
      background: var(--surface-alt);
      border-left: 2px solid var(--ambar);
      font-size: var(--t-sm);
    }

    @media (max-width: 600px) {
      thead {
        display: none;
      }

      tr,
      th,
      td {
        display: block;
      }

      th,
      td {
        padding: 2px 0;
        border: 0;
      }

      tr {
        padding: 8px 0;
        border-bottom: 1px solid var(--border);
      }
    }
  `,
})
export class TokenClaims {
  readonly claims = input<Record<string, unknown> | null>(null);

  protected readonly rows = computed(() =>
    CLAIMS.map(({ name, help }) => ({ name, help, value: display(name, this.claims()?.[name]) })),
  );
}
