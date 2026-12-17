import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { finalize, tap } from 'rxjs';

// Pasa por aquí TODA petición que haga el Hub.
// Anota en la consola a dónde fue y cuánto tardó
export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  const inicio = performance.now();
  let api = ''; // 22 E4
  return next(req).pipe(
    tap(evento => {
      // 22 E4: si la respuesta dice cuánto tardó la API (X-Tiempo), lo guardamos.
      // Lo que falta para llegar al total es el viaje por internet
      if (evento instanceof HttpResponse) {
        const tiempo = evento.headers.get('X-Tiempo');
        if (tiempo) api = `(API: ${tiempo})`;
      }
    }),
    finalize(() => {
      const ms = Math.round(performance.now() - inicio);
      console.log(`[HTTP] ${req.method} ${req.url} · ${ms} ms${api}`);
    })
  );
};