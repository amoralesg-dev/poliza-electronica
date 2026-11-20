export interface CentroCostoModel {
  id: number;
  clave: string;
  nombre: string;
  empresaClave: string;
  responsableUsername: string;
  codigoQad?: string;
}

export interface PartidaPresupuestalModel {
  id: number;
  clavePartida: string;
  nombrePartida: string;
  centroCostoClave: string;
  anioFiscal: number;
  moneda: string;
  montoAsignado: number;
  montoComprometido: number;
  montoEjercido: number;
  montoDisponible: number;
  creadaEnEvaluacion: boolean;
}

export interface ProveedorPotencialModel {
  id: number;
  codigoProveedor: string;
  razonSocial: string;
  rfc: string;
  contactoNombre?: string;
  email?: string;
  telefono?: string;
  categoria?: string;
  existeEnGraphite: boolean;
}

export interface CotizacionProveedorModel {
  id?: number;
  requisicionId?: number;
  proveedorId?: number;
  proveedorNombre: string;
  rfc: string;
  archivoNombre?: string;
  moneda: string;
  precio: number;
  montoIva: number;
  totalConIva?: number;
  tiempoEntrega: string;
  condicionesComerciales: string;
  diasCredito: number;
  cumplimientoFiscalLegal: string;
  fuenteExtraccion?: string;
  calidadTecnica?: number;
  capacidadOperativa?: number;
  experiencia?: number;
  garantia?: string;
  puntajeEconomico?: number;
  puntajeTecnico?: number;
  puntajeTotal?: number;
  seleccionada?: boolean;
  observaciones?: string;
}

export interface BitacoraAprobacionModel {
  id: number;
  requisicionId: number;
  nivelAutorizacion: string;
  accion: string;
  usuarioUsername: string;
  rolUsuario?: string;
  comentario?: string;
  createdAt: string;
}

export interface RequisicionEvaluacionModel {
  id: number;
  folio: string;
  solicitanteUsername: string;
  centroCostoClave: string;
  registroCcCreado: boolean;
  tituloNecesidad: string;
  descripcionNecesidad: string;
  alcanceTecnico?: string;
  moneda: string;
  montoEstimado?: number;
  existeContrato: boolean;
  contratoNumero?: string;
  contratoProveedorNombre?: string;
  contratoRfc?: string;
  contratoPrecio?: number;
  contratoMontoIva?: number;
  contratoDiasCredito?: number;
  contratoCondicionesComerciales?: string;
  existenTresCotizaciones: boolean;
  justificacionExcepcion?: string;
  cotizacionSeleccionadaId?: number;
  proveedorSeleccionadoNombre?: string;
  montoEvaluado?: number;
  partidaPresupuestalId?: number;
  partidaPresupuestalClave?: string;
  excedeONoExistePpto: boolean;
  justificacionSeleccion?: string;
  formatoJustificacionGenerado: boolean;
  etapaActual: string;
  estatusGlobal: string;
  processInstanceId?: string;
  workflowSyncStatus: string;
  createdAt: string;
}

export interface RequisicionDetalleModel {
  requisicion: RequisicionEvaluacionModel;
  cotizaciones: CotizacionProveedorModel[];
  partidaPresupuestal?: PartidaPresupuestalModel;
  bitacoraAprobaciones: BitacoraAprobacionModel[];
  workflowInstance?: any;
  pendingOutboxEvents: number;
}

export interface PerfilCorporativoModel {
  username: string;
  fullName: string;
  role: string;
  costCenterCode: string;
  lane: string;
}
