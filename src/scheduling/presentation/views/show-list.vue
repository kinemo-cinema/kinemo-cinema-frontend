<script setup>
import {useI18n} from "vue-i18n";
import {useRouter} from "vue-router";
import {useConfirm} from "primevue";
import {storeToRefs} from "pinia";
import useSchedulingStore from "../../application/scheduling.store.js";
import useCatalogStore from "../../../catalog/application/catalog.store.js";
import {onMounted,computed,ref} from "vue";

const { t, locale } = useI18n();
const tr=(es,en)=>locale.value.startsWith("es")?es:en;
const router = useRouter();
const confirm = useConfirm();
const schedulingStore = useSchedulingStore();
const catalogStore = useCatalogStore();

const { shows, showsLoaded, rooms, roomsLoaded, errors } = storeToRefs(schedulingStore);
const { movies, moviesLoaded } = storeToRefs(catalogStore);

const { fetchShows, fetchRooms, deleteShow } = schedulingStore;
const { fetchMovies } = catalogStore;

onMounted(() => {
  fetchShows();
  fetchRooms();
  fetchMovies();
});


const getMovieTitle = (movieId) => {
  const movie = catalogStore.getMovieById(movieId);
  return movie ? movie.getTitle() : '—';
};


const getRoomName = (roomId) => {
  const room = schedulingStore.getRoomById(roomId);
  return room ? room.getName() : '—';
};


const formatSchedule = (show) => {
  const start = show.getStartTime().toDate();
  const end = show.getEndTime().toDate();
  const opts = { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' };
  return `${start.toLocaleString(undefined, opts)} → ${end.toLocaleString(undefined, opts)}`;
};


const navigateToNew = () => {
  router.push({ name: 'scheduling-show-new' });
};


const navigateToEdit = (id) => {
  router.push({ name: 'scheduling-show-edit', params: { id } });
};


const confirmDelete = (show) => {
  confirm.require({
    message: tr('¿Cancelar esta función?','Cancel this show?'),
    header: tr('Cancelar función','Cancel show'),
    icon: 'pi pi-exclamation-triangle',
    accept: () => { deleteShow(show); },
  });
};

const search=ref(''), roomFilter=ref(''), statusFilter=ref(''), movieFilter=ref('');
const statuses=['SCHEDULED','CONFIRMED','RESCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED'];
const statusLabel=s=>({SCHEDULED:tr('Programada','Scheduled'),CONFIRMED:tr('Confirmada','Confirmed'),RESCHEDULED:tr('Reprogramada','Rescheduled'),IN_PROGRESS:tr('En ejecución','In progress'),COMPLETED:tr('Finalizada','Completed'),CANCELLED:tr('Cancelada','Cancelled')})[s]??s;
const planned=s=>['SCHEDULED','CONFIRMED','RESCHEDULED'].includes(s.getStatusAsString());
const filtered=computed(()=>shows.value.filter(s=>(!roomFilter.value||String(s.getRoomId())===roomFilter.value)&&(!movieFilter.value||String(s.getMovieId())===movieFilter.value)&&(!statusFilter.value||s.getStatusAsString()===statusFilter.value)&&`${getMovieTitle(s.getMovieId())} ${getRoomName(s.getRoomId())} ${s.getId()}`.toLowerCase().includes(search.value.toLowerCase())));
</script>
<template><section><div class="kc-stats ks-stats"><div><small>{{tr('Programadas','Scheduled')}}</small><strong>{{shows.filter(planned).length}}</strong></div><div><small>{{tr('En ejecución','In progress')}}</small><strong>{{shows.filter(s=>s.getStatusAsString()==='IN_PROGRESS').length}}</strong></div><div><small>{{tr('Finalizadas','Completed')}}</small><strong>{{shows.filter(s=>s.getStatusAsString()==='COMPLETED').length}}</strong></div><div><small>{{tr('Canceladas','Cancelled')}}</small><strong>{{shows.filter(s=>s.getStatusAsString()==='CANCELLED').length}}</strong></div></div><div class="kc-panel"><header class="kc-head"><div><h2>{{tr('Programación de funciones','Show schedule')}}</h2><p>{{tr('Consulta y administra tus funciones.','View and manage your shows.')}}</p></div><button class="kc-primary" @click="navigateToNew">+ {{tr('Nueva función','New show')}}</button></header><div class="kc-tools"><input v-model="search" :placeholder="tr('Buscar función...','Search shows...')"/><select v-model="movieFilter"><option value="">{{tr('Todas las películas','All movies')}}</option><option v-for="m in movies" :key="m.getId()" :value="String(m.getId())">{{m.getTitle()}}</option></select><select v-model="roomFilter"><option value="">{{tr('Todas las salas','All rooms')}}</option><option v-for="r in rooms" :key="r.getId()" :value="String(r.getId())">{{r.getName()}}</option></select><select v-model="statusFilter"><option value="">{{tr('Todos los estados','All statuses')}}</option><option v-for="s in statuses" :key="s" :value="s">{{statusLabel(s)}}</option></select><button @click="fetchShows" :title="tr('Actualizar','Refresh')"><i class="pi pi-refresh"/></button></div><p v-if="errors.length" class="kc-error">{{errors.map(e=>e.response?.data?.title??e.message).join(', ')}}</p><p v-if="!showsLoaded&&!errors.length">{{tr('Cargando...','Loading...')}}</p><div class="kc-scroll"><table><thead><tr><th>{{tr('Película','Movie')}}</th><th>{{tr('Sala','Room')}}</th><th>{{tr('Horario','Schedule')}}</th><th>{{tr('Estado','Status')}}</th><th>{{tr('Acciones','Actions')}}</th></tr></thead><tbody><tr v-for="s in filtered" :key="s.getId()"><td><b>{{getMovieTitle(s.getMovieId())}}</b><small class="ks-id">#{{s.getId()}}</small></td><td>{{getRoomName(s.getRoomId())}}</td><td>{{formatSchedule(s)}}</td><td><span :class="['kc-status',{active:planned(s)||s.getStatusAsString()==='IN_PROGRESS'}]">{{statusLabel(s.getStatusAsString())}}</span></td><td><div v-if="planned(s)" class="ks-actions"><button class="kc-icon" :title="tr('Editar horario','Edit schedule')" @click="navigateToEdit(s.getId())"><i class="pi pi-pencil"/></button><button class="kc-icon" :title="tr('Cancelar función','Cancel show')" @click="confirmDelete(s)"><i class="pi pi-times"/></button></div><span v-else>—</span></td></tr></tbody></table></div><p v-if="showsLoaded&&!filtered.length">{{tr('No hay funciones.','No shows found.')}}</p><pv-confirm-dialog/></div></section></template>
