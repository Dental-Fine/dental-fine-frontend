import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { EmailQueueService } from '../../services/emailQueueService';
import {
  Stethoscope, User, Calendar as CalendarIcon,
  Clock, CheckCircle2, ChevronRight,
  ShieldCheck, ArrowRight, Loader2, AlertCircle, ClipboardList, Pill
} from 'lucide-react';

export const AgendarCita = () => {
  const navigate = useNavigate();
  const [paso, setPaso] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  // Estructura de datos alineada a lo que espera el Backend (incluye Pre-triaje clínico)
  const [datos, setDatos] = useState({
    servicioId: '',
    servicioNombre: '',
    dentistaId: '',
    dentistaNombre: '',
    fecha: '',
    hora: '',
    motivoConsulta: 'Revisión de rutina',
    signosSintomas: '',
    tiempoEvolucion: '',
    medicamentosTomados: '',
    ayudoMedicamento: null
  });

  // Estados para los catálogos dinámicos desde el Backend
  const [servicios, setServicios] = useState([]);
  const [dentistas, setDentistas] = useState([]);

  // Cargar catálogos al montar el componente
  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [resServicios, resDentistas] = await Promise.all([
          api.get('/servicios'),
          api.get('/dentistas')
        ]);
        setServicios(resServicios.data);
        setDentistas(resDentistas.data);
      } catch (err) {
        console.error("Error al cargar catálogos:", err);
        setError('No se pudieron cargar los datos iniciales de la clínica. Verifica la conexión.');
      }
    };
    cargarCatalogos();
  }, []);

  // Estado para guardar las horas que devuelve el Backend
  const [horasDisponibles, setHorasDisponibles] = useState([]);

  const siguiente = () => setPaso(paso + 1);
  const atras = () => {
    setPaso(paso - 1);
    setError('');
  };

  // --- FUNCIÓN QUE LLAMA AL BACKEND PARA HORARIOS (PASO 2) ---
  const buscarHorarios = async (fechaSeleccionada) => {
    if (!datos.dentistaId || !fechaSeleccionada) return;

    try {
      setCargando(true);
      setError('');
      const respuesta = await api.get('/citas/disponibilidad', {
        params: {
          dentistaId: datos.dentistaId,
          fecha: fechaSeleccionada
        }
      });
      const horariosLibres = respuesta.data.filter(h => h.disponible);
      setHorasDisponibles(horariosLibres);
    } catch (err) {
      setError('Error al consultar horarios. Intenta de nuevo.');
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const handleFechaChange = (e) => {
    const nuevaFecha = e.target.value;
    setDatos({ ...datos, fecha: nuevaFecha, hora: '' });
    buscarHorarios(nuevaFecha);
  };

  // --- FUNCIÓN QUE GUARDA EN EL BACKEND (PASO 5) ---
  const finalizarCita = async () => {
    try {
      setCargando(true);
      setError('');

      const usuarioLogueado = JSON.parse(localStorage.getItem('usuario_dental_fine')) || { id: 1 };
      const fechaHoraISO = `${datos.fecha}T${datos.hora}:00`;

      const payload = {
        pacienteId: 1,
        dentistaId: parseInt(datos.dentistaId),
        fechaHoraInicio: fechaHoraISO,
        fechaHoraFin: `${datos.fecha}T${String(parseInt(datos.hora.split(':')[0]) + 1).padStart(2, '0')}:00:00`,
        motivoConsulta: datos.motivoConsulta || null,
        signosSintomas: datos.signosSintomas.trim() || null,
        tiempoEvolucion: datos.tiempoEvolucion.trim() || null,
        medicamentosTomados: datos.medicamentosTomados.trim() || null,
        ayudoMedicamento: datos.ayudoMedicamento
      };

      const respuesta = await api.post('/citas/agendar', payload);
      const idCitaCreada = respuesta?.data?.idCita;

      EmailQueueService.enviarConfirmacionCita(
        usuarioLogueado?.correo || 'paciente@dentalfine.com',
        usuarioLogueado?.nombre || 'Paciente Dental Fine',
        datos.dentistaNombre ? `Dr(a). ${datos.dentistaNombre}` : 'Especialista Dental Fine',
        `${datos.fecha} a las ${datos.hora} hrs`,
        {
          plantillaId: 'CONFIRMACION_CITA',
          servicio: datos.servicioNombre || 'Cita Programada',
          folio: `#DF-${idCitaCreada || Math.floor(100 + Math.random() * 900)}`,
          notas: datos.signosSintomas
            ? `Motivo: ${datos.motivoConsulta} - ${datos.signosSintomas}`
            : `Motivo: ${datos.motivoConsulta}`,
          abrirGmail: false
        }
      );

      setPaso(6);
    } catch (err) {
      setError(err.response?.data?.message || 'Hubo un error al confirmar la cita.');
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-[32px] shadow-xl border border-slate-100 overflow-hidden transition-all duration-500 mt-8">

      {/* Barra de Progreso (Visible hasta paso 5) */}
      {paso <= 5 && (
        <div className="bg-primary p-8 text-white">
          <h2 className="text-2xl font-black mb-4">Nueva Cita</h2>
          <div className="flex items-center gap-2 sm:gap-3">
            {[1, 2, 3, 4, 5].map((num) => (
              <div key={num} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all ${paso >= num ? 'bg-white text-primary' : 'bg-white/20 text-white/60'}`}>
                  {num}
                </div>
                {num < 5 && <div className={`w-6 sm:w-8 h-1 transition-all ${paso > num ? 'bg-white' : 'bg-white/20'}`}></div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="p-8 sm:p-10">

        {error && paso !== 1 && (
          <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 animate-in fade-in">
            <AlertCircle size={20} />
            <span className="font-bold text-sm">{error}</span>
          </div>
        )}

        {/* PASO 1: SERVICIO */}
        {paso === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h3 className="text-lg font-black text-dark mb-6 flex items-center gap-2">
              <Stethoscope className="text-primary" /> ¿Qué tratamiento necesitas?
            </h3>
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => { setDatos({ ...datos, servicioId: '', servicioNombre: 'Valoración / Por definir en consulta' }); siguiente(); }}
                className={`p-4 text-left border rounded-2xl font-bold transition-all flex justify-between items-center group cursor-pointer ${datos.servicioNombre === 'Valoración / Por definir en consulta' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-indigo-200 bg-indigo-50/50 text-indigo-800 hover:border-indigo-500 hover:bg-indigo-50'}`}
              >
                <div>
                  <span className="block">No sé qué tratamiento necesito (Valoración)</span>
                  <span className="text-xs font-medium text-slate-500">El odontólogo definirá el tratamiento durante tu consulta.</span>
                </div>
                <ChevronRight size={18} className="text-indigo-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-1 shrink-0" />
              </button>
              {servicios.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setDatos({ ...datos, servicioId: s.id, servicioNombre: s.nombre }); siguiente(); }}
                  className={`p-4 text-left border rounded-2xl font-bold transition-all flex justify-between items-center group cursor-pointer ${datos.servicioId === s.id ? 'border-primary bg-primary/5 text-primary' : 'border-slate-200 text-slate-700 hover:border-primary hover:bg-primary/5'}`}
                >
                  {s.nombre}
                  <ChevronRight size={18} className="text-slate-300 group-hover:text-primary transition-transform group-hover:translate-x-1" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PASO 2: ESPECIALISTA Y FECHA */}
        {paso === 2 && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
            <h3 className="text-lg font-black text-dark flex items-center gap-2">
              <User className="text-primary" /> Elige tu especialista y fecha
            </h3>
            <div className="space-y-4">
              <select
                value={datos.dentistaId}
                onChange={(e) => {
                  const dentistaSel = dentistas.find(d => d.id === parseInt(e.target.value));
                  setDatos({ ...datos, dentistaId: e.target.value, dentistaNombre: dentistaSel?.nombre || '', fecha: '', hora: '' });
                  setHorasDisponibles([]);
                }}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:border-primary"
              >
                <option value="">Selecciona Dentista</option>
                {dentistas.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </select>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={datos.fecha}
                onChange={handleFechaChange}
                disabled={!datos.dentistaId}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:border-primary disabled:opacity-50"
              />
            </div>
            <div className="flex gap-3 pt-6">
              <button onClick={atras} className="flex-1 py-4 border border-slate-200 rounded-2xl font-black text-slate-500 cursor-pointer">Atrás</button>
              <button onClick={siguiente} disabled={!datos.fecha || horasDisponibles.length === 0} className="flex-1 py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 disabled:opacity-50 cursor-pointer">Siguiente</button>
            </div>
          </div>
        )}

        {/* PASO 3: HORARIOS */}
        {paso === 3 && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-500">
            <h3 className="text-lg font-black text-dark mb-6 flex items-center gap-2">
              <Clock className="text-primary" /> Horario disponible
            </h3>

            {cargando ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" size={32} /></div>
            ) : horasDisponibles.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {horasDisponibles.map(h => (
                  <button
                    key={h.horaInicio}
                    onClick={() => setDatos({ ...datos, hora: h.horaInicio })}
                    className={`p-4 border rounded-2xl font-bold transition-all ${datos.hora === h.horaInicio ? 'bg-primary text-white border-primary' : 'border-slate-200 text-dark hover:border-primary cursor-pointer'}`}
                  >
                    {h.horaInicio} hrs
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-slate-50 p-6 rounded-2xl text-center border border-slate-200">
                <p className="font-bold text-slate-500">No hay horarios libres para esta fecha.</p>
              </div>
            )}

            <div className="flex gap-3 pt-10">
              <button onClick={atras} className="flex-1 py-4 border border-slate-200 rounded-2xl font-black text-slate-500 cursor-pointer">Atrás</button>
              <button onClick={siguiente} disabled={!datos.hora} className="flex-1 py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 disabled:opacity-50 cursor-pointer">Continuar</button>
            </div>
          </div>
        )}

        {/* PASO 4: PRE-TRIAJE CLÍNICO (MOTIVO, SÍNTOMAS Y MEDICACIÓN PREVIA) */}
        {paso === 4 && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-5">
            <div>
              <h3 className="text-lg font-black text-dark flex items-center gap-2">
                <ClipboardList className="text-primary" /> Cuéntale brevemente a tu dentista
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Esta información ayuda al especialista a prepararse antes de tu llegada.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                ¿Cuál es el motivo principal de tu consulta?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {['Revisión de rutina', 'Dolor o molestia', 'Seguimiento'].map((opcion) => (
                  <button
                    key={opcion}
                    type="button"
                    onClick={() => setDatos({ ...datos, motivoConsulta: opcion })}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      datos.motivoConsulta === opcion
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {opcion}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="signosSintomas" className="block text-xs font-bold text-slate-700 mb-1.5">
                Signos y síntomas (opcional)
              </label>
              <textarea
                id="signosSintomas"
                rows={2}
                value={datos.signosSintomas}
                onChange={(e) => setDatos({ ...datos, signosSintomas: e.target.value })}
                placeholder="Ej. Dolor punzante en muela superior derecha al tomar cosas frías, inflamación en encía..."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:border-primary resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tiempoEvolucion" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tiempo de evolución
                </label>
                <input
                  id="tiempoEvolucion"
                  type="text"
                  value={datos.tiempoEvolucion}
                  onChange={(e) => setDatos({ ...datos, tiempoEvolucion: e.target.value })}
                  placeholder="Ej. Hace 3 días, 2 semanas..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label htmlFor="medicamentosTomados" className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Pill size={13} className="text-indigo-600" /> ¿Tomaste algún medicamento?
                </label>
                <input
                  id="medicamentosTomados"
                  type="text"
                  value={datos.medicamentosTomados}
                  onChange={(e) => setDatos({ ...datos, medicamentosTomados: e.target.value })}
                  placeholder="Ej. Ibuprofeno 400mg, remedio casero..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            {datos.medicamentosTomados.trim().length > 0 && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-700">
                  ¿El medicamento te ayudó a controlar la molestia?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDatos({ ...datos, ayudoMedicamento: true })}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                      datos.ayudoMedicamento === true
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Sí ayudó
                  </button>
                  <button
                    type="button"
                    onClick={() => setDatos({ ...datos, ayudoMedicamento: false })}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                      datos.ayudoMedicamento === false
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    No ayudó
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <button onClick={atras} className="flex-1 py-4 border border-slate-200 rounded-2xl font-black text-slate-500 cursor-pointer">Atrás</button>
              <button onClick={siguiente} className="flex-1 py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 cursor-pointer">Revisar Cita</button>
            </div>
          </div>
        )}

        {/* PASO 5: CONFIRMACIÓN */}
        {paso === 5 && (
          <div className="animate-in fade-in zoom-in-95 duration-500 space-y-6">
            <div className="text-center mb-4">
              <div className="inline-flex p-3 bg-primary/10 text-primary rounded-full mb-2">
                <ShieldCheck size={32} />
              </div>
              <h3 className="text-2xl font-black text-dark">Confirma tu selección</h3>
              <p className="text-slate-500 text-sm">Verifica que los datos sean correctos antes de agendar.</p>
            </div>

            <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-primary shadow-sm">
                  <Stethoscope size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tratamiento</p>
                  <p className="font-bold text-dark">{datos.servicioNombre}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-primary shadow-sm">
                  <User size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Especialista</p>
                  <p className="font-bold text-dark">{datos.dentistaNombre}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-3">
                  <CalendarIcon className="text-slate-400" size={18} />
                  <span className="font-bold text-sm text-slate-700">{datos.fecha}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="text-slate-400" size={18} />
                  <span className="font-bold text-sm text-slate-700">{datos.hora} hrs</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-1 text-xs text-slate-600">
                <p><strong className="text-slate-800">Motivo:</strong> {datos.motivoConsulta}</p>
                {datos.signosSintomas && <p><strong className="text-slate-800">Síntomas:</strong> {datos.signosSintomas}</p>}
                {datos.tiempoEvolucion && <p><strong className="text-slate-800">Evolución:</strong> {datos.tiempoEvolucion}</p>}
                {datos.medicamentosTomados && (
                  <p>
                    <strong className="text-slate-800">Medicación previa:</strong> {datos.medicamentosTomados}
                    {datos.ayudoMedicamento === true && ' (Sí ayudó)'}
                    {datos.ayudoMedicamento === false && ' (No ayudó)'}
                  </p>
                )}
              </div>
            </div>

            <button
              disabled={cargando}
              onClick={finalizarCita}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-4 rounded-2xl font-black shadow-xl shadow-green-100 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50"
            >
              {cargando ? <Loader2 className="animate-spin" size={20} /> : <><CheckCircle2 size={20} /> Confirmar y Agendar</>}
            </button>
            <button onClick={atras} disabled={cargando} className="w-full text-slate-400 font-bold text-sm hover:text-dark cursor-pointer disabled:opacity-50">Corregir datos</button>
          </div>
        )}

        {/* PASO 6: ÉXITO */}
        {paso === 6 && (
          <div className="text-center animate-in zoom-in-90 duration-700 py-10">
            <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <CheckCircle2 size={48} />
            </div>
            <h3 className="text-3xl font-black text-dark mb-2">¡Cita Agendada!</h3>
            <p className="text-slate-500 mb-8 max-w-xs mx-auto">Tu cita y tus síntomas previos han sido enviados al especialista.</p>

            <button
              onClick={() => navigate('/paciente/citas')}
              className="bg-primary text-white px-8 py-4 rounded-2xl font-black shadow-lg shadow-primary/30 flex items-center justify-center gap-2 mx-auto hover:scale-105 transition-all cursor-pointer"
            >
              Ir a Mis Citas <ArrowRight size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
