<script setup>
import { ref } from 'vue';
import { BaseApi } from '../../../shared/infrastructure/base-api.js';
import { clearSession } from '../../application/session.js';

const code = window.location.hash.slice(1);
window.history.replaceState(window.history.state, '', window.location.pathname);
clearSession();
const password = ref('');
const confirmation = ref('');
const busy = ref(false);
const error = ref('');
const complete = ref(false);
const submit = async () => {
  error.value = '';
  if (password.value !== confirmation.value) {
    error.value = 'Las contraseñas no coinciden.';
    return;
  }
  busy.value = true;
  try {
    await new BaseApi().http.post('/users/manager-password', { code, password: password.value });
    password.value = '';
    confirmation.value = '';
    complete.value = true;
  } catch (failure) { error.value = failure.message; }
  finally { busy.value = false; }
};
</script>

<template>
  <main class="setup">
    <h1>Establecer contraseña del gerente</h1>
    <p>Cuenta: <strong>gerente@gmail.com</strong></p>
    <template v-if="complete">
      <p role="status">Tu contraseña quedó guardada. Ya puedes iniciar sesión.</p>
      <router-link to="/">Iniciar sesión</router-link>
    </template>
    <p v-else-if="code.length !== 64" role="alert">Abre el enlace privado de configuración para establecer tu contraseña.</p>
    <form v-else @submit.prevent="submit">
      <label>Nueva contraseña<input v-model="password" type="password" autocomplete="new-password" required minlength="10" maxlength="72" /></label>
      <label>Repetir contraseña<input v-model="confirmation" type="password" autocomplete="new-password" required minlength="10" maxlength="72" /></label>
      <p>Usa al menos 10 caracteres.</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <button :disabled="busy">{{ busy ? 'Guardando...' : 'Guardar mi contraseña' }}</button>
    </form>
  </main>
</template>

<style scoped>
.setup { max-width: 460px; margin: 4rem auto; padding: 2rem; }
form, label { display: flex; flex-direction: column; gap: .75rem; }
form { gap: 1.5rem; }
input, button { padding: .8rem; font: inherit; }
</style>
