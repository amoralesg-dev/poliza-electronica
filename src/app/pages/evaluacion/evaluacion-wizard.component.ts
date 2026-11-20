import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PageHeaderComponent, PageContentComponent, Toast } from '@rassini/rassini-ui';
import { EvaluacionApiService } from '../../core/services/evaluacion-api.service';
import { AuthTokenService } from '../../core/services/auth-token.service';
import {
  CentroCostoModel,
  PartidaPresupuestalModel,
  ProveedorPotencialModel,
  RequisicionDetalleModel
} from '../../core/models/evaluacion.models';

@Component({
  selector: 'app-evaluacion-wizard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    TableModule,
    PageHeaderComponent,
    PageContentComponent
  ],
  template: `
    <app-page-header
      [title]="detalle() ? ('Evaluación de Proveedores — ' + detalle()!.requisicion.folio) : 'Nueva Evaluación de Proveedores'"
      subtitle="Proceso corporativo BPMN 2.0 oficial (Master Proveedores.pdf): Requisición, Extracción IA, Matriz Comparativa, Presupuesto y Autorizaciones"
      icon="pi pi-check-square">
      <div headerActions style="display:flex; gap:0.5rem;">
        <p-button label="Volver al listado" icon="pi pi-arrow-left" severity="secondary" (onClick)="volver()"></p-button>
        @if (detalle()) {
          <p-button label="Descargar Justificación PDF" icon="pi pi-file-pdf" severity="help" (onClick)="descargarPdf()"></p-button>
        }
      </div>
    </app-page-header>

    <app-page-content>
      <!-- BARRA DE PROGRESO DE ETAPAS DEL DIAGRAMA OFICIAL -->
      <div class="pe-card" style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center; justify-content:space-between;">
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="step-btn" [class.active]="activeTab() === 1" (click)="activeTab.set(1)">
            1. Necesidad, Alcance, Requisición y Contrato
          </button>
          <button type="button" class="step-btn" [class.active]="activeTab() === 2" [disabled]="!detalle() || detalle()!.requisicion.existeContrato" (click)="activeTab.set(2)">
            2. Proveedores, Cotizaciones (OpenAI) y Excepción
          </button>
          <button type="button" class="step-btn" [class.active]="activeTab() === 3" [disabled]="!detalle() || detalle()!.requisicion.existeContrato" (click)="activeTab.set(3)">
            3. Evaluación Técnica y Matriz Comparativa
          </button>
          <button type="button" class="step-btn" [class.active]="activeTab() === 4" [disabled]="!detalle()" (click)="activeTab.set(4)">
            4. Selección o Creación de Partida de PPTO
          </button>
          <button type="button" class="step-btn" [class.active]="activeTab() === 5" [disabled]="!detalle()" (click)="activeTab.set(5)">
            5. Autorizaciones BPMN y Formato PDF
          </button>
        </div>
        @if (detalle()) {
          <div>
            <span class="pe-badge badge-info">Etapa: {{ detalle()!.requisicion.etapaActual }}</span>
          </div>
        }
      </div>

      <!-- PASO 1: IDENTIFICA NECESIDAD, DEFINE ALCANCE, CREA REQUISICIÓN Y ¿EXISTE CONTRATO? -->
      @if (activeTab() === 1) {
        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">
            1. Identifica Necesidad → Define Alcance → Crea Requisición → Crea Registro en CC → ¿Existe Contrato?
          </h3>
          <form [formGroup]="reqForm" (ngSubmit)="guardarRequisicion()">
            <div class="pe-grid-2">
              <div class="pe-field">
                <label>Título de la Necesidad *</label>
                <input type="text" formControlName="tituloNecesidad" placeholder="Ej. Solución Integral SD-WAN Rassini CATO" />
              </div>
              <div class="pe-field">
                <label>Centro de Costos Asignado al Usuario *</label>
                <select formControlName="centroCostoClave">
                  @for (cc of centrosCosto(); track cc.clave) {
                    <option [value]="cc.clave">{{ cc.clave }} — {{ cc.nombre }} (Resp: {{ cc.responsableUsername }})</option>
                  }
                </select>
              </div>
            </div>

            <div class="pe-grid-2">
              <div class="pe-field">
                <label>Identifica Necesidad (Descripción detallada) *</label>
                <textarea rows="3" formControlName="descripcionNecesidad" placeholder="Describa la necesidad operativa o tecnológica..."></textarea>
              </div>
              <div class="pe-field">
                <label>Define Alcance (Especificaciones técnicas y entregables) *</label>
                <textarea rows="3" formControlName="alcanceTecnico" placeholder="Especifique el alcance, sitios, niveles de servicio y entregables..."></textarea>
              </div>
            </div>

            <div class="pe-grid-4">
              <div class="pe-field">
                <label>Moneda *</label>
                <select formControlName="moneda">
                  <option value="USD">USD — Dólares Americanos</option>
                  <option value="MXN">MXN — Pesos Mexicanos</option>
                </select>
              </div>
              <div class="pe-field">
                <label>Monto Estimado *</label>
                <input type="number" step="0.01" formControlName="montoEstimado" />
              </div>
              <div class="pe-field">
                <label>Compuerta BPMN: ¿Existe Contrato Vigente?</label>
                <select formControlName="existeContrato">
                  <option [ngValue]="false">No — Iniciar Cotizaciones y Evaluación de Proveedores</option>
                  <option [ngValue]="true">Yes — Extraer Información de Contrato Vigente</option>
                </select>
              </div>
            </div>

            @if (reqForm.value.existeContrato) {
              <div class="pe-card" style="background:#f8fafc; border-left:4px solid #0284c7;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
                  <h4 style="margin:0; color:#0369a1;">Extrae información de Contrato (Precio, Condiciones Comerciales, Días Crédito, Monto IVA)</h4>
                  <div style="display:flex; gap:0.5rem;">
                    <select [(ngModel)]="selectedSamplePdf" [ngModelOptions]="{standalone: true}" style="padding:0.4rem; border-radius:4px;">
                      @for (s of ejemplosPdf(); track s) {
                        <option [value]="s">{{ s }}</option>
                      }
                    </select>
                    <p-button type="button" size="small" icon="pi pi-bolt" label="Extraer Contrato con OpenAI" (onClick)="extraerContratoDeEjemplo()"></p-button>
                  </div>
                </div>
                <div class="pe-grid-4">
                  <div class="pe-field">
                    <label>No. Contrato</label>
                    <input type="text" formControlName="contratoNumero" placeholder="CTR-2026-001" />
                  </div>
                  <div class="pe-field">
                    <label>Proveedor del Contrato</label>
                    <input type="text" formControlName="contratoProveedorNombre" />
                  </div>
                  <div class="pe-field">
                    <label>RFC Proveedor</label>
                    <input type="text" formControlName="contratoRfc" />
                  </div>
                  <div class="pe-field">
                    <label>Precio sin IVA</label>
                    <input type="number" step="0.01" formControlName="contratoPrecio" />
                  </div>
                  <div class="pe-field">
                    <label>Monto IVA</label>
                    <input type="number" step="0.01" formControlName="contratoMontoIva" />
                  </div>
                  <div class="pe-field">
                    <label>Días Crédito</label>
                    <input type="number" formControlName="contratoDiasCredito" />
                  </div>
                </div>
                <div class="pe-field">
                  <label>Condiciones Comerciales</label>
                  <input type="text" formControlName="contratoCondicionesComerciales" />
                </div>
              </div>
            }

            @if (!detalle()) {
              <div style="display:flex; justify-content:flex-end; margin-top:1rem;">
                <p-button type="submit" icon="pi pi-play" label="Crear Requisición e Iniciar Proceso en ms-workflow" [disabled]="reqForm.invalid"></p-button>
              </div>
            }
          </form>
        </div>
      }

      <!-- PASO 2: PROVEEDORES POTENCIALES, CARGA COTIZACIONES (OPENAI) Y EXCEPCIÓN (< 3 COTIZACIONES) -->
      @if (activeTab() === 2 && detalle()) {
        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">
            2. Identifica Proveedores Potenciales → Solicita Cotizaciones → Carga Cotizaciones → Extrae información con OpenAI
          </h3>

          <div class="pe-card" style="background:#f8fafc;">
            <h4 style="margin-top:0;">Extracción Automática de Cotización PDF (OpenAI / Documentos Reales Rassini)</h4>
            <div style="display:flex; gap:0.75rem; flex-wrap:wrap; align-items:center; margin-bottom:1rem;">
              <select [(ngModel)]="selectedSamplePdf" style="padding:0.5rem; border-radius:6px; border:1px solid #cbd5e1; min-width:340px;">
                @for (s of ejemplosPdf(); track s) {
                  <option [value]="s">{{ s }}</option>
                }
              </select>
              <p-button type="button" icon="pi pi-bolt" label="Extraer Datos de PDF Seleccionado (IA)" (onClick)="extraerCotizacionDeEjemplo()"></p-button>
              <span style="color:#64748b;">o subir archivo PDF local:</span>
              <input type="file" accept=".pdf" (change)="onFileSelected($event)" />
            </div>

            <div class="pe-grid-4">
              <div class="pe-field">
                <label>Proveedor *</label>
                <input type="text" [(ngModel)]="nuevaCot.proveedorNombre" />
              </div>
              <div class="pe-field">
                <label>RFC *</label>
                <input type="text" [(ngModel)]="nuevaCot.rfc" />
              </div>
              <div class="pe-field">
                <label>Moneda</label>
                <input type="text" [(ngModel)]="nuevaCot.moneda" />
              </div>
              <div class="pe-field">
                <label>Precio (Subtotal) *</label>
                <input type="number" step="0.01" [(ngModel)]="nuevaCot.precio" />
              </div>
              <div class="pe-field">
                <label>Monto IVA *</label>
                <input type="number" step="0.01" [(ngModel)]="nuevaCot.montoIva" />
              </div>
              <div class="pe-field">
                <label>Días Crédito *</label>
                <input type="number" [(ngModel)]="nuevaCot.diasCredito" />
              </div>
              <div class="pe-field">
                <label>Tiempo de Entrega *</label>
                <input type="text" [(ngModel)]="nuevaCot.tiempoEntrega" />
              </div>
              <div class="pe-field">
                <label>Cumplimiento Fiscal y Legal *</label>
                <input type="text" [(ngModel)]="nuevaCot.cumplimientoFiscalLegal" />
              </div>
            </div>
            <div class="pe-field">
              <label>Condiciones Comerciales *</label>
              <input type="text" [(ngModel)]="nuevaCot.condicionesComerciales" />
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <p-button type="button" icon="pi pi-plus" label="Agregar Cotización a la Requisición" (onClick)="registrarCotizacion()"></p-button>
            </div>
          </div>

          <h4>Cotizaciones Cargadas ({{ detalle()!.cotizaciones.length }}) — Compuerta BPMN: ¿Existen 3 cotizaciones?</h4>
          <p-table [value]="detalle()!.cotizaciones" dataKey="id">
            <ng-template #header>
              <tr>
                <th>Proveedor</th>
                <th>RFC</th>
                <th>Archivo</th>
                <th>Precio</th>
                <th>Monto IVA</th>
                <th>Días Crédito</th>
                <th>Tiempo Entrega</th>
                <th>Cumplimiento Fiscal/Legal</th>
              </tr>
            </ng-template>
            <ng-template #body let-c>
              <tr>
                <td><strong>{{ c.proveedorNombre }}</strong></td>
                <td><code>{{ c.rfc }}</code></td>
                <td>{{ c.archivoNombre || 'Manual' }}</td>
                <td><span>$</span>{{ c.precio | number:'1.2-2' }} {{ c.moneda }}</td>
                <td><span>$</span>{{ c.montoIva | number:'1.2-2' }}</td>
                <td>{{ c.diasCredito }} días</td>
                <td>{{ c.tiempoEntrega }}</td>
                <td>{{ c.cumplimientoFiscalLegal }}</td>
              </tr>
            </ng-template>
          </p-table>

          @if (detalle()!.cotizaciones.length > 0 && detalle()!.cotizaciones.length < 3) {
            <div class="pe-card" style="margin-top:1rem; background:#fffbeb; border-left:4px solid #f59e0b;">
              <h4 style="margin-top:0; color:#b45309;">
                <i class="pi pi-exclamation-triangle"></i> Compuerta "¿Existen 3 cotizaciones?" = NO ({{ detalle()!.cotizaciones.length }} de 3) — Genera Justificación Excepción
              </h4>
              <div class="pe-field">
                <label>Justificación de Excepción por menos de 3 cotizaciones *</label>
                <textarea rows="2" [(ngModel)]="justificacionExcepcionTexto" placeholder="Explique el motivo técnico/comercial por el cual se evalúan menos de 3 cotizaciones..."></textarea>
              </div>
              <p-button type="button" severity="warn" icon="pi pi-check" label="Guardar Justificación de Excepción y Continuar a Evaluación Técnica" (onClick)="guardarExcepcion()"></p-button>
            </div>
          }

          @if (detalle()!.cotizaciones.length >= 3) {
            <div style="display:flex; justify-content:flex-end; margin-top:1rem;">
              <p-button type="button" icon="pi pi-arrow-right" label="Existen 3+ Cotizaciones: Ir a Evaluación Técnica" (onClick)="activeTab.set(3)"></p-button>
            </div>
          }
        </div>
      }

      <!-- PASO 3: COMPLETA DATOS TÉCNICOS Y GENERA MATRIZ COMPARATIVA -->
      @if (activeTab() === 3 && detalle()) {
        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">
            3. Completa Datos (Calidad Técnica, Capacidad Operativa, Experiencia, Garantía) → Genera Matriz Comparativa
          </h3>
          <p-table [value]="detalle()!.cotizaciones" dataKey="id">
            <ng-template #header>
              <tr>
                <th>Proveedor</th>
                <th>Precio ({{ detalle()!.requisicion.moneda }})</th>
                <th>Calidad Técnica (1-100)</th>
                <th>Capacidad Operativa (1-100)</th>
                <th>Experiencia (1-100)</th>
                <th>Garantía</th>
                <th>Puntaje Económico</th>
                <th>Puntaje Técnico</th>
                <th>Puntaje Total</th>
                <th>Resultado</th>
              </tr>
            </ng-template>
            <ng-template #body let-c>
              <tr [style.background]="c.seleccionada ? '#f0fdf4' : 'transparent'">
                <td><strong>{{ c.proveedorNombre }}</strong></td>
                <td><span>$</span>{{ c.precio | number:'1.2-2' }}</td>
                <td><input type="number" min="1" max="100" [(ngModel)]="c.calidadTecnica" style="width:75px;" /></td>
                <td><input type="number" min="1" max="100" [(ngModel)]="c.capacidadOperativa" style="width:75px;" /></td>
                <td><input type="number" min="1" max="100" [(ngModel)]="c.experiencia" style="width:75px;" /></td>
                <td><input type="text" [(ngModel)]="c.garantia" style="width:180px;" placeholder="Ej. 36 meses 7x24" /></td>
                <td>{{ c.puntajeEconomico ?? '—' }}</td>
                <td>{{ c.puntajeTecnico ?? '—' }}</td>
                <td><strong>{{ c.puntajeTotal ?? '—' }}</strong></td>
                <td>
                  @if (c.seleccionada) {
                    <span class="pe-badge badge-success">MEJOR EVALUADO</span>
                  } @else {
                    <span>—</span>
                  }
                </td>
              </tr>
            </ng-template>
          </p-table>

          <div style="display:flex; justify-content:flex-end; margin-top:1rem; gap:0.5rem;">
            <p-button type="button" icon="pi pi-calculator" label="Generar Matriz Comparativa y Continuar a Presupuesto" (onClick)="generarMatriz()"></p-button>
          </div>
        </div>
      }

      <!-- PASO 4: SELECCIONA O CREA PARTIDA DE PPTO Y VALIDA SUFICIENCIA PRESUPUESTAL -->
      @if (activeTab() === 4 && detalle()) {
        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">
            4. Selecciona o Crea Partida de PPTO → Compuerta BPMN: ¿Excede o NO existe PPTO?
          </h3>
          <p style="margin-top:0; color:#475569;">
            Proveedor evaluado: <strong>{{ detalle()!.requisicion.proveedorSeleccionadoNombre || detalle()!.requisicion.contratoProveedorNombre }}</strong>
            | Monto requerido: <strong><span>$</span>{{ (detalle()!.requisicion.montoEvaluado || detalle()!.requisicion.montoEstimado) | number:'1.2-2' }} {{ detalle()!.requisicion.moneda }}</strong>
          </p>

          <div class="pe-grid-2">
            <div class="pe-field">
              <label>Modalidad de Partida Presupuestal</label>
              <select [(ngModel)]="crearNuevaPartida">
                <option [ngValue]="false">Seleccionar Partida Presupuestal Existente del CC {{ detalle()!.requisicion.centroCostoClave }}</option>
                <option [ngValue]="true">Crear Nueva Partida Presupuestal (Activa Excepción / Autorización Especial)</option>
              </select>
            </div>

            @if (!crearNuevaPartida) {
              <div class="pe-field">
                <label>Partida Presupuestal del Centro de Costos *</label>
                <select [(ngModel)]="selectedPartidaId">
                  @for (p of partidasCC(); track p.id) {
                    <option [ngValue]="p.id">
                      {{ p.clavePartida }} — {{ p.nombrePartida }} (Disponible: <span>$</span>{{ p.montoDisponible | number:'1.2-2' }} {{ p.moneda }})
                    </option>
                  }
                </select>
              </div>
            }
          </div>

          @if (crearNuevaPartida) {
            <div class="pe-grid-2">
              <div class="pe-field">
                <label>Nombre de la Nueva Partida Presupuestal *</label>
                <input type="text" [(ngModel)]="nuevaPartidaNombre" placeholder="Ej. Partida Extraordinaria Renovación Tecnológica" />
              </div>
              <div class="pe-field">
                <label>Monto Solicitado para la Partida *</label>
                <input type="number" step="0.01" [(ngModel)]="nuevaPartidaMonto" />
              </div>
            </div>
          }

          <div class="pe-field">
            <label>Justificación de Selección de Proveedor y Presupuesto *</label>
            <textarea rows="2" [(ngModel)]="justificacionSeleccionTexto" placeholder="Justifique la selección del proveedor y la asignación presupuestal..."></textarea>
          </div>

          <div style="display:flex; justify-content:flex-end;">
            <p-button type="button" icon="pi pi-check-circle" label="Validar Presupuesto y Enviar a Cadena de Autorización" (onClick)="confirmarPresupuesto()"></p-button>
          </div>
        </div>
      }

      <!-- PASO 5: CADENA DE AUTORIZACIONES BPMN Y DESCARGA DE FORMATO PDF -->
      @if (activeTab() === 5 && detalle()) {
        <div class="pe-card">
          <h3 style="margin-top:0; color:#0f2c59;">
            5. Cadena de Autorizaciones BPMN (Autorización Especial → Jefe CC → Contraloría → Dirección) y Formato PDF
          </h3>

          <div class="pe-grid-2" style="margin-bottom:1rem;">
            <div class="pe-card" style="background:#f8fafc; margin-bottom:0;">
              <h4 style="margin-top:0;">Estado Actual de la Instancia BPMN</h4>
              <p><strong>Folio:</strong> {{ detalle()!.requisicion.folio }}</p>
              <p><strong>Process Instance ID (Flowable):</strong> <code>{{ detalle()!.requisicion.processInstanceId || 'En cola Outbox' }}</code></p>
              <p><strong>Etapa Actual:</strong> <span class="pe-badge badge-info">{{ detalle()!.requisicion.etapaActual }}</span></p>
              <p><strong>¿Excede o NO existe PPTO?:</strong>
                <span class="pe-badge" [ngClass]="detalle()!.requisicion.excedeONoExistePpto ? 'badge-danger' : 'badge-success'">
                  {{ detalle()!.requisicion.excedeONoExistePpto ? 'SÍ (Requiere Autorización Especial)' : 'NO (Flujo Estándar)' }}
                </span>
              </p>
              <p><strong>Estatus Global:</strong>
                <span class="pe-badge" [ngClass]="detalle()!.requisicion.estatusGlobal === 'APROBADA' ? 'badge-success' : 'badge-warning'">
                  {{ detalle()!.requisicion.estatusGlobal }}
                </span>
              </p>
            </div>

            <div class="pe-card" style="background:#f8fafc; margin-bottom:0;">
              <h4 style="margin-top:0;">Ejecutar Acción en el Nivel Actual ({{ authService.fullName() }})</h4>
              @if (detalle()!.requisicion.estatusGlobal !== 'APROBADA') {
                <div class="pe-field">
                  <label>Comentario de Autorización / Rechazo (Obligatorio en Rechazo)</label>
                  <textarea rows="2" [(ngModel)]="comentarioAutorizacion" placeholder="Ingrese observaciones de revisión o dictamen..."></textarea>
                </div>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                  <p-button type="button" severity="success" icon="pi pi-check" label="Aprobar Nivel Actual (Yes)" (onClick)="ejecutarDecision('APPROVE')"></p-button>
                  <p-button type="button" severity="danger" icon="pi pi-times" label="Rechazar / Devolver (No)" (onClick)="ejecutarDecision('REJECT')"></p-button>
                </div>
              } @else {
                <div style="padding:1rem; background:#dcfce7; color:#166534; border-radius:8px;">
                  <strong><i class="pi pi-verified"></i> Evaluación de Proveedores Completada y Autorizada.</strong>
                  <p style="margin:0.5rem 0;">El Formato Oficial de Justificación de Proveedor (PDF) ha sido generado.</p>
                  <p-button type="button" severity="help" icon="pi pi-file-pdf" label="Descargar Formato Justificación de Proveedor (PDF)" (onClick)="descargarPdf()"></p-button>
                </div>
              }
            </div>
          </div>

          <h4>Bitácora de Actividades y Sellos de Autorización</h4>
          <p-table [value]="detalle()!.bitacoraAprobaciones" dataKey="id">
            <ng-template #header>
              <tr>
                <th>Fecha / Hora</th>
                <th>Etapa / Nivel BPMN</th>
                <th>Acción</th>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Comentario</th>
              </tr>
            </ng-template>
            <ng-template #body let-b>
              <tr>
                <td>{{ b.createdAt | date:'yyyy-MM-dd HH:mm:ss' }}</td>
                <td><code>{{ b.nivelAutorizacion }}</code></td>
                <td><span class="pe-badge badge-info">{{ b.accion }}</span></td>
                <td><strong>{{ b.usuarioUsername }}</strong></td>
                <td>{{ b.rolUsuario }}</td>
                <td>{{ b.comentario }}</td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      }
    </app-page-content>
  `,
  styles: [`
    .step-btn {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #334155;
      padding: 0.5rem 0.85rem;
      border-radius: 6px;
      font-weight: 600;
      font-size: 0.82rem;
      cursor: pointer;
      &.active {
        background: #0f2c59;
        color: #ffffff;
        border-color: #0f2c59;
      }
      &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    }
  `]
})
export class EvaluacionWizardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(EvaluacionApiService);
  readonly authService = inject(AuthTokenService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);

  readonly activeTab = signal<number>(1);
  readonly centrosCosto = signal<CentroCostoModel[]>([]);
  readonly partidasCC = signal<PartidaPresupuestalModel[]>([]);
  readonly proveedores = signal<ProveedorPotencialModel[]>([]);
  readonly ejemplosPdf = signal<string[]>([]);
  readonly detalle = signal<RequisicionDetalleModel | null>(null);

  selectedSamplePdf = '040926 - Solcomp - Propuesta Final SDWAN Rassini CATO  V3.pdf';

  readonly reqForm = this.fb.group({
    tituloNecesidad: ['Renovación Integral SD-WAN Rassini CATO', Validators.required],
    centroCostoClave: ['9079', Validators.required],
    descripcionNecesidad: ['Requerimiento de enlaces seguros SD-WAN SASE y soporte 7x24 para plantas de Rassini', Validators.required],
    alcanceTecnico: ['Sitios Plymouth, Bypasa, Eagle Pass, Piedras Negras, Xalostoc, Flint y Frenos por 36 meses', Validators.required],
    moneda: ['USD', Validators.required],
    montoEstimado: [500000, Validators.required],
    existeContrato: [false],
    contratoNumero: [''],
    contratoProveedorNombre: [''],
    contratoRfc: [''],
    contratoPrecio: [null as number | null],
    contratoMontoIva: [null as number | null],
    contratoDiasCredito: [30],
    contratoCondicionesComerciales: ['']
  });

  nuevaCot = {
    proveedorNombre: '',
    rfc: '',
    archivoNombre: '',
    moneda: 'USD',
    precio: 0,
    montoIva: 0,
    diasCredito: 30,
    tiempoEntrega: '',
    cumplimientoFiscalLegal: '',
    condicionesComerciales: ''
  };

  justificacionExcepcionTexto = '';
  crearNuevaPartida = false;
  selectedPartidaId: number | null = null;
  nuevaPartidaNombre = '';
  nuevaPartidaMonto = 0;
  justificacionSeleccionTexto = 'Proveedor con el mayor puntaje técnico-económico en la matriz comparativa.';
  comentarioAutorizacion = '';

  ngOnInit(): void {
    this.api.getCentrosCosto().subscribe(list => this.centrosCosto.set(list ?? []));
    this.api.getProveedoresPotenciales().subscribe(list => this.proveedores.set(list ?? []));
    this.api.getEjemplosPdf().subscribe(list => {
      this.ejemplosPdf.set(list ?? []);
      if (list && list.length > 0) {
        this.selectedSamplePdf = list[0];
      }
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.cargarDetalle(Number(idParam));
    }
  }

  cargarDetalle(id: number): void {
    this.api.obtenerDetalleRequisicion(id).subscribe({
      next: det => {
        this.detalle.set(det);
        this.cargarPartidasDeCC(det.requisicion.centroCostoClave);
        const etapa = det.requisicion.etapaActual;
        if (etapa.includes('COTIZACIONES') || etapa.includes('EXCEPCION')) {
          this.activeTab.set(2);
        } else if (etapa.includes('COMPLETA_DATOS')) {
          this.activeTab.set(3);
        } else if (etapa.includes('PARTIDA_PPTO')) {
          this.activeTab.set(4);
        } else if (etapa.includes('AUTORIZACION') || etapa.includes('FORMATO')) {
          this.activeTab.set(5);
        }
      }
    });
  }

  cargarPartidasDeCC(cc: string): void {
    this.api.getPartidasPresupuestales(cc).subscribe(list => {
      this.partidasCC.set(list ?? []);
      if (list && list.length > 0 && !this.selectedPartidaId) {
        this.selectedPartidaId = list[0].id;
      }
    });
  }

  guardarRequisicion(): void {
    if (this.reqForm.invalid) return;
    this.api.crearRequisicion(this.reqForm.value).subscribe({
      next: det => {
        this.detalle.set(det);
        this.cargarPartidasDeCC(det.requisicion.centroCostoClave);
        this.toast.success('Requisición Creada', `Folio ${det.requisicion.folio} registrado y vinculado a ms-workflow`);
        this.activeTab.set(det.requisicion.existeContrato ? 4 : 2);
      },
      error: err => this.toast.error('Error', err?.error?.message || 'No se pudo crear la requisición')
    });
  }

  extraerContratoDeEjemplo(): void {
    this.api.extraerDesdeEjemploReal(this.selectedSamplePdf, 'CONTRATO').subscribe({
      next: ext => {
        this.reqForm.patchValue({
          contratoNumero: 'CTR-2026-089',
          contratoProveedorNombre: ext.proveedorNombre,
          contratoRfc: ext.rfc,
          contratoPrecio: ext.precio,
          contratoMontoIva: ext.montoIva,
          contratoDiasCredito: ext.diasCredito,
          contratoCondicionesComerciales: ext.condicionesComerciales
        });
        this.toast.success('Extracción IA Completada', `Datos de contrato extraídos de ${ext.archivoNombre}`);
      }
    });
  }

  extraerCotizacionDeEjemplo(): void {
    this.api.extraerDesdeEjemploReal(this.selectedSamplePdf, 'COTIZACION').subscribe({
      next: ext => {
        this.nuevaCot = {
          proveedorNombre: ext.proveedorNombre,
          rfc: ext.rfc,
          archivoNombre: ext.archivoNombre,
          moneda: ext.moneda,
          precio: ext.precio,
          montoIva: ext.montoIva,
          diasCredito: ext.diasCredito,
          tiempoEntrega: ext.tiempoEntrega,
          cumplimientoFiscalLegal: ext.cumplimientoFiscalLegal,
          condicionesComerciales: ext.condicionesComerciales
        };
        this.toast.success('Extracción OpenAI Completada', `Proveedor: ${ext.proveedorNombre} ($${ext.precio} ${ext.moneda})`);
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.api.extraerDesdeArchivoPdf(file, 'COTIZACION').subscribe({
      next: ext => {
        this.nuevaCot = {
          proveedorNombre: ext.proveedorNombre,
          rfc: ext.rfc,
          archivoNombre: ext.archivoNombre,
          moneda: ext.moneda,
          precio: ext.precio,
          montoIva: ext.montoIva,
          diasCredito: ext.diasCredito,
          tiempoEntrega: ext.tiempoEntrega,
          cumplimientoFiscalLegal: ext.cumplimientoFiscalLegal,
          condicionesComerciales: ext.condicionesComerciales
        };
        this.toast.success('PDF Procesado', `Datos extraídos de ${file.name}`);
      }
    });
  }

  registrarCotizacion(): void {
    const det = this.detalle();
    if (!det) return;
    this.api.agregarCotizacion(det.requisicion.id, this.nuevaCot).subscribe({
      next: updated => {
        this.detalle.set(updated);
        this.toast.success('Cotización Agregada', `Total cotizaciones cargadas: ${updated.cotizaciones.length}`);
      },
      error: err => this.toast.error('Error', err?.error?.message || 'Verifique todos los campos de la cotización')
    });
  }

  guardarExcepcion(): void {
    const det = this.detalle();
    if (!det) return;
    this.api.registrarJustificacionExcepcion(det.requisicion.id, this.justificacionExcepcionTexto).subscribe({
      next: updated => {
        this.detalle.set(updated);
        this.toast.success('Excepción Registrada', 'Justificación de excepción (<3 cotizaciones) guardada');
        this.activeTab.set(3);
      },
      error: err => this.toast.error('Error', err?.error?.message || 'La justificación de excepción es obligatoria')
    });
  }

  generarMatriz(): void {
    const det = this.detalle();
    if (!det) return;
    const payload = det.cotizaciones.map(c => ({
      cotizacionId: c.id,
      calidadTecnica: c.calidadTecnica ?? 90,
      capacidadOperativa: c.capacidadOperativa ?? 90,
      experiencia: c.experiencia ?? 90,
      garantia: c.garantia || '12 meses de garantía total'
    }));
    this.api.completarDatosYGenerarMatriz(det.requisicion.id, payload).subscribe({
      next: updated => {
        this.detalle.set(updated);
        this.toast.success('Matriz Comparativa Generada', `Proveedor seleccionado: ${updated.requisicion.proveedorSeleccionadoNombre}`);
        this.activeTab.set(4);
      },
      error: err => this.toast.error('Error', err?.error?.message || 'Error al generar matriz comparativa')
    });
  }

  confirmarPresupuesto(): void {
    const det = this.detalle();
    if (!det) return;
    this.api.seleccionarPartidaPresupuestal(det.requisicion.id, {
      partidaPresupuestalId: this.selectedPartidaId,
      crearNuevaPartida: this.crearNuevaPartida,
      nuevaPartidaNombre: this.nuevaPartidaNombre,
      nuevaPartidaMontoAsignado: this.nuevaPartidaMonto,
      cotizacionSeleccionadaId: det.requisicion.cotizacionSeleccionadaId,
      justificacionSeleccion: this.justificacionSeleccionTexto
    }).subscribe({
      next: updated => {
        this.detalle.set(updated);
        this.toast.success('Presupuesto Validado', `Siguiente etapa BPMN: ${updated.requisicion.etapaActual}`);
        this.activeTab.set(5);
      },
      error: err => this.toast.error('Error', err?.error?.message || 'Error al asignar partida presupuestal')
    });
  }

  ejecutarDecision(action: 'APPROVE' | 'REJECT'): void {
    const det = this.detalle();
    if (!det) return;
    this.api.ejecutarAutorizacion(det.requisicion.id, action, this.comentarioAutorizacion).subscribe({
      next: updated => {
        this.detalle.set(updated);
        this.comentarioAutorizacion = '';
        this.toast.success('Decisión Registrada', `Estado actual: ${updated.requisicion.etapaActual}`);
      },
      error: err => this.toast.error('Validación', err?.error?.message || 'Error al procesar autorización')
    });
  }

  descargarPdf(): void {
    const det = this.detalle();
    if (!det) return;
    this.api.descargarJustificacionPdf(det.requisicion.id).subscribe({
      next: blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Justificacion_Proveedor_${det.requisicion.folio}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    });
  }

  volver(): void {
    this.router.navigateByUrl('/dashboard');
  }
}
