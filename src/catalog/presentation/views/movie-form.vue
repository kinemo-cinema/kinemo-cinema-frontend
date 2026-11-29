<script setup>
import {useRoute, useRouter} from "vue-router";
import {useI18n} from "vue-i18n";
import useCatalogStore from "../../application/catalog.store.js";
import {computed, onMounted, ref} from "vue";
import {Movie} from "../../domain/model/movie.entity.js";
import {storeToRefs} from "pinia";
import { BaseApi } from "../../../shared/infrastructure/base-api.js";

const {t} = useI18n();
const route = useRoute();
const router = useRouter();
const store = useCatalogStore();

const {errors, genres} = storeToRefs(store);
const {addMovie, updateMovie, fetchMovies, fetchGenres} = store;
const saving = ref(false);
const validationError = ref('');
const suggestions = ref([]);
const lookupBusy = ref(false);
const lookupError = ref('');
const catalog = new BaseApi();

const findMovie = async () => {
  if (lookupBusy.value || form.value.title.trim().length < 2) return;
  lookupBusy.value = true;
  lookupError.value = '';
  try {
    const response = await catalog.http.get('/movie-catalog/suggestions', { params: { term: form.value.title.trim() } });
    suggestions.value = response.data;
    if (!suggestions.value.length) lookupError.value = t('movie.lookup-empty');
  } catch (error) {
    lookupError.value = error.message;
  } finally {
    lookupBusy.value = false;
  }
};

const selectSuggestion = suggestion => {
  form.value.title = suggestion.title;
  if (suggestion.durationMinutes >= 1 && suggestion.durationMinutes <= 600)
    form.value.durationMinutes = suggestion.durationMinutes;
  suggestions.value = [];
};

const form = ref({
  title: '',
  durationMinutes: 0,
  genreId: null,
});
const isEdit = computed(() => !!route.params.id);

onMounted(async () => {
  if (!store.genresLoaded) await fetchGenres();
  if (isEdit.value) {
    if (!store.moviesLoaded) await fetchMovies();
    const movie = getMovieById(route.params.id);
    if (movie) {
      form.value.title = movie.getTitle();
      form.value.durationMinutes = movie.getDuration().getMinutes();
      form.value.genreId = movie.getGenreId()
    } else router.push({name: 'catalog-movies'});
  }
});



function getMovieById(id) {
  return store.getMovieById(id);
}



const saveMovie = async () => {
  if (saving.value) return;
  validationError.value = '';
  if (!form.value.title.trim() || !Number.isInteger(form.value.durationMinutes) || form.value.durationMinutes < 1 || form.value.durationMinutes > 600 || form.value.genreId === null) {
    validationError.value = t('movie.validation-required');
    return;
  }
  saving.value = true;
  try {
  const existing = isEdit.value ? getMovieById(route.params.id) : null;

  const movie = new Movie({
    id: existing ? existing.getId() : null,
    title: form.value.title.trim(),
    durationMinutes: form.value.durationMinutes,
    genreId: form.value.genreId,    status: existing ? existing.getStatusAsString() : 'ACTIVE',
    originalMovieId: existing ? existing.getOriginalMovieId() : null,
    createdAt: existing ? existing.getCreatedAtFormated() : null,
    updatedAt: null,

  });
  if (isEdit.value) await updateMovie(movie); else await addMovie(movie);
  navigateBack();
  } catch {  } finally {
    saving.value = false;
  }
};


const navigateBack = () => {
  router.push({name: 'catalog-movies'});
};

</script>

<template>
  <div class="p-4">
    <h1>{{ isEdit ? t('movie.edit-title') : t('movie.new-title') }}</h1>

    <form @submit.prevent="saveMovie">
      <div v-if="!isEdit" class="mb-3">
        <pv-button type="button" :label="t('movie.lookup')" :loading="lookupBusy"
          :disabled="form.title.trim().length < 2 || lookupBusy" @click="findMovie" />
        <p v-if="lookupError" role="alert">{{ lookupError }}</p>
        <ul v-if="suggestions.length">
          <li v-for="suggestion in suggestions" :key="suggestion.sourceUrl || suggestion.title">
            <button type="button" @click="selectSuggestion(suggestion)">{{ suggestion.title }}</button>
            <a v-if="suggestion.sourceUrl" :href="suggestion.sourceUrl" target="_blank" rel="noopener noreferrer">iTunes</a>
          </li>
        </ul>
      </div>
      <div class="field mb-3">
        <label for="title">{{ t('movie.title') }}</label>
        <pv-input-text
            id="title"
            v-model="form.title"
            class="w-full"
            required/>
      </div>

      <div class="field mb-3">
        <label for="duration">{{ t('movie.duration') }}</label>
        <input
            id="duration"
            v-model.number="form.durationMinutes"
            type="number"
            class="p-inputtext p-component w-full"
            min="1"
            max="600"
            step="1"
            required/>
      </div>

      <div class="field mb-3">
        <label for="genre">{{ t('movie.genre') }}</label>
        <pv-select
            id="genre"
            v-model="form.genreId"
            :options="genres"
            optionLabel="name"
            optionValue="id"
            :placeholder="t('movie.select-genre')"
            class="w-full"
            required/>
      </div>

      <pv-button
          type="submit"
          :loading="saving"
          :disabled="saving"
          :label="t('movie.save')"
          icon="pi pi-save"/>

      <pv-button
          :label="t('movie.cancel')"
          severity="secondary"
          class="ml-2"
          @click="navigateBack"/>
    </form>

    <p v-if="validationError" role="alert" class="text-red-500 mt-3">{{ validationError }}</p>
    <div v-if="errors.length" role="alert" class="text-red-500 mt-3">
      {{ t('errors.occurred') }}: {{ errors.map(e => e.message).join(', ') }}
    </div>
  </div>
</template>

<style scoped>

</style>
