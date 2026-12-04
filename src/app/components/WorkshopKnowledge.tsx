'use client';
import { useLanguage } from './LanguageProvider';
import { useState } from 'react';
const learning = [
 ['01','Fundamentos FPV','Comprende el sistema antes de volar.','FPV significa vista en primera persona. El enlace de video y el enlace de control cumplen funciones distintas. Identifica ambos sistemas, sus antenas y sus límites antes de operar.','Identifica los componentes de tu equipo y consulta sus manuales.'],
 ['02','Seguridad operacional','Prepara un entorno de vuelo seguro.','Revisa el espacio aéreo, las reglas locales, el clima, las personas y los obstáculos. Define una zona de aterrizaje y un procedimiento de pérdida de enlace.','Realiza una inspección previa sin hélices y verifica el failsafe según el fabricante.'],
 ['03','Entrenamiento virtual','Desarrolla memoria muscular.','Practica despegues, aterrizajes, giros coordinados y control de altura en un simulador antes de avanzar a maniobras complejas.','Completa circuitos lentos y aterrizajes repetibles.'],
 ['04','Configuración inicial','Entiende los ajustes básicos.','Comprueba orientación de la controladora, canales, modos, protocolo del receptor y configuración del ESC. Retira las hélices durante las pruebas de banco.','Consulta la documentación de la versión exacta de tu firmware.'],
 ['05','Especialización','Explora diferentes estilos de vuelo.','Freestyle prioriza maniobras; cinemático, continuidad visual; carreras, precisión y velocidad. Long range exige planificación adicional del enlace, energía y recuperación.','Elige un objetivo de práctica y aumenta la dificultad gradualmente.'],
];
const components = [
 ['Frame','Estructura','Comprueba tamaño de hélice, patrón de montaje, espacio para electrónica y rigidez.'],
 ['Motores','Propulsión','Comprueba KV, tensión admitida, patrón de montaje y datos de ensayo con la hélice elegida.'],
 ['Hélices','Propulsión','Diámetro, paso, número de palas y sentido de giro afectan carga y respuesta.'],
 ['Controladora de vuelo','Electrónica','Verifica firmware compatible, UART disponibles, alimentación y orientación.'],
 ['ESC','Electrónica','Comprueba tensión, corriente continua, refrigeración y protocolo compatible.'],
 ['Radio y receptor','Enlace de control','Verifica protocolo, banda autorizada, compatibilidad y configuración de failsafe.'],
 ['Cámara y VTX','Video','Comprueba ecosistema, alimentación, antenas, montaje y refrigeración.'],
 ['Baterías','Energía','Verifica química, número de celdas, conector, capacidad y límites de carga del fabricante.'],
 ['GPS','Navegación','Comprueba protocolo, puerto, alimentación y configuración de recuperación; no garantiza el retorno.'],
];
export default function WorkshopKnowledge({tab}:{tab:'learning'|'components'}) {
  const { translateUi } = useLanguage();
 const [query,setQuery]=useState('');
 const items=components.filter(x=>[x.join(' '), x.map(translateUi).join(' ')].some(text => text.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim())));
 return <section className="space-y-4">
 <header className="rounded-2xl border border-[#00FF88]/25 bg-[#091124] p-6"><p className="text-xs font-bold uppercase tracking-wider text-[#00FF88]">{translateUi("Base de conocimientos Nebula")}</p><h2 className="mt-2 text-2xl font-black text-white">{tab==='learning'?translateUi("Academia FPV"):translateUi("Componentes FPV")}</h2><p className="mt-2 text-sm text-slate-300">{tab==='learning'?translateUi("Ruta introductoria de aprendizaje."):translateUi("Guía introductoria de selección y compatibilidad.")}</p></header>
 {tab==='learning'? <div className="grid gap-3 md:grid-cols-2">{learning.map(([n,title,subtitle,body,practice])=><details key={n} className="rounded-xl border border-white/10 bg-[#091124] p-4"><summary className="cursor-pointer text-white"><span className="mr-3 font-mono text-[#00FF88]">{n}</span><strong>{translateUi(title)}</strong><span className="mt-2 block text-sm text-slate-300">{translateUi(subtitle)}</span></summary><p className="mt-4 text-sm leading-relaxed text-slate-300">{translateUi(body)}</p><p className="mt-3 text-sm text-emerald-300">{translateUi("Práctica: ")}{translateUi(practice)}</p></details>)}</div>:<><label className="block text-sm text-slate-300">{translateUi("Buscar componente")}<input value={query} onChange={e=>setQuery(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-[#091124] p-3 text-white" placeholder={translateUi("Motor, ESC, GPS...")} /></label><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(([title,category,body])=><article key={translateUi(title)} className="rounded-xl border border-white/10 bg-[#091124] p-4"><p className="text-xs font-bold text-[#00FF88]">{translateUi(category)}</p><h3 className="mt-2 font-black text-white">{translateUi(title)}</h3><p className="mt-2 text-sm leading-relaxed text-slate-300">{translateUi(body)}</p></article>)}</div>{!items.length&&<p className="text-sm text-slate-300">{translateUi("Sin resultados.")}</p>}</>}
 <p className="rounded-xl border border-amber-500/25 p-4 text-xs text-amber-200">{translateUi("Contenido introductorio. Consulta los manuales específicos de tu equipo y la normativa aplicable. No sustituye una comprobación de compatibilidad ni formación práctica.")}</p></section>;
}
