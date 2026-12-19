import { describe, expect, it } from "vitest";
import raw from "../src/data/case-data.json";
import { buildCohort, jackKnife, pareto, pilotIndicators, backlog, n, dateValue } from "../src/core/engine";
const data:any=raw;
describe("Motor de gestión de activos · referencia Excel",()=>{
  const result=buildCohort(data.history);
  it("controla las filas recibidas, exclusiones cronológicas y base tratada",()=>{
    expect(result.quality.received).toBe(1587);
    expect(result.quality.exactDuplicates).toBe(0);
    expect(result.quality.invalidChronology).toBe(106);
    expect(result.quality.treated).toHaveLength(1481);
    expect(result.quality.missingDates).toBe(70);
    expect(result.quality.invalidDates).toBe(0);
    expect(result.quality.downtimeExceedsDuration).toBe(235);
    expect(result.conflicts).toHaveLength(0);
  });
  it("reproduce la cohorte cerrada 2025",()=>{
    expect(result.metrics.alerts).toBe(327);
    expect(result.metrics.downtime).toBeCloseTo(2580.5,6);
    expect(result.metrics.cost).toBe(511950484);
    expect(result.metrics.modes).toBe(42);
    expect(result.metrics.pending).toBe(55);
  });
  it("reproduce tasa y disponibilidad del piloto U-600-P-009",()=>{
    const p=pilotIndicators(data).find(x=>x.equipment==="U-600-P-009")!;
    expect(p.rate).toBeCloseTo(2.36127508854782,6);
    expect(p.availability).toBeCloseTo(0.969092465753425,6);
    expect(p.mtbf).toBeCloseTo(423.5,6);
  });
  it("reproduce cortes Jack Knife y líderes de Pareto",()=>{
    const jk=jackKnife(result.cohort);
    expect(jk.xCut).toBeCloseTo(7.78571428571429,6);
    expect(jk.yCut).toBeCloseTo(7.8914373088685,6);
    expect(pareto(result.cohort,"frequency")[0].mode).toBe("Temperatura rodamiento alta");
    expect(pareto(result.cohort,"downtime")[0].mode).toBe("Vibración alta");
    expect(pareto(result.cohort,"cost")[0].mode).toBe("Temperatura rodamiento alta");
  });
  it("reproduce backlog listo por especialidad",()=>{
    const b=backlog(data.workOrders,data.capacity);
    expect(b.find(x=>x.specialty==="Mecánica")!.readyWeeks).toBeCloseTo(.433333333333333,6);
    expect(b.find(x=>x.specialty==="Eléctrica")!.readyWeeks).toBeCloseTo(.233333333333333,6);
    expect(b.find(x=>x.specialty==="Instrumentación")!.readyWeeks).toBeCloseTo(.233333333333333,6);
  });
  it("integra el lote 07 sin alterar la base y detecta su copia exacta",()=>{
    const lot=buildCohort([...data.history,...data.lot]);
    expect(lot.quality.received).toBe(1591);
    expect(lot.quality.exactDuplicates).toBe(1);
    expect(lot.quality.treated).toHaveLength(1484);
    expect(lot.metrics.alerts).toBe(328);
    expect(lot.metrics.downtime).toBeCloseTo(2586.5,6);
    expect(lot.metrics.cost).toBe(513150484);
    expect(lot.metrics.modes).toBe(42);
    expect(lot.metrics.pending).toBe(56);
    expect(result.metrics.alerts).toBe(327);
  });
  it("mantiene los denominadores ausentes como no estimables y no divide por cero",()=>{
    const empty=pilotIndicators({operation:[],failures:[]});
    expect(empty).toHaveLength(0);
    const zero=pilotIndicators({operation:[{Equipo:"A",Horas_requeridas:0,Horas_marcha:0,Horas_indisponibles_en_ventana:0}],failures:[]});
    expect(zero[0].availability).toBeNull();
    expect(zero[0].rate).toBeNull();
  });

  it("interpreta números chilenos y fechas DD-MM-AAAA sin invertir día y mes",()=>{
    expect(n("2.580,5")).toBe(2580.5);
    expect(n("1.200.000")).toBe(1200000);
    expect(new Date(dateValue("'01-02-2025 08:00")!).getUTCMonth()).toBe(1);
  });
  it("los acumulados de Pareto terminan en 100%",()=>{
    const rows=pareto(result.cohort,"frequency");
    expect(rows.at(-1)!.cumulative).toBeCloseTo(1,10);
  });
});
