import { useState, useEffect } from 'react';
import {
  X, Save, AlertTriangle, Heart, ShieldAlert,
  UserCheck, Activity, Phone, MapPin,
  Calendar, Loader2, Stethoscope, Users
} from 'lucide-react';
import { ApiService } from '../../services/api.js';

export function descomponerDireccion(direccionCompleta = '') {
  if (!direccionCompleta) {
    return { calle: '', colonia: '', codigoPostal: '', municipio: '', estado: '' };
  }

  const partes = direccionCompleta.split(',').map(p => p.trim());
  let calle = '';
  let colonia = '';
  let codigoPostal = '';
  let municipio = '';
  let estado = '';

  const matchCP = direccionCompleta.match(/C\.?P\.?\s*(\d{5})/i) || direccionCompleta.match(/\b(\d{5})\b/);
  if (matchCP) {
    codigoPostal = matchCP[1];
  }

  const matchCol = direccionCompleta.match(/Col(?:onia)?\.?\s*([^,]+)/i);
  if (matchCol) {
    colonia = matchCol[1].trim();
  }

  if (partes.length >= 4) {
    calle = partes[0] || '';
    if (!colonia && partes[1]) colonia = partes[1].replace(/^Col\.?\s*/i, '');
    municipio = partes[partes.length - 2] || '';
    estado = partes[partes.length - 1] || '';
  } else if (partes.length === 1) {
    calle = partes[0];
  } else {
    calle = partes[0] || '';
    if (partes.length > 1 && !colonia) colonia = partes[1];
    if (partes.length > 2 && !municipio) municipio = partes[2];
    if (partes.length > 3 && !estado) estado = partes[3];
  }

  return { calle, colonia, codigoPostal, municipio, estado };
}

export function componerDireccion({ calle = '', colonia = '', codigoPostal = '', municipio = '', estado = '' }) {
  const partes = [];
  if (calle && calle.trim()) partes.push(calle.trim());
  if (colonia && colonia.trim()) partes.push(`Col. ${colonia.trim()}`);
  if (codigoPostal && codigoPostal.trim()) partes.push(`C.P. ${codigoPostal.trim()}`);
  if (municipio && municipio.trim()) partes.push(municipio.trim());
  if (estado && estado.trim()) partes.push(estado.trim());
  return partes.join(', ');
}

export default function ModalConfiguracionExpediente({
  isOpen,
  onClose,
  paciente,
  expediente,
  onGuardadoExitoso
}) {
  const [tabActiva, setTabActiva] = useState('patologicos'); // 'patologicos' | 'habitos' | 'estomatologicos' | 'identificacion'
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [direccionPartes, setDireccionPartes] = useState({
    calle: '',
    colonia: '',
    codigoPostal: '',
    municipio: '',
    estado: ''
  });

  const [formData, setFormData] = useState({
    // Ficha de Identificación
    fechaNacimiento: '',
    sexo: 'MASCULINO',
    direccion: '',
    contactoEmergenciaNombre: '',
    contactoEmergenciaTelefono: '',

    // Antecedentes Personales Patológicos (APP)
    tipoSanguineo: 'O+',
    alergias: '',
    enfermedadesCronicas: '',
    medicamentosActuales: '',
    medicamentosPrevios: '',
    cirugiasHospitalizaciones: '',
    alergiaAnestesia: false,
    alergiaLatex: false,
    hipertension: false,
    diabetes: false,
    cardiopatias: false,
    problemasCoagulacion: false,
    enfermedadesInfectocontagiosas: false,
    asmaEpoc: false,
    epilepsia: false,
    enfermedadRenalHepatica: false,
    osteoporosisBifosfonatos: false,
    trastornosTiroideos: false,
    fiebreReumatica: false,
    transfusionesSanguineas: false,
    enfermedadesControladas: true,

    // Antecedentes Heredofamiliares (AHF)
    ahfDiabetes: false,
    ahfHipertension: false,
    ahfCardiopatias: false,
    ahfCancer: false,
    ahfCoagulopatias: false,
    ahfObservaciones: '',

    // Antecedentes Personales No Patológicos (APNP) y Hábitos
    tabaquismo: false,
    alcoholismo: false,
    otrasSustancias: false,
    frecuenciaCepillado: '2 veces al día',
    usaHiloDental: false,
    bruxismo: false,
    embarazo: false,
    embarazoSemanas: '',
    lactancia: false,

    // Antecedentes Estomatológicos
    motivoConsultaInicial: '',
    ultimaVisitaDental: '',
    sangradoEncias: false,
    sensibilidadDental: false,
    dolorAtm: false,
    reaccionesAdversasDentales: ''
  });

  useEffect(() => {
    if (paciente || expediente) {
      const direccionInicial = paciente?.direccion || '';
      setDireccionPartes(descomponerDireccion(direccionInicial));

      setFormData({
        fechaNacimiento: paciente?.fechaNacimiento || '',
        sexo: paciente?.sexo || 'MASCULINO',
        direccion: direccionInicial,
        contactoEmergenciaNombre: paciente?.contactoEmergenciaNombre || '',
        contactoEmergenciaTelefono: paciente?.contactoEmergenciaTelefono || '',

        tipoSanguineo: expediente?.tipoSanguineo || paciente?.tipoSanguineo || 'O+',
        alergias: expediente?.alergias || '',
        enfermedadesCronicas: expediente?.enfermedadesCronicas || '',
        medicamentosActuales: expediente?.medicamentosActuales || '',
        medicamentosPrevios: expediente?.medicamentosPrevios || '',
        cirugiasHospitalizaciones: expediente?.cirugiasHospitalizaciones || '',
        alergiaAnestesia: Boolean(expediente?.alergiaAnestesia),
        alergiaLatex: Boolean(expediente?.alergiaLatex),
        hipertension: Boolean(expediente?.hipertension),
        diabetes: Boolean(expediente?.diabetes),
        cardiopatias: Boolean(expediente?.cardiopatias),
        problemasCoagulacion: Boolean(expediente?.problemasCoagulacion),
        enfermedadesInfectocontagiosas: Boolean(expediente?.enfermedadesInfectocontagiosas),
        asmaEpoc: Boolean(expediente?.asmaEpoc),
        epilepsia: Boolean(expediente?.epilepsia),
        enfermedadRenalHepatica: Boolean(expediente?.enfermedadRenalHepatica),
        osteoporosisBifosfonatos: Boolean(expediente?.osteoporosisBifosfonatos),
        trastornosTiroideos: Boolean(expediente?.trastornosTiroideos),
        fiebreReumatica: Boolean(expediente?.fiebreReumatica),
        transfusionesSanguineas: Boolean(expediente?.transfusionesSanguineas),
        enfermedadesControladas: expediente?.enfermedadesControladas !== false,

        ahfDiabetes: Boolean(expediente?.ahfDiabetes),
        ahfHipertension: Boolean(expediente?.ahfHipertension),
        ahfCardiopatias: Boolean(expediente?.ahfCardiopatias),
        ahfCancer: Boolean(expediente?.ahfCancer),
        ahfCoagulopatias: Boolean(expediente?.ahfCoagulopatias),
        ahfObservaciones: expediente?.ahfObservaciones || '',

        tabaquismo: Boolean(expediente?.tabaquismo),
        alcoholismo: Boolean(expediente?.alcoholismo),
        otrasSustancias: Boolean(expediente?.otrasSustancias),
        frecuenciaCepillado: expediente?.frecuenciaCepillado || '2 veces al día',
        usaHiloDental: Boolean(expediente?.usaHiloDental),
        bruxismo: Boolean(expediente?.bruxismo),
        embarazo: Boolean(expediente?.embarazo),
        embarazoSemanas: expediente?.embarazoSemanas ?? '',
        lactancia: Boolean(expediente?.lactancia),

        motivoConsultaInicial: expediente?.motivoConsultaInicial || '',
        ultimaVisitaDental: expediente?.ultimaVisitaDental || '',
        sangradoEncias: Boolean(expediente?.sangradoEncias),
        sensibilidadDental: Boolean(expediente?.sensibilidadDental),
        dolorAtm: Boolean(expediente?.dolorAtm),
        reaccionesAdversasDentales: expediente?.reaccionesAdversasDentales || ''
      });
      setErrorMsg('');
    }
  }, [paciente, expediente, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleDireccionChange = (e) => {
    const { name, value } = e.target;
    if (name === 'codigoPostal' && value && !/^\d*$/.test(value)) return;
    setDireccionPartes(prev => {
      const nuevasPartes = { ...prev, [name]: value };
      setFormData(fd => ({ ...fd, direccion: componerDireccion(nuevasPartes) }));
      return nuevasPartes;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (formData.contactoEmergenciaTelefono && !/^\d{10}$/.test(formData.contactoEmergenciaTelefono.replace(/\s|-/g, ''))) {
      setErrorMsg('El teléfono de emergencia debe contener exactamente 10 dígitos numéricos.');
      setTabActiva('identificacion');
      return;
    }

    if (direccionPartes.codigoPostal && direccionPartes.codigoPostal.length !== 5) {
      setErrorMsg('El código postal debe contener exactamente 5 dígitos.');
      setTabActiva('identificacion');
      return;
    }

    setGuardando(true);
    try {
      const pacienteId = paciente?.id || paciente?.idPaciente;
      const direccionFinal = componerDireccion(direccionPartes);

      const payload = {
        ...formData,
        fechaNacimiento: formData.fechaNacimiento || null,
        direccion: direccionFinal || null,
        embarazoSemanas: formData.embarazo && formData.embarazoSemanas !== ''
          ? parseInt(formData.embarazoSemanas, 10)
          : null
      };

      const expedienteActualizado = await ApiService.actualizarSaludGeneral(pacienteId, payload);

      if (onGuardadoExitoso) {
        onGuardadoExitoso(expedienteActualizado, {
          ...paciente,
          fechaNacimiento: payload.fechaNacimiento,
          sexo: payload.sexo,
          direccion: direccionFinal,
          contactoEmergenciaNombre: payload.contactoEmergenciaNombre,
          contactoEmergenciaTelefono: payload.contactoEmergenciaTelefono
        });
      }
      onClose();
    } catch (err) {
      console.error('Error al actualizar expediente:', err);
      setErrorMsg(err.message || 'Ocurrió un error al guardar la historia clínica.');
    } finally {
      setGuardando(false);
    }
  };

  const checkboxCard = (name, title, subtitle, checked, danger = false) => (
    <label
      key={name}
      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
        checked
          ? danger
            ? 'bg-red-50 border-red-300 text-red-900 shadow-sm'
            : 'bg-amber-50 border-amber-300 text-amber-950 shadow-sm'
          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
      }`}
    >
      <div>
        <p className="text-xs font-bold leading-tight">{title}</p>
        {subtitle && <p className="text-[10px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={handleChange}
        className={`w-4 h-4 rounded shrink-0 ${danger ? 'accent-red-600' : 'accent-indigo-600'}`}
      />
    </label>
  );

  const tabs = [
    { id: 'patologicos', label: 'Antecedentes Patológicos', icon: ShieldAlert },
    { id: 'habitos', label: 'Heredofamiliares y Hábitos', icon: Users },
    { id: 'estomatologicos', label: 'Estomatológicos', icon: Stethoscope },
    { id: 'identificacion', label: 'Ficha de Identificación', icon: UserCheck }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">

        {/* HEADER */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-2xl backdrop-blur-md">
              <Activity size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold">Configuración de Expediente Clínico</h3>
              <p className="text-xs text-indigo-300">
                Historia Clínica Odontológica | {paciente?.nombre} {paciente?.apellidos}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={guardando}
            className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* PESTAÑAS NAVEGACIÓN - SEGMENTED CONTROL */}
        <div className="px-6 pt-4 pb-1 bg-white">
          <div className="grid grid-cols-2 lg:grid-cols-4 p-1.5 bg-slate-100 rounded-2xl gap-1.5 border border-slate-200/80">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const activa = tabActiva === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTabActiva(tab.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activa
                      ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon size={15} className={activa ? 'text-indigo-600 shrink-0' : 'text-slate-400 shrink-0'} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* MENSAJE DE ERROR */}
        {errorMsg && (
          <div className="mx-6 mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* CUERPO DEL FORMULARIO */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* TAB 1: ANTECEDENTES PERSONALES PATOLÓGICOS (APP) */}
          {tabActiva === 'patologicos' && (
            <div className="space-y-5">

              <div className="p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} />
                <p className="text-xs text-amber-900 leading-relaxed">
                  <strong>Antecedentes Personales Patológicos (APP):</strong> Las condiciones marcadas alertarán de forma permanente en la ficha clínica superior sobre restricciones anestésicas, profilaxis antibiótica, riesgo de hemorragia o bioseguridad.
                </p>
              </div>

              {/* TIPO SANGUÍNEO, ALERGIAS Y CONTROL DE CRÓNICOS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="tipoSanguineo" className="block text-xs font-bold text-slate-700 mb-1">
                    Tipo Sanguíneo y Factor Rh *
                  </label>
                  <select
                    id="tipoSanguineo"
                    name="tipoSanguineo"
                    value={formData.tipoSanguineo}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  >
                    <option value="O+">O Positivo (O+)</option>
                    <option value="O-">O Negativo (O-)</option>
                    <option value="A+">A Positivo (A+)</option>
                    <option value="A-">A Negativo (A-)</option>
                    <option value="B+">B Positivo (B+)</option>
                    <option value="B-">B Negativo (B-)</option>
                    <option value="AB+">AB Positivo (AB+)</option>
                    <option value="AB-">AB Negativo (AB-)</option>
                    <option value="Desconocido">Desconocido</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="alergias" className="block text-xs font-bold text-slate-700 mb-1">
                    Alergias a Medicamentos / Sustancias
                  </label>
                  <input
                    id="alergias"
                    type="text"
                    name="alergias"
                    value={formData.alergias}
                    onChange={handleChange}
                    placeholder="Ej. Penicilina, Sulfas, AINEs o Ninguna"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-end">
                  <label className={`w-full p-2.5 rounded-xl border flex items-center justify-between cursor-pointer ${
                    formData.enfermedadesControladas
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}>
                    <span className="text-xs font-bold">
                      {formData.enfermedadesControladas ? 'Padecimientos bajo control' : 'Padecimiento NO controlado'}
                    </span>
                    <input
                      type="checkbox"
                      name="enfermedadesControladas"
                      checked={formData.enfermedadesControladas}
                      onChange={handleChange}
                      className="w-4 h-4 accent-emerald-600 rounded"
                    />
                  </label>
                </div>
              </div>

              {/* PADECIMIENTOS Y ALERTAS DE ALTO RIESGO */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Padecimientos Sistémicos y Condiciones de Riesgo en Sillón
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {checkboxCard('alergiaAnestesia', 'Alergia a Anestésicos Locales', 'Lidocaína, Mepivacaína, etc.', formData.alergiaAnestesia, true)}
                  {checkboxCard('problemasCoagulacion', 'Anticoagulantes / Hemorragias', 'Aspirina, Warfarina, coagulopatía', formData.problemasCoagulacion, true)}
                  {checkboxCard('osteoporosisBifosfonatos', 'Osteoporosis / Bifosfonatos', 'Riesgo de osteonecrosis en extracción', formData.osteoporosisBifosfonatos, true)}
                  {checkboxCard('enfermedadesInfectocontagiosas', 'Infectocontagiosas', 'Hepatitis B/C, VIH, Tuberculosis', formData.enfermedadesInfectocontagiosas, true)}
                  {checkboxCard('hipertension', 'Hipertensión Arterial', 'Restringe vasoconstrictores/epinefrina', formData.hipertension, false)}
                  {checkboxCard('diabetes', 'Diabetes Mellitus', 'Riesgo infeccioso y cicatrización', formData.diabetes, false)}
                  {checkboxCard('cardiopatias', 'Cardiopatía / Marcapasos / Soplos', 'Valorar profilaxis antibiótica', formData.cardiopatias, false)}
                  {checkboxCard('alergiaLatex', 'Alergia al Látex', 'Usar guantes de nitrilo / vinil', formData.alergiaLatex, false)}
                  {checkboxCard('asmaEpoc', 'Asma / EPOC', 'Precaución con AINEs y crisis', formData.asmaEpoc, false)}
                  {checkboxCard('epilepsia', 'Epilepsia / Convulsiones', 'Control y protocolo ante crisis', formData.epilepsia, false)}
                  {checkboxCard('enfermedadRenalHepatica', 'Enfermedad Renal o Hepática', 'Ajuste de antibióticos/analgésicos', formData.enfermedadRenalHepatica, false)}
                  {checkboxCard('trastornosTiroideos', 'Trastornos Tiroideos', 'Hiper o hipotiroidismo', formData.trastornosTiroideos, false)}
                  {checkboxCard('fiebreReumatica', 'Antecedente de Fiebre Reumática', 'Evaluar profilaxis antibiótica', formData.fiebreReumatica, false)}
                  {checkboxCard('transfusionesSanguineas', 'Transfusiones Sanguíneas', 'Antecedentes transfusionales previos', formData.transfusionesSanguineas, false)}
                </div>
              </div>

              {/* MEDICACIÓN ACTUAL, PREVIA Y CIRUGÍAS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="medicamentosActuales" className="block text-xs font-bold text-slate-700 mb-1">
                    Medicamentos que Consume Actualmente
                  </label>
                  <textarea
                    id="medicamentosActuales"
                    name="medicamentosActuales"
                    rows={2}
                    value={formData.medicamentosActuales}
                    onChange={handleChange}
                    placeholder="Ej. Losartán 50mg diario, Metformina 850mg..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="medicamentosPrevios" className="block text-xs font-bold text-slate-700 mb-1">
                    Medicamentos Previos (Tratamientos Recientes)
                  </label>
                  <textarea
                    id="medicamentosPrevios"
                    name="medicamentosPrevios"
                    rows={2}
                    value={formData.medicamentosPrevios}
                    onChange={handleChange}
                    placeholder="Medicamentos tomados recientemente por alguna enfermedad..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="enfermedadesCronicas" className="block text-xs font-bold text-slate-700 mb-1">
                    Otros Padecimientos Médicos / Crónicos
                  </label>
                  <textarea
                    id="enfermedadesCronicas"
                    name="enfermedadesCronicas"
                    rows={2}
                    value={formData.enfermedadesCronicas}
                    onChange={handleChange}
                    placeholder="Enfermedades de la infancia o padecimientos adicionales..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="cirugiasHospitalizaciones" className="block text-xs font-bold text-slate-700 mb-1">
                    Antecedentes Quirúrgicos / Hospitalizaciones / Traumatismos
                  </label>
                  <textarea
                    id="cirugiasHospitalizaciones"
                    name="cirugiasHospitalizaciones"
                    rows={2}
                    value={formData.cirugiasHospitalizaciones}
                    onChange={handleChange}
                    placeholder="Cirugías previas, fracturas o traumatismos maxilofaciales..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ANTECEDENTES HEREDOFAMILIARES Y NO PATOLÓGICOS (AHF / APNP) */}
          {tabActiva === 'habitos' && (
            <div className="space-y-6">
              {/* AHF */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Antecedentes Heredofamiliares (Padres, Hermanos, Abuelos)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {checkboxCard('ahfDiabetes', 'Diabetes Mellitus Familiar', 'Predisposición metabólica', formData.ahfDiabetes)}
                  {checkboxCard('ahfHipertension', 'Hipertensión Arterial Familiar', 'Riesgo cardiovascular', formData.ahfHipertension)}
                  {checkboxCard('ahfCardiopatias', 'Cardiopatías Familiares', 'Infartos, arritmias', formData.ahfCardiopatias)}
                  {checkboxCard('ahfCancer', 'Cáncer / Neoplasias', 'Antecedente oncológico familiar', formData.ahfCancer)}
                  {checkboxCard('ahfCoagulopatias', 'Trastornos de Coagulación', 'Hemofilia o sangrado familiar', formData.ahfCoagulopatias)}
                </div>
                <div>
                  <label htmlFor="ahfObservaciones" className="block text-xs font-bold text-slate-700 mb-1">
                    Parentesco y Observaciones Heredofamiliares
                  </label>
                  <input
                    id="ahfObservaciones"
                    type="text"
                    name="ahfObservaciones"
                    value={formData.ahfObservaciones}
                    onChange={handleChange}
                    placeholder="Ej. Madre con diabetes tipo 2, abuelo paterno hipertenso..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* APNP Y HÁBITOS */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Antecedentes Personales No Patológicos y Hábitos
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {checkboxCard('tabaquismo', 'Tabaquismo', 'Afecta cicatrización y encías', formData.tabaquismo)}
                  {checkboxCard('alcoholismo', 'Consumo de Alcohol', 'Interacción con medicamentos', formData.alcoholismo)}
                  {checkboxCard('otrasSustancias', 'Otras Sustancias / Adicciones', 'Relevante para anestesia', formData.otrasSustancias)}
                  {checkboxCard('usaHiloDental', 'Usa Hilo Dental', 'Higiene interproximal habitual', formData.usaHiloDental)}
                  {checkboxCard('bruxismo', 'Bruxismo / Apretamiento', 'Rechina o aprieta los dientes', formData.bruxismo)}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="frecuenciaCepillado" className="block text-xs font-bold text-slate-700 mb-1">
                      Frecuencia de Cepillado Dental
                    </label>
                    <select
                      id="frecuenciaCepillado"
                      name="frecuenciaCepillado"
                      value={formData.frecuenciaCepillado}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="3 o más veces al día">3 o más veces al día</option>
                      <option value="2 veces al día">2 veces al día</option>
                      <option value="1 vez al día">1 vez al día</option>
                      <option value="Ocasional">Ocasional</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* GINECO-OBSTÉTRICOS */}
              <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-2xl space-y-3">
                <p className="text-xs font-black text-purple-900 uppercase tracking-wider">
                  Antecedentes Gineco-Obstétricos (Si aplica)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                  {checkboxCard('embarazo', 'Paciente en Estado de Embarazo', 'Restricción radiográfica y fármacos', formData.embarazo, true)}
                  {checkboxCard('lactancia', 'Periodo de Lactancia', 'Ajustar prescripción farmacológica', formData.lactancia, false)}
                  {formData.embarazo && (
                    <div>
                      <label htmlFor="embarazoSemanas" className="block text-xs font-bold text-purple-900 mb-1">
                        Semanas de Gestación (SDG)
                      </label>
                      <input
                        id="embarazoSemanas"
                        type="number"
                        min={1}
                        max={42}
                        name="embarazoSemanas"
                        value={formData.embarazoSemanas}
                        onChange={handleChange}
                        placeholder="Ej. 15"
                        className="w-full rounded-xl border border-purple-300 p-2.5 text-sm bg-white focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ANTECEDENTES ESTOMATOLÓGICOS */}
          {tabActiva === 'estomatologicos' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="motivoConsultaInicial" className="block text-xs font-bold text-slate-700 mb-1">
                    Motivo Principal de Consulta
                  </label>
                  <input
                    id="motivoConsultaInicial"
                    type="text"
                    name="motivoConsultaInicial"
                    value={formData.motivoConsultaInicial}
                    onChange={handleChange}
                    placeholder="Ej. Revisión general, dolor en molar, esquema de flúor..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="ultimaVisitaDental" className="block text-xs font-bold text-slate-700 mb-1">
                    Última Visita al Odontólogo
                  </label>
                  <input
                    id="ultimaVisitaDental"
                    type="text"
                    name="ultimaVisitaDental"
                    value={formData.ultimaVisitaDental}
                    onChange={handleChange}
                    placeholder="Ej. Hace 6 meses, Hace 2 años, Primera vez..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Síntomas y Signos Estomatológicos Frecuentes
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {checkboxCard('sangradoEncias', 'Sangrado de Encías', 'Al cepillarse o espontáneo', formData.sangradoEncias)}
                  {checkboxCard('sensibilidadDental', 'Sensibilidad Dental', 'Al frío, calor o dulce', formData.sensibilidadDental)}
                  {checkboxCard('dolorAtm', 'Dolor o Chasquido en ATM', 'Al abrir o cerrar la mandíbula', formData.dolorAtm)}
                </div>
              </div>

              <div>
                <label htmlFor="reaccionesAdversasDentales" className="block text-xs font-bold text-slate-700 mb-1">
                  Complicaciones o Reacciones en Consultas Dentales Previas
                </label>
                <textarea
                  id="reaccionesAdversasDentales"
                  name="reaccionesAdversasDentales"
                  rows={3}
                  value={formData.reaccionesAdversasDentales}
                  onChange={handleChange}
                  placeholder="Ej. Hemorragia prolongada tras extracción, desmayo / síncope vasovagal, ansiedad dental..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {/* TAB 4: FICHA DE IDENTIFICACIÓN */}
          {tabActiva === 'identificacion' && (
            <div className="space-y-6">

              <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-2xl flex items-start gap-3">
                <UserCheck className="text-slate-700 shrink-0 mt-0.5" size={18} />
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Ficha de Identificación Clínica:</strong> Datos requeridos para el perfil del paciente, domicilio y contacto responsable ante cualquier contingencia médica.
                </p>
              </div>

              {/* FECHA NACIMIENTO Y GÉNERO */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fechaNacimiento" className="block text-xs font-bold text-slate-700 mb-1">
                    Fecha de Nacimiento
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 text-slate-400" size={16} />
                    <input
                      id="fechaNacimiento"
                      type="date"
                      name="fechaNacimiento"
                      value={formData.fechaNacimiento}
                      onChange={handleChange}
                      className="w-full pl-9 rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sexo" className="block text-xs font-bold text-slate-700 mb-1">
                    Sexo / Género
                  </label>
                  <select
                    id="sexo"
                    name="sexo"
                    value={formData.sexo}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  >
                    <option value="MASCULINO">Masculino</option>
                    <option value="FEMENINO">Femenino</option>
                    <option value="OTRO">Otro / No binario</option>
                  </select>
                </div>
              </div>

              {/* DOMICILIO ESTRUCTURADO */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <p className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <MapPin size={14} className="text-indigo-600" />
                  Domicilio del Paciente
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label htmlFor="calle" className="block text-xs font-bold text-slate-700 mb-1">
                      Calle y Número (Ext./Int.) *
                    </label>
                    <input
                      id="calle"
                      type="text"
                      name="calle"
                      value={direccionPartes.calle}
                      onChange={handleDireccionChange}
                      placeholder="Ej. Av. Hidalgo #123 Int. 4"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="colonia" className="block text-xs font-bold text-slate-700 mb-1">
                      Colonia / Fraccionamiento
                    </label>
                    <input
                      id="colonia"
                      type="text"
                      name="colonia"
                      value={direccionPartes.colonia}
                      onChange={handleDireccionChange}
                      placeholder="Ej. Centro"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="codigoPostal" className="block text-xs font-bold text-slate-700 mb-1">
                      Código Postal (5 dígitos)
                    </label>
                    <input
                      id="codigoPostal"
                      type="text"
                      maxLength={5}
                      name="codigoPostal"
                      value={direccionPartes.codigoPostal}
                      onChange={handleDireccionChange}
                      placeholder="Ej. 38980"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="municipio" className="block text-xs font-bold text-slate-700 mb-1">
                      Municipio o Alcaldía
                    </label>
                    <input
                      id="municipio"
                      type="text"
                      name="municipio"
                      value={direccionPartes.municipio}
                      onChange={handleDireccionChange}
                      placeholder="Ej. Uriangato"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="estado" className="block text-xs font-bold text-slate-700 mb-1">
                      Estado / Entidad Federativa
                    </label>
                    <input
                      id="estado"
                      type="text"
                      name="estado"
                      value={direccionPartes.estado}
                      onChange={handleDireccionChange}
                      placeholder="Ej. Guanajuato"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* CONTACTO DE EMERGENCIA */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <p className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Phone size={14} className="text-indigo-600" />
                  Contacto Responsable de Emergencia
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contactoEmergenciaNombre" className="block text-xs font-bold text-slate-700 mb-1">
                      Nombre Completo del Contacto
                    </label>
                    <input
                      id="contactoEmergenciaNombre"
                      type="text"
                      name="contactoEmergenciaNombre"
                      value={formData.contactoEmergenciaNombre}
                      onChange={handleChange}
                      placeholder="Ej. María Gómez (Madre / Esposa)"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="contactoEmergenciaTelefono" className="block text-xs font-bold text-slate-700 mb-1">
                      Teléfono de Emergencia (10 dígitos)
                    </label>
                    <input
                      id="contactoEmergenciaTelefono"
                      type="tel"
                      name="contactoEmergenciaTelefono"
                      value={formData.contactoEmergenciaTelefono}
                      onChange={handleChange}
                      placeholder="Ej. 4451234567"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BOTONES FOOTER */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 transition cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={guardando}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {guardando ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Guardando Expediente...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Guardar Cambios
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
