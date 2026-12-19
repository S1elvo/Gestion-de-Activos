import type { CaseData, Metrics, QualityResult, Row } from "./types";

export const clean = (v: unknown): string => String(v ?? "").replace(/^'+/, "").trim();
export const n = (v: unknown): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (v === null || v === undefined || v === "") return 0;
  let s=clean(v).replace(/\s/g,"").replace(/[$]/g,"");
  const commas=(s.match(/,/g)||[]).length, dots=(s.match(/\./g)||[]).length;
  if(commas && dots) s=s.replace(/\./g,"").replace(",",".");
  else if(commas>1) s=s.replace(/,/g,"");
  else if(commas===1) s=s.replace(",",".");
  else if(dots>1) s=s.replace(/\./g,"");
  const x=Number(s);
  return Number.isFinite(x) ? x : 0;
};
export const dateValue = (v: unknown): number | null => {
  if (!v) return null;
  const s = clean(v);
  const dmy = s.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  if (dmy) return Date.UTC(+dmy[3], +dmy[2]-1, +dmy[1], +(dmy[4]||0), +(dmy[5]||0));
  const iso = Date.parse(s);
  return Number.isNaN(iso) ? null : iso;
};
const fields = ["OT","Aviso","Fecha_creación","Fecha_inicio","Fecha_fin","Equipo","Unidad","Área","Tipo_equipo","Criticidad","Puesto_trabajo","Tipo_mantenimiento","Planificado","Prioridad","Modo_falla","Causa","Síntoma","Descripción","Estado","Downtime_h","Horas_mano_obra","Costo_repuestos_CLP","Costo_externo_CLP","Costo_total_CLP","Duración_OT_h"];
export function qualityControl(rows: Row[]): QualityResult {
  const seen = new Set<string>(), treated: Row[] = [], excluded: Row[] = [];
  let duplicates = 0, missingDates = 0, invalidDates = 0, downtimeExceedsDuration = 0;
  rows.forEach((row, i) => {
    const key = JSON.stringify(fields.map(k => clean(row[k])));
    if (seen.has(key)) { duplicates++; return; }
    seen.add(key);
    const startRaw=clean(row.Fecha_inicio), endRaw=clean(row.Fecha_fin);
    const start = dateValue(row.Fecha_inicio), end = dateValue(row.Fecha_fin);
    if (!startRaw) missingDates++; else if (start===null) invalidDates++;
    if (!endRaw) missingDates++; else if (end===null) invalidDates++;
    if (row.Downtime_h!==null && row.Downtime_h!==undefined && row["Duración_OT_h"]!==null && row["Duración_OT_h"]!==undefined && n(row.Downtime_h)>n(row["Duración_OT_h"])) downtimeExceedsDuration++;
    if (start !== null && end !== null && end < start) {
      excluded.push({...row, __reason:"Fecha_fin anterior a Fecha_inicio", __sourceRow:i+1});
    } else treated.push({...row, __sourceRow:i+1});
  });
  return { received: rows.length, exactDuplicates: duplicates, invalidChronology: excluded.length, missingDates, invalidDates, downtimeExceedsDuration, treated, excluded };
}
export function buildCohort(rows: Row[]) {
  const qc = qualityControl(rows);
  const eligible = qc.treated.filter(r => {
    const created = dateValue(r.Fecha_creación);
    return created !== null && created >= Date.parse("2025-01-01T00:00:00") &&
      created < Date.parse("2026-01-01T00:00:00") &&
      clean(r.Tipo_mantenimiento).toLowerCase() === "correctivo" &&
      clean(r.Planificado).toLowerCase() === "no" && clean(r.Aviso) !== "";
  });
  const closed = eligible.filter(r => {
    const end = dateValue(r.Fecha_fin);
    return clean(r.Estado).toUpperCase() === "CERRADA" && end !== null && end < Date.parse("2026-01-01T00:00:00");
  });
  const pending = eligible.filter(r => !closed.includes(r));
  const byAlert = new Map<string, Row>();
  closed.forEach(r => {
    const alert = clean(r.Aviso);
    if (!byAlert.has(alert)) byAlert.set(alert, r);
  });
  const unique = [...byAlert.values()];
  const alertModes=new Map<string,Set<string>>();
  closed.forEach(r=>{const a=clean(r.Aviso);if(!alertModes.has(a))alertModes.set(a,new Set());alertModes.get(a)!.add(clean(r.Modo_falla));});
  const conflicts=[...alertModes.entries()].filter(([,modes])=>modes.size>1).map(([alert,modes])=>({alert,modes:[...modes]}));
  return {
    quality: qc, eligible, closed, pending, conflicts,
    metrics: {
      alerts: unique.length,
      downtime: closed.reduce((s,r)=>s+n(r.Downtime_h),0),
      cost: closed.reduce((s,r)=>s+n(r.Costo_total_CLP),0),
      modes: new Set(unique.map(r=>clean(r.Modo_falla)).filter(Boolean)).size,
      pending: new Set(pending.map(r=>clean(r.Aviso))).size,
      rows: qc.treated.length
    } as Metrics,
    cohort: closed
  };
}
export function summarizeModes(rows: Row[]) {
  const groups = new Map<string, {mode:string; alerts:Set<string>; downtime:number; cost:number}>();
  rows.forEach(r=>{
    const mode=clean(r.Modo_falla)||"Sin modo informado";
    if(!groups.has(mode)) groups.set(mode,{mode,alerts:new Set(),downtime:0,cost:0});
    const g=groups.get(mode)!; g.alerts.add(clean(r.Aviso)); g.downtime+=n(r.Downtime_h); g.cost+=n(r.Costo_total_CLP);
  });
  return [...groups.values()].map(g=>({mode:g.mode, frequency:g.alerts.size, downtime:g.downtime, cost:g.cost, mean:g.alerts.size?g.downtime/g.alerts.size:0}));
}
export function pareto(rows: Row[], metric: "frequency"|"downtime"|"cost") {
  const modes=summarizeModes(rows).sort((a,b)=>b[metric]-a[metric]||a.mode.localeCompare(b.mode,"es"));
  const total=modes.reduce((s,m)=>s+m[metric],0);
  let cumulative=0;
  return modes.map(m=>{ cumulative+=m[metric]; return {...m, individual:total?m[metric]/total:0, cumulative:total?cumulative/total:0}; });
}
export function jackKnife(rows: Row[]) {
  const modes=summarizeModes(rows);
  const N=modes.reduce((s,m)=>s+m.frequency,0), D=modes.reduce((s,m)=>s+m.downtime,0), Q=modes.length;
  const xCut=Q?N/Q:0, yCut=N?D/N:0;
  return {points:modes.map(m=>({...m, quadrant:m.frequency>=xCut?(m.mean>=yCut?"Agudo y crónico":"Crónico"):(m.mean>=yCut?"Agudo":"Bajo impacto")})), xCut,yCut,N,D,Q};
}
export function pilotIndicators(data: Pick<CaseData,"operation"|"failures">) {
  const assets=[...new Set(data.operation.map(r=>clean(r.Equipo)))];
  return assets.map(e=>{
    const op=data.operation.filter(r=>clean(r.Equipo)===e && clean(r.Mes).startsWith("2025-"));
    const f=data.failures.filter(r=>clean(r.Equipo)===e && (()=>{const d=dateValue(r.Fecha_hora_ocurrencia);return d!==null&&d>=Date.parse("2025-01-01T00:00:00")&&d<Date.parse("2026-01-01T00:00:00");})());
    const required=op.reduce((s,r)=>s+n(r.Horas_requeridas),0);
    const running=op.reduce((s,r)=>s+n(r.Horas_marcha),0);
    const unavailable=op.reduce((s,r)=>s+n(r.Horas_indisponibles_en_ventana),0);
    const count=new Set(f.map(r=>clean(r.Aviso))).size;
    return {equipment:e,required,running,unavailable,failures:count,rate:running?1000*count/running:null,mtbf:count?running/count:null,availability:required?(required-unavailable)/required:null};
  });
}
export function backlog(workOrders: Row[], capacity: Row[]) {
  const specialties=[...new Set(workOrders.map(r=>clean(r.Especialidad)))];
  return specialties.map(s=>{
    const orders=workOrders.filter(r=>clean(r.Especialidad)===s);
    const total=orders.reduce((a,r)=>a+n(r.HH_pendientes),0);
    const ready=orders.filter(r=>clean(r.Listo)==="Sí").reduce((a,r)=>a+n(r.HH_pendientes),0);
    const weekly=capacity.filter(r=>clean(r.Especialidad)===s).reduce((a,r)=>a+n(r.Capacidad_neta_HH),0);
    return {specialty:s,total,ready,weekly,totalWeeks:weekly?total/weekly:null,readyWeeks:weekly?ready/weekly:null};
  });
}
export function economics(cohort: Row[], treatments: Row[], equipment: string, mode: string) {
  const records=cohort.filter(r=>clean(r.Equipo)===equipment&&clean(r.Modo_falla)===mode);
  const t=treatments.find(r=>clean(r.Equipo)===equipment&&clean(r.Modo_escenario)===mode);
  if(!t || !records.length) return null;
  const required=["Reduccion_frecuencia_fraccion","Reduccion_detencion_media_fraccion","Fraccion_detencion_con_perdida_productiva","Margen_perdido_CLP_por_h","Costo_anual_tratamiento_CLP"];
  if(required.some(k=>t[k]===null||t[k]===undefined||t[k]==="")) return null;
  const H0=records.reduce((s,r)=>s+n(r.Downtime_h),0), C0=records.reduce((s,r)=>s+n(r.Costo_total_CLP),0);
  const rf=n(t.Reduccion_frecuencia_fraccion), rd=n(t.Reduccion_detencion_media_fraccion), s=n(t.Fraccion_detencion_con_perdida_productiva), m=n(t.Margen_perdido_CLP_por_h), Ctrat=n(t.Costo_anual_tratamiento_CLP);
  if([rf,rd,s].some(x=>x<0||x>1)||m<0||Ctrat<0) return null;
  const H1=H0*(1-rf)*(1-rd), L0=C0+s*H0*m, L1=C0*(1-rf)+s*H1*m;
  return {H0,C0,rf,rd,s,m,Ctrat,H1,L0,L1,net:L0-L1-Ctrat,alerts:records.length};
}
