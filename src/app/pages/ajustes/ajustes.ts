import { Component, inject, signal } from '@angular/core';
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../../core/fechas';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';

@Component({
  selector: 'app-ajustes', 
  imports: [Tarjeta],
  templateUrl: './ajustes.html',
  styleUrl: './ajustes.css',
})
export class Ajustes {
  private readonly almacenamiento = inject(Almacenamiento);
  protected readonly mensaje = signal('');

  // Descarga un archivo .json con todos tus datos
  protected exportar(): void {
    const datos = this.almacenamiento.exportarTodo();
    const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });

    // Truco del Navegador para descarga; un enlace invisible al que le damos clic
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = `mi-hub-${claveFecha(new Date())}.json`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    this.mensaje.set(`Listo: descargaste ${Object.keys(datos).length} secciones de datos.`);
  }

  // Lee el archivo que elegiste y reemplaza los datos de este navegador
  protected async importar(caja: HTMLInputElement): Promise<void> {
    const archivo = caja.files?.[0];
    if(!archivo) return;

    try{
      const datos: unknown = JSON.parse(await archivo.text());
      if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) {
        throw new Error('no es una copia del hub');
      }
      this. almacenamiento.importarTodo(datos as Record<string, unknown>);
      // Los stores leen localStorage al arrancar: recargamos para que vean lo nuevo
      location.reload();
    } catch {
      this.mensaje.set('Ese archivo no es una copia del Hub.');
      caja.value = '';
    }
  }
}