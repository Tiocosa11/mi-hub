import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Almacenamiento {
  // Todas las claves del Hub empiezan igual, para no chocar con otras apps
private readonly prefijo = 'mi-hub:';

// Lee una clave. Si no existe o está dañada, regresa el valor por defecto.
leer<T>(clave: string, porDefecto: T): T{
  try {
    const guardado = localStorage.getItem(this.prefijo + clave);
    return guardado === null ? porDefecto : (JSON.parse(guardado) as T);
  } catch {
    return porDefecto;
    }
  }

  //Guarda cualquier valor convritiendolo a texto JSON
  guardar<T>(clave: string, valor: T): void {
    localStorage.setItem(this.prefijo + clave, JSON.stringify(valor));
  }

  borrar(clave: string): void {
    localStorage.removeItem(this.prefijo + clave);
  }
}