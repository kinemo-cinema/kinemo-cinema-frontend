<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { BaseApi } from '../../../shared/infrastructure/base-api.js';

const { t } = useI18n();
const api = new BaseApi();
const users = ref([]);
const error = ref('');
const load = async () => {
  users.value = (await api.http.get('/users')).data;
};
onMounted(async () => {
  try { await load(); } catch (failure) { error.value = failure.message; }
});
</script>

<template>
  <section class="accounts">
    <h1>{{ t('accounts.title') }}</h1>
    <p>{{ t('accounts.description') }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <table>
      <thead><tr><th>{{ t('authentication.username') }}</th><th>{{ t('accounts.role') }}</th></tr></thead>
      <tbody>
        <tr v-for="user in users" :key="user.id">
          <td>{{ user.username }}</td>
          <td>{{ t(user.role === 'Manager' ? 'roles.manager.title' : 'roles.technician.title') }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.accounts { max-width: 800px; margin: 2rem auto; padding: 1.5rem; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 1rem; border-bottom: 1px solid #555; }
</style>
