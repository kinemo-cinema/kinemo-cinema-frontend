<script setup>
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import {storeToRefs} from "pinia";
import useSchedulingStore from "../../application/scheduling.store.js";
import useCatalogStore from "../../../catalog/application/catalog.store.js";
import {computed, onMounted, ref} from "vue";
import {Show} from "../../domain/model/show.entity.js";
import {ShowSchedule} from "../../domain/model/show-schedule.value-object.js";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const schedulingStore = useSchedulingStore();
const catalogStore = useCatalogStore();

const { errors, rooms } = storeToRefs(schedulingStore);
const { movies } = storeToRefs(catalogStore);

const { addShow, updateShow, fetchShows, fetchRooms, isRoomAvailable, getConflictingShows } = schedulingStore;
const { fetchMovies } = catalogStore;

const conflictMessage = ref('');
const saving = ref(false);

const form = ref({
  movieId: null,
  roomId: null,
  startLocal: '',
  endLocal: '',
  assignedProfessionalId: null,
});

function formatInput(event, separator, groups) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, groups.reduce((a, b) => a + b, 0));
  let offset = 0;
  const parts = groups.map(size => {
    const part = digits.slice(offset, offset + size);
    offset += size;
    return part;
  });
  const value = parts.filter(Boolean).join(separator);
  event.target.value = value;
  return value;
}

function updateDate(event, field) {
  const value = formatInput(event, '/', [2, 2, 4]);
  form.value[field] = value + 'T' + (form.value[field].split('T')[1] || '');
}

function updateTime(event, field) {
  const value = formatInput(event, ':', [2, 2]);
  form.value[field] = form.value[field].split('T')[0] + 'T' + value;
}

const isEdit = computed(() => !!route.params.id);


const movieOptions = computed(() =>
    movies.value
        .filter(m => m.canBeScheduled() || (isEdit.value && m.getId() === form.value.movieId))
        .map(m => ({ id: Number(m.getId()), title: m.getTitle() }))
);


const roomOptions = computed(() =>
    rooms.value
        .filter(r => r.isAvailable() || (isEdit.value && r.getId() === form.value.roomId))
        .map(r => ({ id: Number(r.getId()), name: r.getName() }))
);

onMounted(async () => {
  await Promise.all([fetchMovies(), fetchRooms(), fetchShows()]);

  if (isEdit.value) {
    const show = getShowById(route.params.id);
    if (show) {
      form.value.movieId = Number(show.getMovieId());
      form.value.roomId = Number(show.getRoomId());
      form.value.startLocal = toLocalInput(show.getStartTime().toDate());
      form.value.endLocal = toLocalInput(show.getEndTime().toDate());
      form.value.assignedProfessionalId = show.getAssignedProfessionalId();
    } else {
      router.push({ name: 'scheduling-shows' });
    }
  }
});


function getShowById(id) {
  return schedulingStore.getShowById(id);
}


function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}


function toISO(localValue) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})T(\d{2}):(\d{2})$/.exec(localValue);
  if (!match) throw new Error('Invalid date');
  const date = new Date(`${match[3]}-${match[2]}-${match[1]}T${match[4]}:${match[5]}`);
  if (toLocalInput(date) !== localValue) throw new Error('Invalid date');
  return date.toISOString();
}


function buildSchedule() {
  return new ShowSchedule(toISO(form.value.startLocal), toISO(form.value.endLocal));
}


const saveShow = async () => {
  if (saving.value) return;
  conflictMessage.value = '';
  if (!form.value.movieId || !form.value.roomId) { conflictMessage.value = t('show.select-movie') + ' / ' + t('show.select-room'); return; }

  let schedule;
  try {
    schedule = buildSchedule();
  } catch (_) {
    conflictMessage.value = t('show.invalid-window');
    return;
  }

  const excludeId = isEdit.value ? route.params.id : null;
  if (!isRoomAvailable(form.value.roomId, schedule, excludeId)) {
    const conflicting = getConflictingShows(form.value.roomId, schedule, excludeId);
    const names = conflicting
        .map(s => `#${s.getId()} (${s.getStartTimeAsISO()} → ${s.getEndTimeAsISO()})`)
        .join(', ');
    conflictMessage.value = t('show.room-conflict', { conflicts: names });
    return;
  }

  const existing = isEdit.value ? getShowById(route.params.id) : null;

  const show = new Show({
    id: existing ? existing.getId() : null,
    movieId: form.value.movieId,
    roomId: form.value.roomId,
    assignedProfessionalId: form.value.assignedProfessionalId,
    schedule: schedule,
    status: existing ? existing.getStatusAsString() : 'SCHEDULED',
    cancellationReason: existing ? existing.getCancellationReason() : null,
    createdAt: existing ? existing.getCreatedAtFormated() : null,
    updatedAt: null,
  });

  saving.value = true;
  try {
    if (isEdit.value) await updateShow(show); else await addShow(show);
    navigateBack();
  } catch {

  } finally {
    saving.value = false;
  }
};


const navigateBack = () => {
  router.push({ name: 'scheduling-shows' });
};
</script>

<template>
  <div class="kc-panel kc-form ks-form">
    <h2>{{ isEdit ? t('show.edit-title') : t('show.new-title') }}</h2>

    <form @submit.prevent="saveShow">
      <div class="field mb-3">
        <label for="movie">{{ t('show.movie') }}</label>
        <select id="movie" v-model.number="form.movieId" :disabled="isEdit" required translate="no"><option :value="null" disabled>{{ t('show.select-movie') }}</option><option v-for="item in movieOptions" :key="item.id" :value="item.id">{{ item.title }}</option></select>
      </div>

      <div class="field mb-3">
        <label for="room">{{ t('show.room') }}</label>
        <select id="room" v-model.number="form.roomId" :disabled="isEdit" required translate="no"><option :value="null" disabled>{{ t('show.select-room') }}</option><option v-for="item in roomOptions" :key="item.id" :value="item.id">{{ item.name }}</option></select>
      </div>

      <div class="field mb-3">
        <label for="start">{{ t('show.start-time') }}</label>
        <div class="ks-date-pair"><input id="start" :value="form.startLocal.split('T')[0]" @input="updateDate($event, 'startLocal')" placeholder="DD/MM/YYYY" inputmode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxlength="10" required/><input :value="form.startLocal.split('T')[1] || ''" @input="updateTime($event, 'startLocal')" placeholder="HH:mm" inputmode="numeric" aria-label="Time (24h)" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" required/></div>
      </div>

      <div class="field mb-3">
        <label for="end">{{ t('show.end-time') }}</label>
        <div class="ks-date-pair"><input id="end" :value="form.endLocal.split('T')[0]" @input="updateDate($event, 'endLocal')" placeholder="DD/MM/YYYY" inputmode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxlength="10" required/><input :value="form.endLocal.split('T')[1] || ''" @input="updateTime($event, 'endLocal')" placeholder="HH:mm" inputmode="numeric" aria-label="Time (24h)" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" required/></div>
      </div>

      <div class="field mb-3">
        <label for="professional">{{ t('show.assigned-professional') }}</label>
        <pv-input-number
            id="professional"
            v-model="form.assignedProfessionalId" :disabled="isEdit"
            class="w-full"
            :min="0"
            showButtons/>
      </div>

      <pv-button type="submit" :disabled="saving" :loading="saving" :label="t('show.save')" icon="pi pi-save"/>
      <pv-button :label="t('show.cancel')" severity="secondary" class="ml-2" @click="navigateBack"/>
    </form>

    <div v-if="conflictMessage" class="text-orange-500 mt-3">
      {{ conflictMessage }}
    </div>

    <div v-if="errors.length" class="text-red-500 mt-3">
      {{ t('errors.occurred') }}: {{ errors.map(e => e.message).join(', ') }}
    </div>
  </div>
</template>

<style scoped>
</style>