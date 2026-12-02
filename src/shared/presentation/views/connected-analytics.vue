<script setup>
import { onMounted, ref } from 'vue';
import { useBackend } from '../../application/use-backend.js';
import BackendRecords from '../components/backend-records.vue';
const { busy, error, run } = useBackend();
const dashboard = ref(null);
const report = ref(null);
const period = ref({ start: '', end: '' });
const reportType = ref('Operational');
const format = ref('PDF');
const dashboardId = ref(null);
const reportId = ref(null);
const latest = () => run(async http => { try { dashboard.value = (await http.get('/analytics/dashboards/latest')).data; } catch (failure) { if (failure.response?.status === 404) dashboard.value = null; else throw failure; } });
const parseDate = (value, end = false) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date.getFullYear() !== Number(year) || date.getMonth() + 1 !== Number(month) || date.getDate() !== Number(day)) return null;
  if (end) date.setHours(23, 59, 59, 999);
  return date;
};
const generate = type => {
  const start = parseDate(period.value.start);
  const end = parseDate(period.value.end, true);
  if (!start || !end || end < start) { error.value = 'Selecciona un período válido.'; return; }
  return run(async http => {
    const payload = { periodStart: start.toISOString(), periodEnd: end.toISOString() };
    if (type === 'reports') Object.assign(payload, { reportType: reportType.value, format: format.value });
    const { data } = await http.post(`/analytics/${type}`, payload);
    if (type === 'reports') report.value = data; else dashboard.value = data;
  });
};
const lookup = type => run(async http => { if (type === 'reports') report.value = (await http.get(`/analytics/reports/${reportId.value}`)).data; else dashboard.value = (await http.get(`/analytics/dashboards/${dashboardId.value}`)).data; });
onMounted(latest);
</script>
<template>
  <section class="backend-page kin-module management"><div class="kin-hero"><small>BC08 · KINEMO</small><h2>Analytics</h2><p>Indicadores y reportes</p></div>
    <p>Utilización y horas planificadas según las funciones guardadas del período. Los incidentes corresponden a paradas de emergencia registradas; no incluyen mantenimiento.</p>
    <header><h1>Analytics</h1><button :disabled="busy" @click="latest">Último dashboard</button></header>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="busy" role="status">Procesando...</p>
    <form @submit.prevent="generate('dashboards')"><label>Inicio<input v-model="period.start" type="text" placeholder="DD/MM/YYYY" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxlength="10" required /></label><label>Fin<input v-model="period.end" type="text" placeholder="DD/MM/YYYY" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxlength="10" required /></label><button :disabled="busy">Generar dashboard</button></form>
    <p v-if="!dashboard && !busy && !error">No hay un dashboard generado.</p><BackendRecords v-if="dashboard" :value="dashboard" />
    <form @submit.prevent="lookup('dashboards')"><label>ID de dashboard<input v-model.number="dashboardId" type="number" min="1" required /></label><button :disabled="busy">Consultar dashboard</button></form>
    <h2>Reportes</h2><form @submit.prevent="generate('reports')"><label>Tipo<select translate="no" v-model="reportType"><option value="Operational">Operational</option><option value="Maintenance">Maintenance</option><option value="RoomPerformance">RoomPerformance</option></select></label><label>Formato<select translate="no" v-model="format"><option value="PDF">PDF</option><option value="CSV">CSV</option></select></label><button :disabled="busy">Generar reporte del período</button></form>
    <form @submit.prevent="lookup('reports')"><label>ID de reporte<input v-model.number="reportId" type="number" min="1" required /></label><button :disabled="busy">Consultar reporte</button></form><BackendRecords v-if="report" :value="report" />
  </section>
</template>
