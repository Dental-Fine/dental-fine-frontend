import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Activity, Calendar, Heart, AlertCircle, ClipboardList,
  Loader2, X, Plus, Settings, ShieldAlert, PhoneCall, AlertTriangle,
  MapPin, Shield, ChevronDown, ChevronUp, HeartPulse
} from 'lucide-react';
import { ApiService } from '../../services/api.js';
import { DICCIONARIO_DIENTES } from '../../components/ui/OdontogramaAnatomico';
import ModalConfiguracionExpediente from '../../components/Modales/ModalConfiguracionExpediente.jsx';

// Catálogo oficial de claves odontológicas (Referencia IMSS / OMS)
const CLAVES_ODONTOGRAMA = [
  { id: 'caries', codigo: '1', label: 'Cariado', color: 'bg-red-500 border-red-600 text-white', dot: 'bg-red-500' },
  { id: 'obturado_cariado', codigo: '2', label: 'Obturado y Cariado', color: 'bg-orange-500 border-orange-600 text-white', dot: 'bg-orange-500' },
  { id: 'resin', codigo: '3', label: 'Obturado / Resina', color: 'bg-blue-500 border-blue-600 text-white', dot: 'bg-blue-500' },
  { id: 'ausente_caries', codigo: '4', label: 'Ausente (Caries)', color: 'bg-slate-900 border-slate-950 text-white', dot: 'bg-slate-900' },
  { id: 'ausente_otra', codigo: '5', label: 'Ausente (Otra razón)', color: 'bg-slate-500 border-slate-600 text-white', dot: 'bg-slate-500' },
  { id: 'sellador', codigo: '6', label: 'Sellador', color: 'bg-emerald-500 border-emerald-600 text-white', dot: 'bg-emerald-500' },
  { id: 'protesis', codigo: '7', label: 'Prótesis / Corona', color: 'bg-amber-400 border-amber-500 text-slate-900', dot: 'bg-amber-400' },
  { id: 'no_erupcionado', codigo: '8', label: 'No Erupcionado', color: 'bg-purple-400 border-purple-500 text-white', dot: 'bg-purple-400' },
  { id: 'excluido', codigo: '9', label: 'Excluido', color: 'bg-slate-300 border-slate-400 text-slate-700', dot: 'bg-slate-300' },
  { id: 'sano', codigo: '0', label: 'Sano (Borrar)', color: 'bg-white border-slate-300 text-slate-700', dot: 'bg-white border border-slate-400' }
];

const DIAGNOSTICOS_CIE10_FRECUENTES = [
  'K02.1 - Caries de la dentina',
  'K02.0 - Caries limitada al esmalte',
  'K02.2 - Caries del cemento',
  'K04.0 - Pulpitis',
  'K04.6 - Absceso periapical con fístula',
  'K04.7 - Absceso periapical sin fístula',
  'K05.0 - Gingivitis aguda',
  'K05.3 - Periodontitis crónica',
  'K03.6 - Depósitos (acreciones) en los dientes',
  'K08.3 - Raíz dental retenida',
  'K01.1 - Dientes impactados / incluidos',
  'Z01.2 - Examen odontológico general'
];

const PROCEDIMIENTOS_ODONTOLOGICOS_FRECUENTES = [
  'Obturación con Resina',
  'Profilaxis / Limpieza Dental',
  'Sellador de Fosetas y Fisuras',
  'Aplicación Tópica de Flúor',
  'Detección de Placa Dentobacteriana',
  'Valoración y Diagnóstico',
  'Endodoncia (Tratamiento de Conductos)',
  'Extracción Simple',
  'Extracción Quirúrgica',
  'Colocación de Corona / Prótesis',
  'Ajuste de Ortodoncia',
  'Curetaje / Raspado Periodontal'
];

function calcularEdadTexto(fechaNacimiento) {
  if (!fechaNacimiento) return null;
  const nac = new Date(fechaNacimiento + 'T00:00:00');
  if (Number.isNaN(nac.getTime())) return null;
  const hoy = new Date();
  let anios = hoy.getFullYear() - nac.getFullYear();
  let meses = hoy.getMonth() - nac.getMonth();
  if (meses < 0 || (meses === 0 && hoy.getDate() < nac.getDate())) {
    anios--;
    meses += 12;
  }
  return anios >= 0 ? `${anios} años ${meses} meses` : null;
}

// --- COMPONENTE INTERNO: Diente Esquemático de 5 Caras (Adulto e Infantil FDI) ---
function DienteEsquematico({ numero, condiciones = {}, onCaraClick, compacto = false }) {
  const info = DICCIONARIO_DIENTES[numero] || { nombre: `Temp. ${numero}`, nombreCompleto: `Pieza Temporal ${numero}` };

  const obtenerEstiloCara = (condicion) => {
    if (!condicion || condicion === 'sano') return 'bg-white hover:bg-slate-100';
    if (condicion === 'resina') return 'bg-blue-500 border-blue-600 z-10';
    const found = CLAVES_ODONTOGRAMA.find(c => c.id === condicion);
    return found ? `${found.color} z-10` : 'bg-white hover:bg-slate-100';
  };

  const caras = [
    { id: 'arriba', label: 'Vestibular', clip: 'polygon(0% 0%, 100% 0%, 75% 25%, 25% 25%)' },
    { id: 'derecha', label: 'Distal', clip: 'polygon(100% 0%, 100% 100%, 75% 75%, 75% 25%)' },
    { id: 'abajo', label: 'Lingual/Palatina', clip: 'polygon(25% 75%, 75% 75%, 100% 100%, 0% 100%)' },
    { id: 'izquierda', label: 'Mesial', clip: 'polygon(0% 0%, 25% 25%, 25% 75%, 0% 100%)' },
    { id: 'centro', label: 'Oclusal/Incisal', clip: 'polygon(25% 25%, 75% 25%, 75% 75%, 25% 75%)' }
  ];

  const condicionesDiente = condiciones[numero] || condiciones[String(numero)] || {};

  return (
    <div
      className={`flex flex-col items-center gap-0.5 bg-white ${compacto ? 'p-0.5' : 'p-1'} rounded-xl border border-slate-100 shadow-sm hover:border-indigo-300 transition-colors`}
      title={`${info.nombreCompleto} (Pieza ${numero})`}
    >
      <span className="text-[9px] font-bold text-slate-500 font-mono leading-none">
        {numero}
      </span>
      <div className={`relative ${compacto ? 'w-9 h-9' : 'w-10 h-10'} border-2 border-slate-300 bg-slate-200 rounded-md overflow-hidden`}>
        {caras.map((cara) => {
          const estadoCara = condicionesDiente[cara.id];
          return (
            <button
              key={cara.id}
              type="button"
              onClick={() => onCaraClick(numero, cara.id)}
              style={{ clipPath: cara.clip }}
              className={`absolute inset-0 border border-slate-300/40 transition-colors duration-150 cursor-pointer ${obtenerEstiloCara(estadoCara)}`}
              title={`Pieza #${numero} (${info.nombre}) - Cara ${cara.label}${estadoCara ? `: ${estadoCara}` : ''}`}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function ExpedienteDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [paciente, setPaciente] = useState(null);
  const [expediente, setExpediente] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Control de ficha fija compacta/expandida
  const [mostrarDetallesContacto, setMostrarDetallesContacto] = useState(false);

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Estado del Odontograma (IMSS Mixto + Herramienta activa + Periodontal)
  const [odontograma, setOdontograma] = useState({});
  const [herramientaActiva, setHerramientaActiva] = useState('caries');
  const [vistaDenticion, setVistaDenticion] = useState('mixta'); // 'mixta' | 'permanente' | 'temporal'
  const [bolsaPeriodontal, setBolsaPeriodontal] = useState(false);
  const [gingivitis, setGingivitis] = useState(false);

  // Estado de Notas Clínicas de Evolución (con Signos Vitales y CIE-10)
  const [evoluciones, setEvoluciones] = useState([]);
  const [nuevaNota, setNuevaNota] = useState('');
  const [piezaDental, setPiezaDental] = useState('');
  const [procedimiento, setProcedimiento] = useState('');
  const [diagnosticoCie10, setDiagnosticoCie10] = useState('');
  const [ocasionServicio, setOcasionServicio] = useState('SUBSECUENTE');
  const [taSistolica, setTaSistolica] = useState('');
  const [taDiastolica, setTaDiastolica] = useState('');
  const [glucosa, setGlucosa] = useState('');
  const [frecuenciaCardiaca, setFrecuenciaCardiaca] = useState('');
  const [temperatura, setTemperatura] = useState('');
  const [fechaRegistro, setFechaRegistro] = useState(new Date().toISOString().split('T')[0]);
  const [guardandoNota, setGuardandoNota] = useState(false);

  useEffect(() => {
    cargarDatosDelExpediente();
  }, [id]);

  const cargarDatosDelExpediente = async () => {
    setCargando(true);
    setError('');
    try {
      const listado = await ApiService.obtenerPacientes();
      const encontrado = (listado || []).find(p => String(p.id || p.idPaciente) === String(id));

      if (encontrado) {
        setPaciente(encontrado);

        try {
          const expedienteReal = await ApiService.obtenerExpediente(id);

          encontrado.expedienteId = expedienteReal.id;
          encontrado.alergias = expedienteReal.alergias;
          encontrado.tipoSanguineo = expedienteReal.tipoSanguineo;
          encontrado.enfermedadesCronicas = expedienteReal.enfermedadesCronicas;

          setExpediente(expedienteReal);
          setEvoluciones(expedienteReal.evoluciones || []);

          const estadoInicial = expedienteReal.odontograma?.estadoDientes;
          setOdontograma(estadoInicial && typeof estadoInicial === 'object' ? estadoInicial : {});
          setBolsaPeriodontal(Boolean(expedienteReal.odontograma?.bolsaPeriodontal));
          setGingivitis(Boolean(expedienteReal.odontograma?.gingivitis));
        } catch {
          console.warn("El paciente no tiene un expediente inicializado en backend.");
          setExpediente(null);
          setEvoluciones([]);
          setOdontograma({});
        }
      } else {
        setError('No se localizó el expediente clínico solicitado en el servidor.');
      }
    } catch (err) {
      console.error("Error al cargar detalle del expediente:", err);
      setError('Falla de comunicación con la base de datos.');
    } finally {
      setCargando(false);
    }
  };

  const handleExpedienteActualizado = (expedienteActualizado, pacienteActualizado) => {
    setExpediente(expedienteActualizado);
    setPaciente(prev => ({
      ...prev,
      ...pacienteActualizado,
      alergias: expedienteActualizado?.alergias || prev?.alergias,
      tipoSanguineo: expedienteActualizado?.tipoSanguineo || prev?.tipoSanguineo,
      enfermedadesCronicas: expedienteActualizado?.enfermedadesCronicas || prev?.enfermedadesCronicas
    }));
  };

  const persistirOdontograma = async (nuevoEstado, nuevaBolsa = bolsaPeriodontal, nuevaGingivitis = gingivitis) => {
    if (paciente?.expedienteId) {
      try {
        await ApiService.actualizarOdontograma(paciente.expedienteId, nuevoEstado, {
          bolsaPeriodontal: nuevaBolsa,
          gingivitis: nuevaGingivitis
        });
      } catch (err) {
        console.error("No se pudo guardar el odontograma:", err);
      }
    }
  };

  const handleCaraClick = async (numeroDiente, caraId) => {
    const nuevoOdontograma = { ...odontograma };
    const claveDiente = String(numeroDiente);

    if (!nuevoOdontograma[claveDiente]) {
      nuevoOdontograma[claveDiente] = {};
    } else {
      nuevoOdontograma[claveDiente] = { ...nuevoOdontograma[claveDiente] };
    }

    const estadoActual = nuevoOdontograma[claveDiente][caraId];

    if (herramientaActiva === 'sano' || estadoActual === herramientaActiva) {
      delete nuevoOdontograma[claveDiente][caraId];
      if (Object.keys(nuevoOdontograma[claveDiente]).length === 0) {
        delete nuevoOdontograma[claveDiente];
      }
    } else {
      nuevoOdontograma[claveDiente][caraId] = herramientaActiva;
    }

    setOdontograma(nuevoOdontograma);
    await persistirOdontograma(nuevoOdontograma);
  };

  const handleTogglePeriodontal = async (campo, valor) => {
    const nuevaBolsa = campo === 'bolsaPeriodontal' ? valor : bolsaPeriodontal;
    const nuevaGingivitis = campo === 'gingivitis' ? valor : gingivitis;
    setBolsaPeriodontal(nuevaBolsa);
    setGingivitis(nuevaGingivitis);
    await persistirOdontograma(odontograma, nuevaBolsa, nuevaGingivitis);
  };

  const handleGuardarNota = async (e) => {
    e.preventDefault();
    if (!nuevaNota.trim()) return;

    if (!paciente?.expedienteId) {
      alert("El paciente no tiene un expediente válido para registrar notas.");
      return;
    }

    try {
      setGuardandoNota(true);

      let idCitaValida = null;
      try {
        const citasTodas = await ApiService.obtenerCitas();
        const idPacienteString = String(paciente.id || paciente.idPaciente);
        const citasDelPaciente = (citasTodas || []).filter(c => String(c.paciente?.id) === idPacienteString);
        if (citasDelPaciente.length > 0) {
          idCitaValida = citasDelPaciente[citasDelPaciente.length - 1].id;
        }
      } catch (errCitas) {
        console.warn("No se pudieron cargar citas para asociar:", errCitas);
      }

      const payloadEvolucion = {
        citaId: idCitaValida,
        notasClinicas: nuevaNota.trim(),
        piezaDental: piezaDental.trim() || null,
        procedimiento: procedimiento.trim() || null,
        diagnosticoCie10: diagnosticoCie10.trim() || null,
        ocasionServicio,
        taSistolica: taSistolica !== '' ? parseInt(taSistolica, 10) : null,
        taDiastolica: taDiastolica !== '' ? parseInt(taDiastolica, 10) : null,
        glucosa: glucosa !== '' ? parseInt(glucosa, 10) : null,
        frecuenciaCardiaca: frecuenciaCardiaca !== '' ? parseInt(frecuenciaCardiaca, 10) : null,
        temperatura: temperatura !== '' ? parseFloat(temperatura) : null,
        fechaRegistro: fechaRegistro || new Date().toISOString().split('T')[0]
      };

      const evolucionGuardada = await ApiService.agregarEvolucion(paciente.expedienteId, payloadEvolucion);
      setEvoluciones([evolucionGuardada, ...evoluciones]);
      setNuevaNota('');
      setPiezaDental('');
      setProcedimiento('');
      setDiagnosticoCie10('');
      setTaSistolica('');
      setTaDiastolica('');
      setGlucosa('');
      setFrecuenciaCardiaca('');
      setTemperatura('');
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error al guardar la nota", error);
      alert("Hubo un error al guardar la nota clínica en el servidor.");
    } finally {
      setGuardandoNota(false);
    }
  };

  if (cargando) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-screen bg-slate-50 text-indigo-600">
        <Loader2 className="animate-spin mb-2" size={40} />
        <p className="text-sm font-bold text-slate-500">Abriendo expediente clínico...</p>
      </div>
    );
  }

  if (error || !paciente) {
    return (
      <div className="flex-1 p-8 bg-slate-50 h-screen flex flex-col items-center justify-center text-center">
        <AlertCircle size={48} className="text-red-500 mb-4" />
        <h3 className="text-xl font-bold text-slate-900">Error de Apertura</h3>
        <p className="text-slate-500 text-sm max-w-sm mt-1">{error || 'El paciente no se encuentra registrado.'}</p>
        <button onClick={() => navigate('/admin/expedientes')} className="mt-6 bg-indigo-600 text-white font-bold py-2 px-6 rounded-xl text-sm shadow-md">
          Regresar a Expedientes
        </button>
      </div>
    );
  }

  // Cuadrantes FDI Permanentes (Adulto) y Temporales (Infantil)
  const permSupDer = [18, 17, 16, 15, 14, 13, 12, 11];
  const permSupIzq = [21, 22, 23, 24, 25, 26, 27, 28];
  const tempSupDer = [55, 54, 53, 52, 51];
  const tempSupIzq = [61, 62, 63, 64, 65];
  const tempInfDer = [85, 84, 83, 82, 81];
  const tempInfIzq = [71, 72, 73, 74, 75];
  const permInfDer = [48, 47, 46, 45, 44, 43, 42, 41];
  const permInfIzq = [31, 32, 33, 34, 35, 36, 37, 38];

  const edadTexto = calcularEdadTexto(paciente?.fechaNacimiento);

  const tieneAlertasCriticas = Boolean(
    expediente?.alergiaAnestesia ||
    expediente?.problemasCoagulacion ||
    expediente?.osteoporosisBifosfonatos ||
    expediente?.enfermedadesInfectocontagiosas ||
    expediente?.cardiopatias ||
    expediente?.hipertension ||
    expediente?.diabetes ||
    expediente?.alergiaLatex ||
    expediente?.embarazo ||
    expediente?.epilepsia ||
    expediente?.asmaEpoc ||
    expediente?.enfermedadRenalHepatica ||
    expediente?.trastornosTiroideos ||
    expediente?.fiebreReumatica ||
    expediente?.enfermedadesControladas === false
  );

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 font-sans">

      {/* ===================================================================== */}
      {/* ZONA SUPERIOR FIJA (STICKY): ENCABEZADO + FICHA CLÍNICA DEL PACIENTE  */}
      {/* Permanece visible siempre aunque el dentista haga scroll abajo        */}
      {/* ===================================================================== */}
      <div className="shrink-0 bg-white border-b border-slate-200 shadow-sm z-20 px-6 lg:px-8 py-4 space-y-3">

        {/* FILA 1: TÍTULO Y BOTONES */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin/expedientes')}
              className="p-2.5 bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Regresar a Expedientes"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  {paciente?.nombre} {paciente?.apellidos}
                </h1>
                {edadTexto && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                    {edadTexto}
                  </span>
                )}
                {paciente?.sexo && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold capitalize">
                    {paciente.sexo.toLowerCase()}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Expediente Clínico Integrado • Ficha fijada durante consulta
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMostrarDetallesContacto(prev => !prev)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition cursor-pointer"
            >
              {mostrarDetallesContacto ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {mostrarDetallesContacto ? 'Ocultar contacto' : 'Ver contacto'}
            </button>

            <button
              onClick={() => setIsConfigModalOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-600/20 transition-all active:scale-95 cursor-pointer"
            >
              <Settings size={15} />
              Configurar Expediente
            </button>
          </div>
        </div>

        {/* FILA 2: INDICADORES CLAVE SIEMPRE VISIBLES (FACTOR RH, ALERGIAS Y BANDERAS DE RIESGO) */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-50/70 border border-red-100">
            <Heart size={14} className="text-red-600 shrink-0" />
            <span className="text-[11px] font-bold text-slate-500">RH:</span>
            <span className="text-xs font-black text-slate-900">{expediente?.tipoSanguineo || paciente?.tipoSanguineo || 'O+'}</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-orange-50/70 border border-orange-100 max-w-xs">
            <AlertCircle size={14} className="text-orange-600 shrink-0" />
            <span className="text-[11px] font-bold text-slate-500">Alergias:</span>
            <span className="text-xs font-black text-slate-900 truncate" title={expediente?.alergias || 'Ninguna'}>
              {expediente?.alergias || paciente?.alergias || 'Ninguna'}
            </span>
          </div>

          {/* BANDERAS DE ANTECEDENTES PATOLÓGICOS */}
          <div className="flex flex-wrap items-center gap-1.5 flex-1">
            {expediente?.alergiaAnestesia && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 border border-red-300 rounded-full text-[11px] font-bold animate-pulse">
                <AlertTriangle size={12} className="text-red-600" />
                Alergia Anestésicos
              </span>
            )}
            {expediente?.enfermedadesControladas === false && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 text-white rounded-full text-[11px] font-bold">
                <AlertTriangle size={12} />
                Crónico NO Controlado
              </span>
            )}
            {expediente?.osteoporosisBifosfonatos && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 border border-red-300 rounded-full text-[11px] font-bold">
                Bifosfonatos (Riesgo Osteonecrosis)
              </span>
            )}
            {expediente?.enfermedadesInfectocontagiosas && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 border border-red-300 rounded-full text-[11px] font-bold">
                Bioseguridad (Infectocontagiosa)
              </span>
            )}
            {expediente?.problemasCoagulacion && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 border border-red-300 rounded-full text-[11px] font-bold">
                Coagulopatía / Anticoagulantes
              </span>
            )}
            {expediente?.cardiopatias && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-100 text-rose-800 border border-rose-300 rounded-full text-[11px] font-bold">
                Cardiopatía
              </span>
            )}
            {expediente?.hipertension && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold">
                Hipertensión
              </span>
            )}
            {expediente?.diabetes && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold">
                Diabetes
              </span>
            )}
            {expediente?.epilepsia && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold">
                Epilepsia
              </span>
            )}
            {expediente?.asmaEpoc && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold">
                Asma / EPOC
              </span>
            )}
            {expediente?.enfermedadRenalHepatica && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold">
                Renal / Hepática
              </span>
            )}
            {expediente?.trastornosTiroideos && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold">
                Tiroides
              </span>
            )}
            {expediente?.alergiaLatex && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-100 text-orange-800 border border-orange-300 rounded-full text-[11px] font-bold">
                Alergia al Látex
              </span>
            )}
            {expediente?.embarazo && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-100 text-purple-800 border border-purple-300 rounded-full text-[11px] font-bold">
                Embarazo{expediente?.embarazoSemanas ? ` (${expediente.embarazoSemanas} SDG)` : ''}
              </span>
            )}
            {!tieneAlertasCriticas && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-semibold">
                <Shield size={12} className="text-emerald-600" />
                Sin antecedentes patológicos de alto riesgo
              </span>
            )}
          </div>
        </div>

        {/* DETALLES EXPANDIBLES DE CONTACTO Y MEDICACIÓN */}
        {mostrarDetallesContacto && (
          <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 animate-in fade-in duration-150">
            <div className="space-y-1">
              <p><strong>Celular:</strong> {paciente?.telefono || 'N/A'}</p>
              <p><strong>Correo:</strong> {paciente?.correo || 'N/A'}</p>
              {paciente?.fechaNacimiento && <p><strong>Nacimiento:</strong> {paciente.fechaNacimiento}</p>}
            </div>
            <div className="space-y-1">
              {paciente?.direccion && (
                <p className="flex items-start gap-1">
                  <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                  <span>{paciente.direccion}</span>
                </p>
              )}
              {paciente?.contactoEmergenciaNombre && (
                <p className="flex items-start gap-1 text-slate-800 font-semibold">
                  <PhoneCall size={13} className="text-indigo-600 shrink-0 mt-0.5" />
                  <span>Emergencia: {paciente.contactoEmergenciaNombre} ({paciente.contactoEmergenciaTelefono || 'Sin teléfono'})</span>
                </p>
              )}
            </div>
            <div className="space-y-1">
              {expediente?.medicamentosActuales && (
                <p><strong>Medicación actual:</strong> {expediente.medicamentosActuales}</p>
              )}
              {expediente?.motivoConsultaInicial && (
                <p><strong>Motivo inicial:</strong> {expediente.motivoConsultaInicial}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* ZONA INFERIOR CON SCROLL INDEPENDIENTE: ODONTOGRAMA + NOTAS CLÍNICAS  */}
      {/* ===================================================================== */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">

          {/* ODONTOGRAMA INTERACTIVO ESTÁNDAR (FDI PERMANENTE + TEMPORAL + CLAVES 0-9) */}
          <div className="xl:col-span-8 bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">Odontograma Clínico (FDI 5 Caras)</h3>
              </div>

              {/* Selector de dentición + indicadores periodontales */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
                  {[
                    { id: 'mixta', label: 'Mixto' },
                    { id: 'permanente', label: 'Adulto' },
                    { id: 'temporal', label: 'Infantil' }
                  ].map(v => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVistaDenticion(v.id)}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        vistaDenticion === v.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bolsaPeriodontal}
                    onChange={(e) => handleTogglePeriodontal('bolsaPeriodontal', e.target.checked)}
                    className="accent-indigo-600 rounded"
                  />
                  Bolsa Periodontal
                </label>

                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gingivitis}
                    onChange={(e) => handleTogglePeriodontal('gingivitis', e.target.checked)}
                    className="accent-indigo-600 rounded"
                  />
                  Gingivitis
                </label>
              </div>
            </div>

            {/* PALETA DE CLAVES ODONTOLÓGICAS (0-9) */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Clave Clínica Activa (selecciona una clave y haz clic sobre la cara del diente):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CLAVES_ODONTOGRAMA.map((clave) => (
                  <button
                    key={clave.id}
                    type="button"
                    onClick={() => setHerramientaActiva(clave.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      herramientaActiva === clave.id
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-sm ${clave.dot}`} />
                    <span>{clave.codigo} - {clave.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* ESQUEMA DE ARCADAS */}
            <div className="py-2 overflow-x-auto">
              <div className="min-w-max mx-auto px-2 flex flex-col items-center space-y-3">

                {/* ARCADA SUPERIOR PERMANENTE (18-11 | 21-28) */}
                {(vistaDenticion === 'mixta' || vistaDenticion === 'permanente') && (
                  <div className="flex gap-3 items-center">
                    <div className="flex gap-1">
                      {permSupDer.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} />
                      ))}
                    </div>
                    <div className="w-[2px] h-12 bg-slate-300" />
                    <div className="flex gap-1">
                      {permSupIzq.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} />
                      ))}
                    </div>
                  </div>
                )}

                {/* ARCADA SUPERIOR TEMPORAL / INFANTIL (55-51 | 61-65) */}
                {(vistaDenticion === 'mixta' || vistaDenticion === 'temporal') && (
                  <div className="flex gap-3 items-center">
                    <div className="flex gap-1">
                      {tempSupDer.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} compacto />
                      ))}
                    </div>
                    <div className="w-[2px] h-10 bg-indigo-200" />
                    <div className="flex gap-1">
                      {tempSupIzq.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} compacto />
                      ))}
                    </div>
                  </div>
                )}

                <div className="w-full border-t border-dashed border-slate-300 my-1" />

                {/* ARCADA INFERIOR TEMPORAL / INFANTIL (85-81 | 71-75) */}
                {(vistaDenticion === 'mixta' || vistaDenticion === 'temporal') && (
                  <div className="flex gap-3 items-center">
                    <div className="flex gap-1">
                      {tempInfDer.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} compacto />
                      ))}
                    </div>
                    <div className="w-[2px] h-10 bg-indigo-200" />
                    <div className="flex gap-1">
                      {tempInfIzq.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} compacto />
                      ))}
                    </div>
                  </div>
                )}

                {/* ARCADA INFERIOR PERMANENTE (48-41 | 31-38) */}
                {(vistaDenticion === 'mixta' || vistaDenticion === 'permanente') && (
                  <div className="flex gap-3 items-center">
                    <div className="flex gap-1">
                      {permInfDer.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} />
                      ))}
                    </div>
                    <div className="w-[2px] h-12 bg-slate-300" />
                    <div className="flex gap-1">
                      {permInfIzq.map(n => (
                        <DienteEsquematico key={n} numero={n} condiciones={odontograma} onCaraClick={handleCaraClick} />
                      ))}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>

          {/* HISTORIAL / EVOLUCIONES */}
          <div className="xl:col-span-4 bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm min-h-[420px] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <ClipboardList size={18} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">Notas Clínicas y Evolución</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="px-3 py-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Nueva Nota
              </button>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto max-h-[55vh] pr-1 custom-scrollbar">
              {evoluciones && evoluciones.length > 0 ? (
                evoluciones.map((evo) => (
                  <div key={evo.id || evo.idEvolucion} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[11px] uppercase tracking-wider">
                        <Calendar size={12} className="text-indigo-600" />
                        <span>{evo.fechaRegistro || evo.fecha || 'Fecha actual'}</span>
                        {evo.dentistaNombre && (
                          <>
                            <span>•</span>
                            <span className="text-slate-700 font-semibold">{evo.dentistaNombre}</span>
                          </>
                        )}
                      </div>

                      {evo.ocasionServicio && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                          {evo.ocasionServicio === 'PRIMERA_VEZ' ? 'Primera vez' : 'Subsecuente'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {evo.piezaDental && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-black uppercase">
                          Pieza: {evo.piezaDental}
                        </span>
                      )}
                      {evo.procedimiento && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-800 text-[10px] font-bold">
                          {evo.procedimiento}
                        </span>
                      )}
                      {evo.diagnosticoCie10 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                          Dx: {evo.diagnosticoCie10}
                        </span>
                      )}
                    </div>

                    {(evo.taSistolica || evo.glucosa || evo.frecuenciaCardiaca || evo.temperatura) && (
                      <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold text-slate-600">
                        {evo.taSistolica && evo.taDiastolica && (
                          <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200">
                            TA: {evo.taSistolica}/{evo.taDiastolica} mmHg
                          </span>
                        )}
                        {evo.glucosa && (
                          <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200">
                            Glucosa: {evo.glucosa} mg/dL
                          </span>
                        )}
                        {evo.frecuenciaCardiaca && (
                          <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200">
                            FC: {evo.frecuenciaCardiaca} lpm
                          </span>
                        )}
                        {evo.temperatura && (
                          <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200">
                            Temp: {evo.temperatura} °C
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-slate-700 text-sm font-medium leading-relaxed">
                      {evo.notasClinicas || evo.descripcion}
                    </p>
                  </div>
                ))
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-12 text-center">
                  <ClipboardList size={32} className="text-slate-300 mb-2" />
                  <p className="text-xs font-bold">Historial Clínico Vacío</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 max-w-[200px]">No se registran notas para este paciente.</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* MODAL EVOLUCIÓN CON SIGNOS VITALES Y DIAGNÓSTICO CIE-10 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
              <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <ClipboardList size={18} className="text-indigo-600" /> Registrar Nota de Evolución
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:bg-slate-100 rounded-full transition-colors cursor-pointer">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleGuardarNota} className="p-6 space-y-4 overflow-y-auto">

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ocasión</label>
                  <select
                    value={ocasionServicio}
                    onChange={(e) => setOcasionServicio(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-600"
                  >
                    <option value="PRIMERA_VEZ">Primera vez</option>
                    <option value="SUBSECUENTE">Subsecuente</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pieza Dental (FDI)</label>
                  <input
                    type="text"
                    value={piezaDental}
                    onChange={(e) => setPiezaDental(e.target.value)}
                    placeholder="Ej. 16, 55, General"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fechaRegistro}
                    onChange={(e) => setFechaRegistro(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 text-sm font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Diagnóstico Frecuente (CIE-10)</label>
                  <select
                    value={diagnosticoCie10}
                    onChange={(e) => setDiagnosticoCie10(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">-- Seleccionar diagnóstico --</option>
                    {DIAGNOSTICOS_CIE10_FRECUENTES.map(dx => (
                      <option key={dx} value={dx}>{dx}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Procedimiento Odontológico</label>
                  <input
                    type="text"
                    list="catalogo-procedimientos"
                    value={procedimiento}
                    onChange={(e) => setProcedimiento(e.target.value)}
                    placeholder="Selecciona o escribe un procedimiento..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 text-sm font-medium"
                  />
                  <datalist id="catalogo-procedimientos">
                    {PROCEDIMIENTOS_ODONTOLOGICOS_FRECUENTES.map(proc => (
                      <option key={proc} value={proc} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* SIGNOS VITALES (CONTROL DE HIPERTENSOS / DIABÉTICOS) */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <p className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <HeartPulse size={14} className="text-indigo-600" />
                  Signos Vitales de Consulta (Recomendado en crónicos)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">TA Sistólica</label>
                    <input
                      type="number"
                      placeholder="120"
                      value={taSistolica}
                      onChange={(e) => setTaSistolica(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">TA Diastólica</label>
                    <input
                      type="number"
                      placeholder="80"
                      value={taDiastolica}
                      onChange={(e) => setTaDiastolica(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Glucosa</label>
                    <input
                      type="number"
                      placeholder="mg/dL"
                      value={glucosa}
                      onChange={(e) => setGlucosa(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">FC (lpm)</label>
                    <input
                      type="number"
                      placeholder="75"
                      value={frecuenciaCardiaca}
                      onChange={(e) => setFrecuenciaCardiaca(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Temp (°C)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="36.5"
                      value={temperatura}
                      onChange={(e) => setTemperatura(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notas Clínicas y Observaciones *
                </label>
                <textarea
                  rows="3"
                  required
                  value={nuevaNota}
                  onChange={(e) => setNuevaNota(e.target.value)}
                  placeholder="Describa exploración bucal, técnica anestésica, hallazgos o indicaciones..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-600 resize-none text-sm leading-relaxed"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={guardandoNota}
                  className="flex-1 font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 py-3 rounded-xl text-sm transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoNota}
                  className="flex-1 font-bold text-white bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl shadow-md shadow-indigo-600/20 text-sm transition cursor-pointer disabled:opacity-50"
                >
                  {guardandoNota ? 'Guardando...' : 'Guardar Evolución'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CONFIGURACIÓN EXPEDIENTE */}
      <ModalConfiguracionExpediente
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        paciente={paciente}
        expediente={expediente}
        onGuardadoExitoso={handleExpedienteActualizado}
      />

    </div>
  );
}
