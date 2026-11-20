import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { PageHeaderComponent, PageContentComponent } from '@rassini/rassini-ui';
import { EvaluacionApiService } from '../../core/services/evaluacion-api.service';
import { CentroCostoModel, PartidaPresupuestalModel, ProveedorPotencialModel } from '../../core/models/evaluacion.models';

@Component({
  selector: 'app-presupuesto-catalogos',
  standalone: true,
  imports: [CommonModule, TableModule, PageHeaderComponent, PageContentComponent],
  template: `
    <app-page-header
      title="Visualización Presupuestal y Catálogos Corporativos"
      subtitle="Control de disponibilidad por Centro de Costos, Partidas Presupuestales y Proveedores Potenciales"
      icon="pi pi-wallet">
    </app-page-header>

    <app-page-content>
      <div class="pe-card">
        <h3 style="margin-top:0; color:#0f2c59;">Partidas Presupuestales por Centro de Costos</h3>
        <p-table [value]="partidas()" dataKey="id">
          <ng-template #header>
            <tr>
              <th>Clave Partida</th>
              <th>Nombre Partida</th>
              <th>CC</th>
              <th>Año</th>
              <th>Moneda</th>
              <th>Monto Asignado</th>
              <th>Comprometido</th>
              <th>Ejercido</th>
              <th>Disponible</th>
              <th>Origen</th>
            </tr>
          </ng-template>
          <ng-template #body let-p>
            <tr>
              <td><strong>{{ p.clavePartida }}</strong></td>
              <td>{{ p.nombrePartida }}</td>
              <td><code>{{ p.centroCostoClave }}</code></td>
              <td>{{ p.anioFiscal }}</td>
              <td>{{ p.moneda }}</td>
              <td><span>$</span>{{ p.montoAsignado | number:'1.2-2' }}</td>
              <td><span>$</span>{{ p.montoComprometido | number:'1.2-2' }}</td>
              <td><span>$</span>{{ p.montoEjercido | number:'1.2-2' }}</td>
              <td><strong><span>$</span>{{ p.montoDisponible | number:'1.2-2' }}</strong></td>
              <td>
                <span class="pe-badge" [ngClass]="p.creadaEnEvaluacion ? 'badge-warning' : 'badge-success'">
                  {{ p.creadaEnEvaluacion ? 'Creada en Evaluación' : 'Presupuesto Anual QAD' }}
                </span>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <div class="pe-grid-2">
        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">Centros de Costos Activos</h3>
          <p-table [value]="centrosCosto()" dataKey="id">
            <ng-template #header>
              <tr>
                <th>Clave</th>
                <th>Nombre</th>
                <th>Empresa</th>
                <th>Jefe CC</th>
              </tr>
            </ng-template>
            <ng-template #body let-c>
              <tr>
                <td><code>{{ c.clave }}</code></td>
                <td>{{ c.nombre }}</td>
                <td>{{ c.empresaClave }}</td>
                <td>{{ c.responsableUsername }}</td>
              </tr>
            </ng-template>
          </p-table>
        </div>

        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">Proveedores Potenciales Registrados</h3>
          <p-table [value]="proveedores()" dataKey="id">
            <ng-template #header>
              <tr>
                <th>Código</th>
                <th>Razón Social</th>
                <th>RFC</th>
                <th>En Graphite</th>
              </tr>
            </ng-template>
            <ng-template #body let-pr>
              <tr>
                <td><code>{{ pr.codigoProveedor }}</code></td>
                <td>{{ pr.razonSocial }}</td>
                <td><code>{{ pr.rfc }}</code></td>
                <td>
                  <span class="pe-badge" [ngClass]="pr.existeEnGraphite ? 'badge-success' : 'badge-warning'">
                    {{ pr.existeEnGraphite ? 'Sí' : 'Pendiente Alta' }}
                  </span>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      </div>
    </app-page-content>
  `
})
export class PresupuestoCatalogosComponent implements OnInit {
  private readonly api = inject(EvaluacionApiService);

  readonly partidas = signal<PartidaPresupuestalModel[]>([]);
  readonly centrosCosto = signal<CentroCostoModel[]>([]);
  readonly proveedores = signal<ProveedorPotencialModel[]>([]);

  ngOnInit(): void {
    this.api.getPartidasPresupuestales().subscribe(list => this.partidas.set(list ?? []));
    this.api.getCentrosCosto().subscribe(list => this.centrosCosto.set(list ?? []));
    this.api.getProveedoresPotenciales().subscribe(list => this.proveedores.set(list ?? []));
  }
}
