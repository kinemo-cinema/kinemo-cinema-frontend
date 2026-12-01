<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { BaseApi } from '../../../shared/infrastructure/base-api.js';
import { clearSession } from '../../application/session.js';

const { t } = useI18n();
const router = useRouter();
const currentPassword = ref('');
const newPassword = ref('');
const confirmation = ref('');
const busy = ref(false);
const error = ref('');
const submit = async () => {
  if (busy.value) return;
  error.value = '';
  if (newPassword.value !== confirmation.value) {
    error.value = t('passwordChange.mismatch');
    return;
  }
  busy.value = true;
  try {
    await new BaseApi().http.patch('/users/me/password', {
      currentPassword: currentPassword.value, newPassword: newPassword.value
    });
    currentPassword.value = '';
    newPassword.value = '';
    confirmation.value = '';
    clearSession();
    await router.replace({ name: 'sign-in', query: { passwordChanged: '1' } });
  } catch (failure) { error.value = failure.message; }
  finally { busy.value = false; }
};
</script>

<template>
  <section class="password-change">
    <h1>{{ t('passwordChange.title') }}</h1>
    <p>{{ t('passwordChange.description') }}</p>
    <form @submit.prevent="submit">
      <label for="current-password">{{ t('passwordChange.current') }}</label>
      <input id="current-password" v-model="currentPassword" type="password" autocomplete="current-password" required maxlength="72" />
      <label for="new-password">{{ t('passwordChange.new') }}</label>
      <input id="new-password" v-model="newPassword" type="password" autocomplete="new-password" required minlength="10" maxlength="72" />
      <label for="confirm-password">{{ t('passwordChange.confirm') }}</label>
      <input id="confirm-password" v-model="confirmation" type="password" autocomplete="new-password" required minlength="10" maxlength="72" />
      <p>{{ t('passwordChange.requirements') }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <button :disabled="busy">{{ t(busy ? 'authentication.wait' : 'passwordChange.save') }}</button>
    </form>
  </section>
</template>

<style scoped>
.password-change { max-width: 460px; margin: 2rem auto; padding: 1.5rem; }
form { display: flex; flex-direction: column; gap: .75rem; }
input, button { padding: .8rem; font: inherit; }
</style>
