// Siempre trabajamos con fechas locales en formato 'YYYY-MM-DD'
export function claveFecha(fecha: Date): string {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  
  export function desdeClave(clave: string): Date {
    const [y, m, d] = clave.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  
  export function sumarDias(fecha: Date, dias: number): Date {
    const copia = new Date(fecha);
    copia.setDate(copia.getDate() + dias);
    return copia;
  }
  
  // Los últimos n días, del más viejo hasta hoy
  export function ultimosDias(n: number): string[] {
    const hoy = new Date();
    return Array.from({ length: n }, (_, i) => claveFecha(sumarDias(hoy, i - (n - 1))));
  }
  
  // Días seguidos cumplidos hasta hoy. Si hoy aún no lo marcas, cuenta desde ayer.
  export function rachaActual(completados: string[]): number {
    const dias = new Set(completados);
    let cursor = new Date();
    if (!dias.has(claveFecha(cursor))) cursor = sumarDias(cursor, -1);
  
    let racha = 0;
    while (dias.has(claveFecha(cursor))) {
      racha++;
      cursor = sumarDias(cursor, -1);
    }
    return racha;
  }
  
  // La racha más larga de la historia
  export function mejorRacha(completados: string[]): number {
    const dias = [...new Set(completados)].sort();
    let mejor = 0;
    let actual = 0;
    dias.forEach((dia, i) => {
      const diaSiguienteDelAnterior =
        i > 0 ? claveFecha(sumarDias(desdeClave(dias[i - 1]), 1)) : null;
      actual = dia === diaSiguienteDelAnterior ? actual + 1 : 1;
      mejor = Math.max(mejor, actual);
    });
    return mejor;
  }