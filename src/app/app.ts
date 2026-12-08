import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Auth } from './auth/auth';
import { CanvasMode, IntroCanvas } from './pages/intro-canvas';
import { ROLES } from '../environments/environments';

function canvasModeFor(url: string): CanvasMode {
  const path = url.split(/[?#]/)[0];
  return path === '' || path === '/' ? 'intro' : 'sutil';
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IntroCanvas],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(Auth);
  protected readonly ROLES = ROLES;

  // El valor inicial sale de la URL del navegador: el router aún no ha navegado.
  protected readonly canvasMode = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => canvasModeFor(event.urlAfterRedirects)),
    ),
    { initialValue: canvasModeFor(inject(Location).path()) },
  );
}
