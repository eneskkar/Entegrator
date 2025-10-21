type C = Record<string, number>;
const c: C = {
  job_started_total: 0,
  job_success_total: 0,
  job_failed_total: 0,
  job_dead_total: 0,
  job_retry_total: 0
};
const perChannel: Record<string, C> = {};

function inc(name: keyof C, channel?: string) {
  c[name]++; if (channel) { perChannel[channel] ??= { ...c, job_started_total:0, job_success_total:0, job_failed_total:0, job_dead_total:0, job_retry_total:0 }; perChannel[channel][name]++; }
}
export const Metrics = { inc, export() {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(c)) lines.push(`entegrator_${k} ${v}`);
  for (const [ch, rec] of Object.entries(perChannel)) {
    for (const [k, v] of Object.entries(rec)) lines.push(`entegrator_${k}{channel="${ch}"} ${v}`);
  }
  return lines.join("\n") + "\n";
}};
