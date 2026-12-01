import React from 'react';
import {
  X, Calendar, Clock, User, Stethoscope,
  MapPin, Download, Map, AlertTriangle, CheckCircle2,
  ClipboardList, Info, Hash
} from 'lucide-react';

export const DetalleCitaModal = ({ cita, isOpen, onClose, onCancelar }) => {

  if (!isOpen || !cita) return null;
  const fechaCita = new Date(cita?.fechaOriginal);
  const fechaActual = new Date();
  const estadoUpper = (cita?.estado || '').toUpperCase();

  const esCancelable =
    estadoUpper !== 'ATENDIDA' &&
    estadoUpper !== 'COMPLETADA' &&
    estadoUpper !== 'CANCELADA' &&
    fechaCita > fechaActual;

  const badgeEstado = () => {
    if (estadoUpper === 'PENDIENTE') {
      return { cls: 'bg-amber-100 text-amber-800 border border-amber-200', icon: <Clock size={15} /> };
    }
    if (estadoUpper === 'CANCELADA') {
      return { cls: 'bg-red-100 text-red-700 border border-red-200', icon: <X size={15} /> };
    }
    return { cls: 'bg-emerald-100 text-emerald-700 border border-emerald-200', icon: <CheckCircle2 size={15} /> };
  };

  const estiloEstado = badgeEstado();

  const tienePreTriaje = Boolean(
    cita.motivoConsulta || cita.signosSintomas || cita.tiempoEvolucion || cita.medicamentosTomados
  );

  const abrirMapa = () => {
    const query = encodeURIComponent(`${cita.clinica || 'Clínica Dental Fine'} ${cita.ubicacion || 'Uriangato Guanajuato'}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener,noreferrer');
  };

  const descargarRecordatorio = () => {
    const ventana = window.open('', '_blank', 'width=680,height=620');
    if (!ventana) return;
    ventana.document.write(`
      <html>
        <head>
          <title>Recordatorio de Cita #DF-${cita.id} - Dental Fine</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #1e293b; line-height: 1.6; }
            .header { border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 20px; }
            h1 { color: #312e81; font-size: 22px; margin: 4px 0; }
            .meta { font-size: 13px; color: #475569; }
            .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
            .warn { background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 14px; color: #92400e; font-size: 13px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="meta">Dental Fine • Comprobante de Cita (Folio #DF-${cita.id})</div>
            <h1>${cita.servicio}</h1>
          </div>
          <div class="box">
            <p><strong>Fecha:</strong> ${cita.fecha} &nbsp;|&nbsp; <strong>Hora:</strong> ${cita.hora} hrs (Duración aprox. 1 hora)</p>
            <p><strong>Especialista:</strong> ${cita.doctor}</p>
            <p><strong>Clínica:</strong> ${cita.clinica} — ${cita.ubicacion}</p>
            <p><strong>Estado:</strong> ${cita.estado}</p>
          </div>
          ${tienePreTriaje ? `
            <div class="box">
              <p><strong>Información que registraste:</strong></p>
              ${cita.motivoConsulta ? `<p>Motivo: ${cita.motivoConsulta}</p>` : ''}
              ${cita.signosSintomas ? `<p>Síntomas: ${cita.signosSintomas}</p>` : ''}
              ${cita.tiempoEvolucion ? `<p>Evolución: ${cita.tiempoEvolucion}</p>` : ''}
              ${cita.medicamentosTomados ? `<p>Medicación previa: ${cita.medicamentosTomados}</p>` : ''}
            </div>
          ` : ''}
          <div class="warn">
            <strong>Recomendaciones previas:</strong> ${cita.notas}
          </div>
        </body>
      </html>
    `);
    ventana.document.close();
    ventana.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">

      {/* CONTENEDOR DEL MODAL */}
      <div className="bg-white w-full max-w-2xl max-h-[92vh] rounded-[32px] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">

        {/* HEADER */}
        <div className="bg-primary p-7 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-6 right-6 p-2 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
          >
            <X size={24} />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="bg-white/20 p-2 rounded-lg backdrop-blur-md">
              <Stethoscope size={18} />
            </div>
            <span className="text-xs font-black uppercase tracking-[0.18em] opacity-85">Detalles de Consulta</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
              <Hash size={11} /> Folio DF-{cita.id}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black leading-tight">{cita.servicio}</h2>

          <div className="flex flex-wrap gap-3 mt-5">
            <div className="bg-white/15 px-3.5 py-2 rounded-xl backdrop-blur-md flex items-center gap-2 border border-white/10">
              <Calendar size={15} />
              <span className="text-xs font-bold">{cita.fecha}</span>
            </div>
            <div className="bg-white/15 px-3.5 py-2 rounded-xl backdrop-blur-md flex items-center gap-2 border border-white/10">
              <Clock size={15} />
              <span className="text-xs font-bold">{cita.hora} hrs • Duración aprox. 60 min</span>
            </div>
          </div>
        </div>

        {/* CONTENIDO DEL DETALLE */}
        <div className="p-7 overflow-y-auto space-y-6">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* COLUMNA 1: Especialista y Estado */}
            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Especialista Asignado</label>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <User size={22} />
                  </div>
                  <div>
                    <p className="font-black text-dark leading-none">{cita.doctor}</p>
                    <p className="text-xs text-slate-500 mt-1">Odontología General</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Estado de la Cita</label>
                <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-black text-xs ${estiloEstado.cls}`}>
                  {estiloEstado.icon}
                  {cita.estado}
                </div>
                {cita.fechaCreacion && (
                  <p className="text-[11px] text-slate-400 mt-2">
                    Agendada el {cita.fechaCreacion}
                  </p>
                )}
              </div>
            </div>

            {/* COLUMNA 2: Ubicación e Instrucciones */}
            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ubicación de la Clínica</label>
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-dark flex items-center gap-2">
                    <MapPin size={16} className="text-primary shrink-0" /> {cita?.clinica || 'Clínica Dental Fine'}
                  </p>
                  <p className="text-xs text-slate-500 pl-6 leading-relaxed">
                    {cita?.ubicacion || 'Uriangato, Guanajuato'}
                  </p>
                  <button
                    type="button"
                    onClick={abrirMapa}
                    className="text-xs font-black text-primary pl-6 flex items-center gap-1 hover:underline cursor-pointer pt-0.5"
                  >
                    <Map size={14} /> Ver en Google Maps
                  </button>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <div className="flex items-center gap-2 text-amber-800 mb-1.5">
                  <AlertTriangle size={15} />
                  <span className="text-[10px] font-black uppercase tracking-wider">Preparación y Recomendaciones</span>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed font-medium">
                  {cita.notas || 'Llega 10 minutos antes de tu cita y realiza tu cepillado habitual.'}
                </p>
              </div>
            </div>
          </div>

          {/* RESUMEN DE LO QUE REPORTÓ EL PACIENTE AL AGENDAR */}
          {tienePreTriaje && (
            <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl space-y-1.5">
              <div className="flex items-center gap-2 text-indigo-700 mb-1">
                <ClipboardList size={15} />
                <span className="text-[10px] font-black uppercase tracking-wider">Información que compartiste al agendar</span>
              </div>
              {cita.motivoConsulta && (
                <p className="text-xs text-slate-700"><strong>Motivo:</strong> {cita.motivoConsulta}</p>
              )}
              {cita.signosSintomas && (
                <p className="text-xs text-slate-700"><strong>Síntomas reportados:</strong> {cita.signosSintomas}</p>
              )}
              {cita.tiempoEvolucion && (
                <p className="text-xs text-slate-700"><strong>Tiempo de evolución:</strong> {cita.tiempoEvolucion}</p>
              )}
              {cita.medicamentosTomados && (
                <p className="text-xs text-slate-700">
                  <strong>Medicación previa:</strong> {cita.medicamentosTomados}
                  {cita.ayudoMedicamento === true && ' (Reportaste mejoría)'}
                  {cita.ayudoMedicamento === false && ' (Sin mejoría)'}
                </p>
              )}
            </div>
          )}

          {/* POLÍTICA DE CANCELACIÓN */}
          <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
            <Info size={14} className="text-slate-400 shrink-0 mt-0.5" />
            <span>
              <strong>Política de cambios:</strong> Si necesitas cancelar o reagendar tu consulta, te pedimos realizarlo con al menos 24 horas de anticipación. El tratamiento definitivo se confirmará durante tu valoración clínica.
            </span>
          </div>
        </div>

        {/* FOOTER: Acciones Finales */}
        <div className="px-7 py-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-3 shrink-0">
          <button
            type="button"
            onClick={descargarRecordatorio}
            className="flex-1 bg-white border border-slate-200 text-slate-700 py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Download size={16} /> Descargar Recordatorio
          </button>

          {esCancelable && (
            <button
              type="button"
              onClick={() => onCancelar(cita.id)}
              className="flex-1 bg-red-50 text-red-600 border border-red-100 py-3 rounded-2xl font-black text-xs sm:text-sm hover:bg-red-100 hover:text-red-700 transition-all cursor-pointer flex justify-center items-center gap-2"
            >
              <X size={16} /> Cancelar Cita
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-primary text-white py-3 rounded-2xl font-black text-xs sm:text-sm shadow-lg shadow-primary/20 hover:bg-secondary transition-all cursor-pointer"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
};
