/* ==========================================================================
   ARCHIVO: src/app/services/facturacion.service.ts
   FUNCIÓN: Módulo 5. Servicio con signals para el CRUD de facturas y reseñas.
            Los vouchers se generan a partir de las facturas. Los datos se
            guardan en localStorage.
   ========================================================================== */

import { Injectable, signal } from '@angular/core';
import type { PreReserva } from './reservas.service';

export type EstadoPagoFactura = 'Pendiente' | 'Abono Parcial' | 'Pagado' | 'Anulado';
export type MetodoPago = 'Tarjeta diferida' | 'Transferencia' | 'Pago en agencia';

export const ESTADOS_PAGO: EstadoPagoFactura[] = ['Pendiente', 'Abono Parcial', 'Pagado', 'Anulado'];
export const METODOS_PAGO: MetodoPago[] = ['Tarjeta diferida', 'Transferencia', 'Pago en agencia'];

export interface Factura {
  idFactura: string;
  cliente: string;
  paqueteTuristico: string;
  montoTotal: number;
  estadoPago: EstadoPagoFactura;
  metodoPago: MetodoPago;
  fechaEmision: string;
  reservaCodigo?: string; // presente si la factura nació de una reserva (Módulo 4)
}

export interface Resena {
  id: number;
  cliente: string;
  paquete: string;
  puntuacion: number; // 1 a 5
  comentario: string;
}

const CLAVE_FACTURAS = 'andestravel.facturas';
const CLAVE_RESENAS = 'andestravel.resenas';
const CLAVE_CONSECUTIVO = 'andestravel.facturas.consecutivo';

const RESENAS_INICIALES: Resena[] = [
  { id: 1, cliente: 'María Pérez', paquete: 'Galápagos Imperial (5D/4N)', puntuacion: 5, comentario: 'Guía excelente y traslados puntuales.' },
  { id: 2, cliente: 'Carlos Mora', paquete: 'Expedición Amazónica: Tena y Cuyabeno (4D/3N)', puntuacion: 4, comentario: 'Muy buena experiencia en la selva.' }
];

// Código único del voucher, derivado del número de factura
export function codigoVoucher(factura: Factura): string {
  return factura.idFactura.replace('FAC', 'VCH');
}

@Injectable({
  providedIn: 'root'
})
export class FacturacionService {
  // Signal de retroalimentación inline (mensaje temporal para el usuario)
  readonly mensajeNotificacion = signal<string>('');

  // Signal con los registros iniciales coherentes con la agencia AndesTravel
  private readonly facturasIniciales: Factura[] = [
    {
      idFactura: 'FAC-0001',
      cliente: 'María Pérez',
      paqueteTuristico: 'AND-01 Galápagos Imperial (5D/4N)',
      montoTotal: 2047.00,
      estadoPago: 'Pagado',
      metodoPago: 'Tarjeta diferida',
      fechaEmision: '2026-11-05'
    },
    {
      idFactura: 'FAC-0002',
      cliente: 'Carlos Mora',
      paqueteTuristico: 'AND-03 Cuyabeno Amazónico (4D/3N)',
      montoTotal: 1311.00,
      estadoPago: 'Pagado',
      metodoPago: 'Transferencia',
      fechaEmision: '2026-11-08'
    },
    {
      idFactura: 'FAC-0003',
      cliente: 'Lucía Vera',
      paqueteTuristico: 'AND-04 Sol y Playa Salinas (3D/2N)',
      montoTotal: 851.00,
      estadoPago: 'Pendiente',
      metodoPago: 'Pago en agencia',
      fechaEmision: '2026-11-10'
    },
    {
      idFactura: 'FAC-0004',
      cliente: 'Andrés López',
      paqueteTuristico: 'AND-02 Ruta de los Volcanes (4D/3N)',
      montoTotal: 1560.00,
      estadoPago: 'Anulado',
      metodoPago: 'Transferencia',
      fechaEmision: '2026-11-12'
    }
  ];

  readonly comprobantesSignal = signal<Factura[]>(this.leer(CLAVE_FACTURAS, this.facturasIniciales));
  readonly resenas = signal<Resena[]>(this.leer(CLAVE_RESENAS, RESENAS_INICIALES));

  obtenerFacturas(): Factura[] {
    return this.comprobantesSignal();
  }

  // CREATE: asigna el siguiente número de factura y la fecha del día
  crearFactura(datos: Omit<Factura, 'idFactura' | 'fechaEmision'>): Factura {
    const nueva: Factura = {
      ...datos,
      idFactura: this.siguienteId(),
      fechaEmision: new Date().toLocaleDateString('en-CA') // AAAA-MM-DD en hora local
    };
    this.agregarFactura(nueva);
    return nueva;
  }

  // Emite la factura de una reserva. Devuelve null si ya tiene una factura sin anular
  facturarReserva(reserva: PreReserva): Factura | null {
    const yaFacturada = this.comprobantesSignal().some(
      (f) => f.reservaCodigo === reserva.codigo && f.estadoPago !== 'Anulado'
    );
    if (yaFacturada) {
      return null;
    }
    return this.crearFactura({
      cliente: reserva.cliente,
      paqueteTuristico: reserva.paqueteNombre,
      montoTotal: reserva.total,
      estadoPago: 'Pendiente',
      metodoPago: 'Transferencia',
      reservaCodigo: reserva.codigo
    });
  }

  agregarFactura(nueva: Factura): void {
    this.comprobantesSignal.update(lista => [...lista, nueva]);
    this.guardar(CLAVE_FACTURAS, this.comprobantesSignal());
  }

  actualizarFactura(id: string, actualizada: Partial<Factura>): void {
    this.comprobantesSignal.update(lista =>
      lista.map(f => f.idFactura === id ? { ...f, ...actualizada } : f)
    );
    this.guardar(CLAVE_FACTURAS, this.comprobantesSignal());
  }

  eliminarFactura(id: string): void {
    this.comprobantesSignal.update(lista => lista.filter(f => f.idFactura !== id));
    this.guardar(CLAVE_FACTURAS, this.comprobantesSignal());
  }

  // ---- Reseñas ----
  crearResena(datos: Omit<Resena, 'id'>): void {
    const id = Math.max(0, ...this.resenas().map((r) => r.id)) + 1;
    this.resenas.update((lista) => [{ ...datos, id }, ...lista]);
    this.guardar(CLAVE_RESENAS, this.resenas());
  }

  actualizarResena(id: number, cambios: Partial<Omit<Resena, 'id'>>): void {
    this.resenas.update((lista) => lista.map((r) => (r.id === id ? { ...r, ...cambios } : r)));
    this.guardar(CLAVE_RESENAS, this.resenas());
  }

  eliminarResena(id: number): void {
    this.resenas.update((lista) => lista.filter((r) => r.id !== id));
    this.guardar(CLAVE_RESENAS, this.resenas());
  }

  // El consecutivo se guarda aparte para no reutilizar números de facturas eliminadas
  private siguienteId(): string {
    const usados = this.comprobantesSignal().map((f) => Number(f.idFactura.split('-')[1]) || 0);
    let guardado = 0;
    try {
      guardado = Number(localStorage.getItem(CLAVE_CONSECUTIVO)) || 0;
    } catch {
      /* Sin almacenamiento: se usa solo la lista en memoria. */
    }
    const siguiente = Math.max(0, guardado, ...usados) + 1;
    this.guardar(CLAVE_CONSECUTIVO, siguiente);
    return `FAC-${String(siguiente).padStart(4, '0')}`;
  }

  private guardar(clave: string, valor: unknown): void {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      /* Almacenamiento no disponible: los datos siguen en memoria. */
    }
  }

  private leer<T>(clave: string, iniciales: T[]): T[] {
    try {
      const lista = JSON.parse(localStorage.getItem(clave) ?? 'null') as unknown;
      if (Array.isArray(lista)) {
        return lista as T[];
      }
    } catch {
      /* Datos corruptos: se usan los iniciales. */
    }
    return structuredClone(iniciales);
  }
}
