// Lo que guardamos (estado fuente)
export interface Habito {
  id: string;
  nombre: string;
  completados: string[]; // días cumplidos, formato 'YYYY-MM-DD'
  creado: string;
}

// Un Habito + datos calculados para la lista.
// "extends" significa: tiene todo lo de Habito, más esto.
export interface HabitoVista extends Habito {
  hechoHoy: boolean;
  racha: number;
}

// Un Habito + datos calculados para el panel de detalle
export interface HabitoConEstadisticas extends Habito {
  racha: number;
  mejor: number;
}

// Las opciones del filtro
export type Filtro = 'todos' | 'pendientes' | 'hechos';