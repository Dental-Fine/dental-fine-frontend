import React, { useState, useEffect } from 'react';
import {
  FileText, Search, Calendar, CheckCircle2, AlertTriangle,
  ShieldCheck, Printer, HeartPulse, Info
} from 'lucide-react';
import { api } from '../../services/api';

const CATALOGO_INDICACIONES = [
  {
    id: 'limpieza',
    titulo: 'Cuidados tras Limpieza Dental y Profilaxis',
    categoria: 'Preventivo',
    keywords: ['limpieza', 'profilaxis', 'fluor', 'revisión', 'revision'],
    resumen: 'Indicaciones de higiene y alimentación tras tu sesión de profilaxis dental.',
    pasos: [
      'Evita alimentos o bebidas muy frías o calientes durante las primeras 24 horas si presentas ligera sensibilidad.',
      'Si se aplicó flúor tópico, espera al menos 30 a 60 minutos antes de ingerir alimentos o enjuagarte.',
      'Mantén cepillado suave 3 veces al día con pasta fluorada y utiliza hilo dental diariamente.',
      'Programa tu revisión de mantenimiento cada 6 meses.'
    ],
    alarma: 'Si notas sangrado persistente que no cede después de 48 horas, comunícate con la clínica.'
  },
  {
    id: 'resina',
    titulo: 'Cuidados tras Obturación con Resina',
    categoria: 'Restaurativo',
    keywords: ['resina', 'obturación', 'obturacion', 'caries', 'empaste'],
    resumen: 'Recomendaciones inmediatas después de restaurar una pieza dental.',
    pasos: [
      'Evita morderte los labios, mejillas o lengua mientras persista el efecto de la anestesia local.',
      'Evita alimentos muy duros, pegajosos o con colorantes intensos (café, vino, refresco oscuro) durante las primeras 24 horas.',
      'Es normal percibir leve sensibilidad al frío durante los primeros días; debe disminuir progresivamente.'
    ],
    alarma: 'Si sientes que la mordida quedó alta o el dolor aumenta al masticar, agenda un ajuste breve.'
  },
  {
    id: 'extraccion',
    titulo: 'Cuidados Post-Extracción Dental',
    categoria: 'Quirúrgico',
    keywords: ['extracción', 'extraccion', 'cirugía', 'cirugia', 'muela'],
    resumen: 'Protocolo de recuperación y prevención de sangrado o infección después de una extracción.',
    pasos: [
      'Mantén mordida la gasa estéril durante 30 a 45 minutos sin escupir ni hacer buches.',
      'No uses popote, no fumes y no ingieras bebidas alcohólicas durante al menos 72 horas para proteger el coágulo.',
      'Sigue una dieta blanda y fría o tibia durante las primeras 48 horas (yogurt, puré, sopas tibias).',
      'Aplica compresa fría de forma intermitente (15 minutos sí, 15 no) en el exterior de la mejilla durante el primer día.',
      'Toma únicamente los medicamentos recetados por tu odontólogo respetando horarios y dosis.'
    ],
    alarma: 'Acude o llama de inmediato si presentas fiebre, sangrado abundante que no cede con presión o dolor intenso después del tercer día.'
  },
  {
    id: 'endodoncia',
    titulo: 'Indicaciones después de Endodoncia',
    categoria: 'Endodoncia',
    keywords: ['endodoncia', 'conducto', 'nervio'],
    resumen: 'Precauciones para proteger la pieza tratada antes de su restauración definitiva.',
    pasos: [
      'Evita masticar alimentos duros del lado tratado hasta que el odontólogo coloque la restauración definitiva (resina o corona).',
      'Puede existir molestia leve a la masticación durante 2 a 4 días; utiliza únicamente el analgésico indicado.',
      'Acude puntualmente a tu cita de rehabilitación definitiva para evitar fracturas de la pieza.'
    ],
    alarma: 'Comunícate con tu odontólogo si aparece inflamación facial, fiebre o si se desprende el material temporal.'
  },
  {
    id: 'ortodoncia',
    titulo: 'Cuidados e Higiene con Ortodoncia',
    categoria: 'Ortodoncia',
    keywords: ['ortodoncia', 'brackets', 'alineador'],
    resumen: 'Guía diaria para prevenir inflamación de encías y desprendimiento de aparatología.',
    pasos: [
      'Cepilla tus dientes después de cada comida utilizando cepillo ortodóntico y cepillos interdentales.',
      'Evita morder alimentos duros o crujientes directamente (manzanas enteras, nueces, hielo, chicles).',
      'Ante rozaduras en labios o mejillas durante los primeros días, aplica cera de ortodoncia sobre el bracket.',
      'Asiste puntualmente a tus citas de ajuste mensual.'
    ],
    alarma: 'Si un alambre lastima tu encía o se desprende un bracket, conserva la pieza y avisa a recepción.'
  }
];

export const MisDocumentos = () => {
  const [filtroCategoria, setFiltroCategoria] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [citasPaciente, setCitasPaciente] = useState([]);

  useEffect(() => {
    const cargarCitas = async () => {
      try {
        const res = await api.get('/citas/paciente/1');
        setCitasPaciente(Array.isArray(res.data) ? res.data : []);
      } catch {
        setCitasPaciente([]);
      }
    };
    cargarCitas();
  }, []);

  const categorias = ['Todos', 'Preventivo', 'Restaurativo', 'Quirúrgico', 'Endodoncia', 'Ortodoncia'];

  // Detectar si alguna indicación coincide con citas del paciente para resaltarla como "Recomendada para tu tratamiento"
  const textosCitas = citasPaciente
    .map(c => `${c.nombre || ''} ${c.motivoConsulta || ''} ${c.tipoServicio?.nombre || ''}`.toLowerCase())
    .join(' ');

  const indicacionesFiltradas = CATALOGO_INDICACIONES
    .map(ind => ({
      ...ind,
      relacionada: ind.keywords.some(k => textosCitas.includes(k))
    }))
    .filter(ind => filtroCategoria === 'Todos' || ind.categoria === filtroCategoria)
    .filter(ind =>
      !busqueda.trim() ||
      ind.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
      ind.resumen.toLowerCase().includes(busqueda.toLowerCase())
    )
    .sort((a, b) => Number(b.relacionada) - Number(a.relacionada));

  const imprimirIndicacion = (ind) => {
    const ventana = window.open('', '_blank', 'width=720,height=640');
    if (!ventana) return;
    ventana.document.write(`
      <html>
        <head>
          <title>${ind.titulo} - Dental Fine</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #1e293b; line-height: 1.6; }
            h1 { color: #312e81; font-size: 22px; margin-bottom: 6px; }
            .cat { font-size: 12px; font-weight: bold; color: #4f46e5; text-transform: uppercase; }
            ul { margin-top: 16px; padding-left: 20px; }
            li { margin-bottom: 8px; }
            .alerta { margin-top: 20px; padding: 14px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; color: #991b1b; }
          </style>
        </head>
        <body>
          <div class="cat">Dental Fine • Recomendaciones de Cuidado (${ind.categoria})</div>
          <h1>${ind.titulo}</h1>
          <p>${ind.resumen}</p>
          <ul>${ind.pasos.map(p => `<li>${p}</li>`).join('')}</ul>
          <div class="alerta"><strong>Señales de alarma:</strong> ${ind.alarma}</div>
        </body>
      </html>
    `);
    ventana.document.close();
    ventana.print();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-dark tracking-tight">Indicaciones y Cuidados</h2>
          <p className="text-slate-500 font-medium mt-1">
            Recomendaciones médicas y cuidados post-tratamiento para tu recuperación.
          </p>
        </div>
      </div>

      {/* AVISO DE PRIVACIDAD Y RESGUARDO CLÍNICO */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex items-start gap-3">
        <ShieldCheck size={20} className="text-indigo-600 shrink-0 mt-0.5" />
        <p className="text-xs text-indigo-900 leading-relaxed">
          <strong>Resguardo de información clínica:</strong> Por confidencialidad y normativa sanitaria, tu expediente médico, notas internas y radiografías permanecen bajo resguardo exclusivo de tu odontólogo en clínica. En este espacio encontrarás únicamente tus guías de cuidado y recomendaciones de tratamiento.
        </p>
      </div>

      {/* BARRA DE CATEGORÍAS Y BÚSQUEDA */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto">
          {categorias.map(cat => (
            <button
              key={cat}
              onClick={() => setFiltroCategoria(cat)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filtroCategoria === cat
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar recomendación..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-sm font-medium"
          />
        </div>
      </div>

      {/* LISTADO DE GUÍAS DE CUIDADO (SOLO LECTURA) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {indicacionesFiltradas.map((ind) => (
          <div
            key={ind.id}
            className="bg-white rounded-[28px] border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl shrink-0">
                    <HeartPulse size={22} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                        {ind.categoria}
                      </span>
                      {ind.relacionada && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          Relacionada a tu cita
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mt-1 leading-tight">
                      {ind.titulo}
                    </h3>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600">{ind.resumen}</p>

              <ul className="space-y-2">
                {ind.pasos.map((paso, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 size={16} className="text-indigo-600 shrink-0 mt-0.5" />
                    <span>{paso}</span>
                  </li>
                ))}
              </ul>

              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  <strong>Cuándo contactar a la clínica:</strong> {ind.alarma}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Info size={13} /> Guía informativa de solo lectura
              </span>
              <button
                type="button"
                onClick={() => imprimirIndicacion(ind)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Printer size={14} /> Imprimir / Guardar PDF
              </button>
            </div>
          </div>
        ))}
      </div>

      {indicacionesFiltradas.length === 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-slate-500">
          <FileText size={36} className="mx-auto text-slate-300 mb-2" />
          <p className="font-bold text-slate-700">No se encontraron recomendaciones con ese filtro.</p>
        </div>
      )}
    </div>
  );
};
