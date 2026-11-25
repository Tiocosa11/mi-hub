import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs';

// Pasa por aquí TODA petición que haga el Hub.
// Anota en la consola a dónde fue y cuánto tardó.
export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  const inicio = performance.now();
  return next(req).pipe(
    finalize(() => {
      const ms = Math.round(performance.now() - inicio);
      console.log(`[HTTP] ${req.method} ${req.url} · ${ms} ms`);
    })
  );
};