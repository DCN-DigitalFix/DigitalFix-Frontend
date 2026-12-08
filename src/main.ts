import { bootstrapApplication } from '@angular/platform-browser';
import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge';
import { appConfig } from './app/app.config';
import { App } from './app/app';

/** MSAL anota en el parámetro "state" de la respuesta qué tipo de interacción la pidió. */
function isPopupResponse(): boolean {
  const state = new URLSearchParams(window.location.hash.slice(1)).get('state');
  if (!state) return false;
  try {
    const encoded = state.split('|')[0].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(encoded)).meta?.interactionType === 'popup';
  } catch {
    return false;
  }
}

// MSAL 5: la ventana emergente solo reenvía la respuesta a la ventana que la abrió y se cierra.
// El login y logout por redirección no pasan por aquí.
const start = isPopupResponse()
  ? broadcastResponseToMainFrame()
  : bootstrapApplication(App, appConfig);

start.catch((err) => console.error(err));
