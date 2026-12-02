import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import {
  DesgloseCotizacion,
  MAXIMO_PASAJEROS,
  PaqueteCotizable,
  ReservasService,
  Temporada,
  calcularDesglose,
  tarifaDeTemporada
} from '../../services/reservas.service';

export interface ServicioAdicional {
  id: string;
  nombre: string;
  descripcion: string;
  costoPorPersona: number;
  seleccionado: boolean;
}

@Component({
  selector: 'app-modulo-cotizaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cotizaciones.component.html',
  styleUrl: './cotizaciones.component.css'
})
export class ModuloCotizacionesComponent {
  objetivo: string =
    'Proporcionar un calculador de tarifas en tiempo real y coordinar el bloqueo temporal de cupos para los usuarios.';

  serviciosAdicionales: ServicioAdicional[] = [
    {
      id: 'ADD-SEG',
      nombre: 'Seguro de viaje integral',
      descripcion: 'Cobertura médica y asistencia en ruta',
      costoPorPersona: 25,
      seleccionado: true
    },
    {
      id: 'ADD-EXC',
      nombre: 'Excursiones nocturnas guiadas',
      descripcion: 'Recorridos culturales y miradores nocturnos',
      costoPorPersona: 40,
      seleccionado: false
    },
    {
      id: 'ADD-UPG',
      nombre: 'Upgrade de habitación superior',
      descripcion: 'Suite panorámica con desayuno buffet',
      costoPorPersona: 65,
      seleccionado: false
    }
  ];

  nombreCliente: string = 'Cliente Corporativo UG';
  paqueteIdSeleccionado: number = 1;
  fechaSalida: string = '2026-12-15';
  temporadaSeleccionada: Temporada = 'Media';
  pasajeros: number = 2;
  cuponCodigo: string = '';

  constructor(
    private router: Router,
    public authService: AuthService,
    public reservasService: ReservasService,
    route: ActivatedRoute
  ) {
    // El catálogo envía ?paquete=ID y la tabla de cupones ?cupon=CODIGO
    const paquete = Number(route.snapshot.queryParamMap.get('paquete'));
    this.paqueteIdSeleccionado = paquete || (this.paquetesDisponibles[0]?.id ?? 0);
    this.cuponCodigo = route.snapshot.queryParamMap.get('cupon') ?? '';
  }

  get paquetesDisponibles(): PaqueteCotizable[] {
    return this.reservasService.paquetes();
  }

  get paqueteSeleccionado(): PaqueteCotizable | undefined {
    return (
      this.paquetesDisponibles.find((p) => p.id === this.paqueteIdSeleccionado) ??
      this.paquetesDisponibles[0]
    );
  }

  cambiarPasajeros(delta: number): void {
    const nuevoValor = (Number(this.pasajeros) || 1) + delta;
    if (nuevoValor >= 1 && nuevoValor <= MAXIMO_PASAJEROS) {
      this.pasajeros = nuevoValor;
    }
  }

  tarifaPorPasajero(): number {
    const paquete = this.paqueteSeleccionado;
    return paquete ? tarifaDeTemporada(paquete, this.temporadaSeleccionada) : 0;
  }

  adicionalesPorPersona(): number {
    return this.serviciosAdicionales
      .filter((item) => item.seleccionado)
      .reduce((acum, item) => acum + item.costoPorPersona, 0);
  }

  // Descuento del cupón escrito (0 si está vacío o no es válido)
  descuentoCupon(): number {
    return this.reservasService.descuentoDeCupon(this.cuponCodigo) ?? 0;
  }

  cuponInvalido(): boolean {
    return this.cuponCodigo.trim() !== '' && this.reservasService.descuentoDeCupon(this.cuponCodigo) === null;
  }

  desglose(): DesgloseCotizacion {
    return calcularDesglose(
      this.tarifaPorPasajero(),
      this.adicionalesPorPersona(),
      this.pasajeros,
      this.descuentoCupon()
    );
  }

  formularioValido(): boolean {
    const cantidad = Number(this.pasajeros) || 0;
    return (
      this.nombreCliente.trim().length >= 3 &&
      this.fechaSalida.trim().length > 0 &&
      cantidad >= 1 &&
      cantidad <= (this.paqueteSeleccionado?.cuposDisponibles ?? 0) &&
      !this.cuponInvalido()
    );
  }

  generarPreReserva(): void {
    const paquete = this.paqueteSeleccionado;
    if (!paquete || !this.formularioValido()) {
      return;
    }

    const reserva = this.reservasService.registrarReserva({
      cliente: this.nombreCliente,
      paqueteId: paquete.id,
      fechaSalida: this.fechaSalida,
      temporada: this.temporadaSeleccionada,
      pasajeros: Number(this.pasajeros),
      adicionalesPorPersona: this.adicionalesPorPersona(),
      cuponCodigo: this.cuponCodigo
    });

    if (reserva) {
      this.router.navigate(['/cotizaciones/reservas']);
    }
  }

  irAListadoReservas(): void {
    this.router.navigate(['/cotizaciones/reservas']);
  }

  limpiarCotizacion(): void {
    this.pasajeros = 2;
    this.temporadaSeleccionada = 'Media';
    this.cuponCodigo = '';
    this.serviciosAdicionales.forEach((s) => (s.seleccionado = s.id === 'ADD-SEG'));
  }
}
