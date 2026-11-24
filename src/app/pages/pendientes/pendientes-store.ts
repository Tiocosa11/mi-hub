import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../habitos/fechas';
import { Pendiente } from './pendiente';

const CLAVE = 'pendientes';

@Injectable({
    providedIn: 'root',
})
export class PendientesStore {
    //–––––DEPENDENCIAS –––––
    private readonly almacenamiento = inject(Almacenamiento);

    // –––––––––––– ESTADO FUENTE (privado: solo este servicio lo cambia )––––––––
private readonly _lista = signal<Pendiente[]>(
    this.almacenamiento.leer<Pendiente[]>(CLAVE, [])
);

// –––––––––––– Lo que ven los demas (solo lectura) –––––––––––
readonly lista = this._lista.asReadonly();
readonly faltan = computed(() => this._lista().filter( p => !p.hecho).length);
readonly hechos = computed(() => this._lista().length - this.faltan());
readonly proximos = computed(() => this._lista().filter(p => !p.hecho).slice(0, 3));

// –––––––––– Constructor –––––––––
constructor () {
    // Cada vez que cambie la lista, se guarda sola
    effect(() => this.almacenamiento.guardar(CLAVE, this._lista()));
    }

    // –––––– Métodos (la única forma de cambiar la lista) –––––––––

agregar(texto: string): void {
    const limpio = texto.trim();
    if (!limpio) return;
    const nuevo: Pendiente = {
        id: crypto.randomUUID(),
        texto: limpio,
        hecho: false,
        creado: claveFecha( new Date()),
    };
    this._lista.update(lista => [...lista, nuevo]);
    }

    alternar(id: string): void {
        this._lista.update(lista =>
            lista.map(p => (p.id === id ? { ...p, hecho: !p.hecho } : p))
        );
    }

    eliminar(id: string): void {
        this._lista.update(lista => lista.filter(p=> p.id !== id));
    }

    limpiarHechos(): void {
        this._lista.update(lista => lista.filter(p => !p.hecho));
    }
}