import { TestBed } from '@angular/core/testing';
import { CatalogoService } from './catalogo.service';
import { PromocionesService } from './promociones.service';
import { FacturacionService } from './facturacion.service';
import { ReservasService, calcularDesglose } from './reservas.service';

describe('ReservasService (integración Módulos 2, 4, 5 y 6)', () => {
  const datos = {
    cliente: 'Ana Ruiz',
    paqueteId: 1,
    fechaSalida: '2026-12-20',
    temporada: 'Media' as const,
    pasajeros: 2,
    adicionalesPorPersona: 25,
    cuponCodigo: 'UGVIAJA20'
  };

  function crear() {
    const reservas = TestBed.inject(ReservasService);
    const catalogo = TestBed.inject(CatalogoService);
    const cupos = () => catalogo.paquetes().find((p) => p.id === 1)!.cuposDisponibles;
    return { reservas, catalogo, cupos };
  }

  it('aplica el descuento antes del 12 % de impuestos', () => {
    // (674*2 + 25*2) = 1398; -20 % = 1118.40; +12 % = 1252.61
    expect(calcularDesglose(674, 25, 2, 20).total).toBe(1252.61);
  });

  it('usa el catálogo del Módulo 2 y consume el cupón del Módulo 6', () => {
    const { reservas, cupos } = crear();
    const promociones = TestBed.inject(PromocionesService);
    const antes = cupos();
    const reserva = reservas.registrarReserva(datos)!;
    expect(reserva.total).toBe(1252.61);
    expect(cupos()).toBe(antes - 2);
    expect(promociones.obtenerPorCodigo('UGVIAJA20')!.usosDisponibles).toBe(17);

    reservas.eliminarReserva(reserva.codigo);
    expect(cupos()).toBe(antes);
  });

  it('rechaza cupones expirados y sobreventa', () => {
    const { reservas, cupos } = crear();
    const antes = cupos();
    expect(reservas.registrarReserva({ ...datos, cuponCodigo: 'NAVIDAD25' })).toBeNull();
    expect(reservas.registrarReserva({ ...datos, cuponCodigo: '', pasajeros: antes + 1 })).toBeNull();
    const [existente] = reservas.reservas();
    expect(reservas.actualizarReserva(existente.codigo, { ...existente, pasajeros: 100 })).toBe(false);
    expect(cupos()).toBe(antes);
  });

  it('factura una reserva una sola vez', () => {
    const { reservas } = crear();
    const facturacion = TestBed.inject(FacturacionService);
    const [reserva] = reservas.reservas();
    const factura = facturacion.facturarReserva(reserva)!;
    expect(factura.montoTotal).toBe(reserva.total);
    expect(factura.estadoPago).toBe('Pendiente');
    expect(facturacion.facturarReserva(reserva)).toBeNull();
  });
});
