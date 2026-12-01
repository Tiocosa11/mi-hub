import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Almacenamiento {
  // Todas las claves del Hub empiezan igual, para no chocar con otras apps
  private readonly prefijo = 'mi-hub:';

  // Lee una clave. Si no existe o está dañada, regresa el valor por defecto.
  leer<T>(clave: string, porDefecto: T): T {
    try {
      const guardado = localStorage.getItem(this.prefijo + clave);
      return guardado === null ? porDefecto : (JSON.parse(guardado) as T);
    } catch {
      return porDefecto;
    }
  }

  // Guarda cualquier valor convirtiéndolo a texto JSON
  guardar<T>(clave: string, valor: T): void {
    localStorage.setItem(this.prefijo + clave, JSON.stringify(valor));
  }

  borrar(clave: string): void {
    localStorage.removeItem(this.prefijo + clave);
  }

  // E4: todo lo del Hub en un objeto: { habitos: [...], gastos: [...], ... }
  exportarTodo(): Record<string, unknown> {
    const datos: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const completa = localStorage.key(i);
      if (completa?.startsWith(this.prefijo)) {
        const clave = completa.slice(this.prefijo.length);
        datos[clave] = this.leer(clave, null);
      }
    }
    return datos;
  }

  // E4: guarda cada clave de un objeto como el que regresa exportarTodo()
  importarTodo(datos: Record<string, unknown>): void {
    for (const [clave, valor] of Object.entries(datos)) {
      this.guardar(clave, valor);
    }
  }
}