/* ==========================================================================
   ARCHIVO: src/app/components/acerca-de/acerca-de.component.ts
   FUNCIÓN: Página pública /acerca-de con los datos del proyecto (sin modales).
   ========================================================================== */

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProyectoInfoService } from '../../services/proyecto-info.service';

@Component({
  selector: 'app-acerca-de',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './acerca-de.component.html'
})
export class AcercaDeComponent {
  readonly proyectoInfo = inject(ProyectoInfoService);
}
