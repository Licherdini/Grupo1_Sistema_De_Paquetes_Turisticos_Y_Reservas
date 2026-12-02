/* ==========================================================================
   ARCHIVO: src/app/components/facturacion/facturacion.component.ts
   FUNCIÓN: Módulo 5 (Danny Guaman). Facturación, Pagos y Reseñas.
            Gestión de comprobantes y facturas con Angular Material,
            señales (signals), diálogo de edición, diálogo de confirmación
            y creación de facturas. Sección /facturacion/facturas.
   ========================================================================== */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { IconoComponent } from '../compartido/icono/icono.component';
import {
  ConfirmacionDialogoComponent,
  DatosConfirmacion
} from '../compartido/confirmacion-dialogo/confirmacion-dialogo.component';
import { FacturacionService, Factura } from '../../services/facturacion.service';
import { FacturacionDialogoComponent } from './facturacion-dialogo/facturacion-dialogo.component';

@Component({
  selector: 'app-modulo-facturacion',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconoComponent],
  templateUrl: './facturacion.component.html',
  styleUrl: './facturacion.component.css'
})
export class ModuloFacturacionComponent {
  readonly facturacionService = inject(FacturacionService);
  private dialog = inject(MatDialog);
  private notificaciones = inject(MatSnackBar);

  // Filtro en tiempo real
  filtro: string = '';

  // Lista de facturas obtenidas desde el signal del servicio
  get facturas(): Factura[] {
    return this.facturacionService.obtenerFacturas();
  }

  // Filtrado reactivo en tiempo real
  get facturasFiltradas(): Factura[] {
    const termino = this.filtro.trim().toLowerCase();
    if (!termino) {
      return this.facturas;
    }
    return this.facturas.filter(f =>
      f.idFactura.toLowerCase().includes(termino) ||
      f.cliente.toLowerCase().includes(termino) ||
      f.paqueteTuristico.toLowerCase().includes(termino) ||
      f.estadoPago.toLowerCase().includes(termino) ||
      f.fechaEmision.toLowerCase().includes(termino)
    );
  }

  readonly rastrearPorId = (_indice: number, item: Factura): string => item.idFactura;

  // Crear una factura nueva con el mismo diálogo (sin datos)
  abrirNueva(): void {
    this.dialog
      .open<FacturacionDialogoComponent, null, Factura | null>(FacturacionDialogoComponent, {
        width: '560px',
        maxWidth: '95vw',
        disableClose: true,
        panelClass: 'dialogo-vidrio',
        data: null
      })
      .afterClosed()
      .subscribe(resultado => {
        if (resultado) {
          const nueva = this.facturacionService.crearFactura(resultado);
          this.notificaciones.open(`Factura "${nueva.idFactura}" emitida.`, 'Cerrar', { duration: 4000, panelClass: ['snack-exito'] });
        }
      });
  }

  // Modificar registro mediante diálogo modal
  abrirModificar(factura: Factura): void {
    this.facturacionService.mensajeNotificacion.set(
      `Modificando factura "${factura.idFactura}" (${factura.cliente})...`
    );
    this.dialog
      .open<FacturacionDialogoComponent, Factura, Factura | null>(FacturacionDialogoComponent, {
        width: '560px',
        maxWidth: '95vw',
        disableClose: true,
        panelClass: 'dialogo-vidrio',
        data: { ...factura }
      })
      .afterClosed()
      .subscribe(resultado => {
        if (resultado) {
          this.facturacionService.actualizarFactura(resultado.idFactura, resultado);
          this.facturacionService.mensajeNotificacion.set(`Factura "${resultado.idFactura}" modificada exitosamente.`);
          setTimeout(() => this.facturacionService.mensajeNotificacion.set(''), 4000);
          this.notificaciones.open(
            `Factura "${resultado.idFactura}" modificada exitosamente.`,
            'Cerrar',
            { duration: 4000, horizontalPosition: 'center', verticalPosition: 'bottom' }
          );
        } else {
          this.facturacionService.mensajeNotificacion.set('');
        }
      });
  }

  // Eliminar registro previa confirmación
  async eliminar(id: string): Promise<void> {
    const factura = this.facturas.find(f => f.idFactura === id);
    const clienteTexto = factura ? ` del cliente "${factura.cliente}"` : '';

    const confirmado = await firstValueFrom(
      this.dialog
        .open<ConfirmacionDialogoComponent, DatosConfirmacion, boolean>(ConfirmacionDialogoComponent, {
          panelClass: 'dialogo-vidrio',
          data: {
            titulo: 'Eliminar factura',
            mensaje: `¿Estás seguro de que deseas eliminar la factura "${id}"${clienteTexto}? Esta acción no se puede deshacer.`,
            tipo: 'peligro',
            textoConfirmar: 'Sí, eliminar'
          }
        })
        .afterClosed()
    );

    if (confirmado === true) {
      this.facturacionService.eliminarFactura(id);
      this.facturacionService.mensajeNotificacion.set(`Factura "${id}" eliminada correctamente.`);
      setTimeout(() => this.facturacionService.mensajeNotificacion.set(''), 4000);
      this.notificaciones.open(
        `Factura "${id}" eliminada correctamente.`,
        'Cerrar',
        { duration: 4000, horizontalPosition: 'center', verticalPosition: 'bottom' }
      );
    }
  }
}

// Alias de compatibilidad
export { ModuloFacturacionComponent as FacturacionComponent };
