export type Row = Record<string, any>;
export type CaseData = {
  history: Row[]; cohort: Row[]; operation: Row[]; failures: Row[]; assets: Row[];
  workOrders: Row[]; capacity: Row[]; treatments: Row[]; lot: Row[]; fmeca: Row[];
  pareto: Row[]; fmecaDetails: Row[]; rcm: Row[]; program: Row[]; validation: Row[]; lotValidation: Row[]; controlOT: Row[]; controlProgram: Row[]; followUp: Row[];
};
export type QualityResult = { received: number; exactDuplicates: number; invalidChronology: number; missingDates:number; invalidDates:number; downtimeExceedsDuration:number; treated: Row[]; excluded: Row[] };
export type Metrics = { alerts: number; downtime: number; cost: number; modes: number; pending: number; rows: number };
