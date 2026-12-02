/* ==========================================================================
   ARCHIVO: src/app/services/reservas.service.ts
   MÓDULO 4: Cotizaciones y Reservas (Kenny Ormaza Padilla)
   FUNCIÓN: Reservas y cálculo de tarifas. Los paquetes y cupos salen del
            CatalogoService (Módulo 2) y los cupones del PromocionesService
            (Módulo 6). Las reservas se guardan en localStorage.
   ========================================================================== */

import { Injectable, computed, inject, signal } from '@angular/core';
import { CatalogoService, PaqueteTuristico } from './catalogo.service';
import { PromocionesService } from './promociones.service';

export type Temporada = 'Baja' | 'Media' | 'Alta';
export type EstadoReserva = 'Confirmada' | 'Pendiente' | 'Modificada';

// Impuestos y tasas turísticas
export const TASA_IMPUESTO = 0.12;
export const MAXIMO_PASAJEROS = 20;

export interface PaqueteCotizable {
  id: number;
  nombre: string;
  region: string;
  duracion: string;
  tarifaBaja: number;
  precioBase: number; // tarifa de temporada media
  tarifaAlta: number;
  cuposDisponibles: number;
}

export interface PreReserva {
  codigo: string;
  cliente: string;
  paqueteId: number;
  paqueteNombre: string;
  region: string;
  fechaSalida: string;
  temporada: Temporada;
  pasajeros: number;
  adicionalesPorPersona: number;
  cuponCodigo: string; // '' = sin cupón
  descuentoPct: number;
  total: number;
  estado: EstadoReserva;
}

export interface DesgloseCotizacion {
  subtotalPaquete: number;
  subtotalAdicionales: number;
  descuento: number;
  impuesto: number;
  total: number;
}

const redondear = (valor: number): number => Math.round(valor * 100) / 100;

// Media se deduce de la tarifa baja (-10 %) y se mantiene entre la baja y la alta
function aCotizable(paquete: PaqueteTuristico): PaqueteCotizable {
  const media = Math.round(paquete.tarifaBaja / 0.9);
  return {
    id: paquete.id,
    nombre: paquete.nombre,
    region: paquete.region,
    duracion: `${paquete.duracionDias} días / ${paquete.duracionDias - 1} noches`,
    tarifaBaja: paquete.tarifaBaja,
    precioBase: Math.min(paquete.tarifaAlta, Math.max(paquete.tarifaBaja, media)),
    tarifaAlta: paquete.tarifaAlta,
    cuposDisponibles: paquete.cuposDisponibles
  };
}

export function tarifaDeTemporada(paquete: PaqueteCotizable, temporada: Temporada): number {
  if (temporada === 'Baja') {
    return paquete.tarifaBaja;
  }
  return temporada === 'Alta' ? paquete.tarifaAlta : paquete.precioBase;
}

// Orden del cálculo: subtotal, descuento del cupón y 12 % sobre el valor ya descontado
export function calcularDesglose(
  tarifa: number,
  adicionalesPorPersona: number,
  pasajeros: number,
  descuentoPct: number
): DesgloseCotizacion {
  const cantidad = Math.max(1, Number(pasajeros) || 0);
  const subtotalPaquete = redondear(tarifa * cantidad);
  const subtotalAdicionales = redondear(adicionalesPorPersona * cantidad);
  const subtotal = subtotalPaquete + subtotalAdicionales;
  const descuento = redondear((subtotal * descuentoPct) / 100);
  const impuesto = redondear((subtotal - descuento) * TASA_IMPUESTO);
  return {
    subtotalPaquete,
    subtotalAdicionales,
    descuento,
    impuesto,
    total: redondear(subtotal - descuento + impuesto)
  };
}

const CLAVE_ALMACEN = 'andestravel.reservas';
const CLAVE_CONSECUTIVO = 'andestravel.reservas.consecutivo';

const RESERVAS_INICIALES: PreReserva[] = [
  {
    codigo: 'RES-2026-01',
    cliente: 'CLIENTE CORPORATIVO UG',
    paqueteId: 1,
    paqueteNombre: 'Galápagos Imperial (5D/4N)',
    region: 'Insular',
    fechaSalida: '2026-12-15',
    temporada: 'Media',
    pasajeros: 2,
    adicionalesPorPersona: 25,
    cuponCodigo: '',
    descuentoPct: 0,
    total: 1565.76,
    estado: 'Confirmada'
  }
];

@Injectable({
  providedIn: 'root'
})
export class ReservasService {
  private readonly catalogo = inject(CatalogoService);
  private readonly promociones = inject(PromocionesService);

  // Paquetes cotizables: se recalculan cuando cambia el catálogo
  public paquetes = computed<PaqueteCotizable[]>(() => this.catalogo.paquetes().map(aCotizable));

  // Colección reactiva de reservas registradas
  public reservas = signal<PreReserva[]>(this.leer());

  public mensajeNotificacion = signal<string>('');

  // READ: descuento de un cupón vigente; null si no existe o está expirado
  public descuentoDeCupon(codigo: string): number | null {
    const cupon = this.promociones.obtenerPorCodigo(codigo);
    if (!cupon || this.promociones.estadoEfectivo(cupon) === 'Expirado') {
      return null;
    }
    return cupon.descuento;
  }

  // CREATE: registra la reserva, bloquea cupos y consume un uso del cupón
  public registrarReserva(datos: {
    cliente: string;
    paqueteId: number;
    fechaSalida: string;
    temporada: Temporada;
    pasajeros: number;
    adicionalesPorPersona: number;
    cuponCodigo: string;
  }): PreReserva | null {
    const paquete = this.paquetes().find((p) => p.id === datos.paqueteId);
    if (!paquete || datos.pasajeros < 1 || datos.pasajeros > paquete.cuposDisponibles) {
      this.notificar('No hay cupos suficientes para registrar la reserva.');
      return null;
    }

    const cuponCodigo = datos.cuponCodigo.trim().toUpperCase();
    const descuentoPct = cuponCodigo ? this.descuentoDeCupon(cuponCodigo) : 0;
    if (descuentoPct === null) {
      this.notificar(`El cupón ${cuponCodigo} no está vigente.`);
      return null;
    }

    const codigo = this.siguienteCodigo();
    const nueva: PreReserva = {
      codigo,
      cliente: datos.cliente.trim().toUpperCase(),
      paqueteId: paquete.id,
      paqueteNombre: paquete.nombre,
      region: paquete.region,
      fechaSalida: datos.fechaSalida,
      temporada: datos.temporada,
      pasajeros: datos.pasajeros,
      adicionalesPorPersona: datos.adicionalesPorPersona,
      cuponCodigo,
      descuentoPct,
      total: calcularDesglose(
        tarifaDeTemporada(paquete, datos.temporada),
        datos.adicionalesPorPersona,
        datos.pasajeros,
        descuentoPct
      ).total,
      estado: 'Confirmada'
    };

    if (cuponCodigo) {
      this.promociones.consumirUso(cuponCodigo);
    }
    this.catalogo.ajustarCupos(paquete.id, datos.pasajeros);
    this.reservas.update((lista) => [nueva, ...lista]);
    this.guardar();
    this.notificar(`Reserva ${codigo} creada exitosamente.`);
    return nueva;
  }

  // UPDATE: modifica la reserva y ajusta cupos. Devuelve false si no hay cupos o el cupón no sirve
  public actualizarReserva(codigo: string, datos: PreReserva): boolean {
    const actual = this.reservas().find((r) => r.codigo === codigo);
    if (!actual) {
      return false;
    }

    const mismoPaquete = actual.paqueteId === datos.paqueteId;
    const paquete = this.paquetes().find((p) => p.id === datos.paqueteId);
    // Los cupos que ya tiene la reserva cuentan como disponibles para ella
    const disponibles = (paquete?.cuposDisponibles ?? 0) + (mismoPaquete ? actual.pasajeros : 0);
    const necesitaCupos = !mismoPaquete || datos.pasajeros > actual.pasajeros;
    if (necesitaCupos && datos.pasajeros > disponibles) {
      this.notificar(`No hay cupos suficientes. Disponibles para esta reserva: ${disponibles}.`);
      return false;
    }

    const cuponNuevo = datos.cuponCodigo !== '' && datos.cuponCodigo !== actual.cuponCodigo;
    if (cuponNuevo && !this.promociones.consumirUso(datos.cuponCodigo)) {
      this.notificar(`El cupón ${datos.cuponCodigo} no está vigente.`);
      return false;
    }

    this.catalogo.ajustarCupos(actual.paqueteId, -actual.pasajeros);
    this.catalogo.ajustarCupos(datos.paqueteId, datos.pasajeros);
    this.reservas.update((lista) => lista.map((r) => (r.codigo === codigo ? { ...datos } : r)));
    this.guardar();
    this.notificar(
      `Reserva ${codigo} de "${datos.cliente}" (${datos.paqueteNombre}) actualizada correctamente: ${datos.pasajeros} pax, Estado: ${datos.estado}, Total: $${datos.total.toFixed(2)}.`
    );
    return true;
  }

  // DELETE: elimina la reserva y reintegra los cupos al catálogo
  public eliminarReserva(codigo: string): void {
    const encontrada = this.reservas().find((r) => r.codigo === codigo);
    if (!encontrada) {
      return;
    }
    this.catalogo.ajustarCupos(encontrada.paqueteId, -encontrada.pasajeros);
    this.reservas.update((lista) => lista.filter((r) => r.codigo !== codigo));
    this.guardar();
    this.notificar(
      `Reserva ${codigo} de "${encontrada.cliente}" (${encontrada.paqueteNombre}) eliminada y cupos liberados.`
    );
  }

  private notificar(mensaje: string): void {
    this.mensajeNotificacion.set(mensaje);
    setTimeout(() => this.mensajeNotificacion.set(''), 4500);
  }

  // El consecutivo se guarda aparte para no reutilizar códigos de reservas eliminadas
  private siguienteCodigo(): string {
    const usados = this.reservas().map((r) => Number(r.codigo.split('-').pop()) || 0);
    let guardado = 0;
    try {
      guardado = Number(localStorage.getItem(CLAVE_CONSECUTIVO)) || 0;
    } catch {
      /* Sin almacenamiento: se usa solo la lista en memoria. */
    }
    const siguiente = Math.max(0, guardado, ...usados) + 1;
    try {
      localStorage.setItem(CLAVE_CONSECUTIVO, String(siguiente));
    } catch {
      /* Sin almacenamiento. */
    }
    return `RES-2026-${String(siguiente).padStart(2, '0')}`;
  }

  private guardar(): void {
    try {
      localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(this.reservas()));
    } catch {
      /* Almacenamiento no disponible: los datos siguen en memoria. */
    }
  }

  private leer(): PreReserva[] {
    try {
      const lista = JSON.parse(localStorage.getItem(CLAVE_ALMACEN) ?? 'null') as unknown;
      if (Array.isArray(lista)) {
        return lista as PreReserva[];
      }
    } catch {
      /* Datos corruptos: se usan los iniciales. */
    }
    return structuredClone(RESERVAS_INICIALES);
  }
}
