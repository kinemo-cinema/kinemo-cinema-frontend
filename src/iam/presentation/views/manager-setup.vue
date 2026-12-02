<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { BaseApi } from '../../../shared/infrastructure/base-api.js'
import { clearSession } from '../../application/session.js'

const { locale } = useI18n()
const isSpanish = computed(() => locale.value.startsWith('es'))
const tr = (es, en) => isSpanish.value ? es : en
const code = window.location.hash.slice(1)
window.history.replaceState(window.history.state, '', window.location.pathname)
clearSession()
const email = ref('')
const password = ref('')
const confirmation = ref('')
const showPassword = ref(false)
const busy = ref(false)
const error = ref('')
const complete = ref(false)
const submit = async () => {
  if (busy.value || complete.value || code.length !== 64) return
  error.value = ''
  if (password.value.length < 10 || new TextEncoder().encode(password.value).length > 72) {
    error.value = tr('La contraseña debe tener al menos 10 caracteres y un máximo de 72 bytes.', 'Password must have at least 10 characters and at most 72 bytes.')
    return
  }
  if (password.value !== confirmation.value) {
    error.value = tr('Las contraseñas no coinciden.', 'Passwords do not match.')
    return
  }
  busy.value = true
  try {
    await new BaseApi().http.post('/users/manager-password', { code, username: email.value.trim(), password: password.value }, { timeout: 90000 })
    password.value = ''
    confirmation.value = ''
    complete.value = true
  } catch (failure) {
    error.value = failure.response ? failure.message : tr('No se pudo confirmar la activación. Intenta iniciar sesión antes de volver a usar el enlace.', 'Activation could not be confirmed. Try signing in before reusing the link.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <main class="login-content">
      <section class="login-card">
        <div class="login-heading">
          <div class="brand">Kinemo<span>.</span></div>
          <h1>{{ tr('Activar cuenta de gerente', 'Activate manager account') }}</h1>
          <p>{{ tr('Configura tus credenciales de administración.', 'Set up your management credentials.') }}</p>
        </div>
        <template v-if="complete">
          <p class="success-message" role="status">{{ tr('Cuenta activada. Ya puedes iniciar sesión.', 'Account activated. You can now sign in.') }}</p>
          <router-link class="sign-in-button" to="/">{{ tr('Iniciar sesión', 'Sign in') }}</router-link>
        </template>
        <template v-else-if="code.length !== 64">
          <p class="error-message" role="alert">{{ tr('Abre el enlace privado de activación original.', 'Open your original private activation link.') }}</p>
          <router-link class="sign-in-button" to="/">{{ tr('Volver al inicio', 'Back to sign in') }}</router-link>
        </template>
        <form v-else @submit.prevent="submit">
          <div class="form-group">
            <label for="manager-email">{{ tr('Correo electrónico', 'Email address') }}</label>
            <div class="input-wrapper"><i class="pi pi-envelope input-icon"></i><input id="manager-email" v-model="email" type="email" autocomplete="username" required maxlength="100" :disabled="busy" /></div>
          </div>
          <div class="form-group">
            <label for="manager-password">{{ tr('Contraseña', 'Password') }}</label>
            <div class="input-wrapper password-input"><i class="pi pi-lock input-icon"></i><input id="manager-password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" required minlength="10" maxlength="72" :disabled="busy" /><button type="button" class="show-password" :aria-label="showPassword ? tr('Ocultar contraseña', 'Hide password') : tr('Mostrar contraseña', 'Show password')" @click="showPassword = !showPassword"><i :class="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'"></i></button></div>
            <small class="password-hint">{{ tr('Utiliza al menos 10 caracteres.', 'Use at least 10 characters.') }}</small>
          </div>
          <div class="form-group">
            <label for="manager-confirmation">{{ tr('Confirmar contraseña', 'Confirm password') }}</label>
            <div class="input-wrapper"><i class="pi pi-lock input-icon"></i><input id="manager-confirmation" v-model="confirmation" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" required minlength="10" maxlength="72" :disabled="busy" /></div>
          </div>
          <p v-if="error" class="error-message" role="alert">{{ error }}</p>
          <button class="sign-in-button" type="submit" :disabled="busy">{{ busy ? tr('Guardando...', 'Saving...') : tr('Activar cuenta', 'Activate account') }}</button>
        </form>
      </section>
      <footer class="login-footer"><div class="language-options"><button type="button" :class="{ active: isSpanish }" @click="locale = 'es'">Español</button><span>·</span><button type="button" :class="{ active: !isSpanish }" @click="locale = 'en'">English</button></div><p>© 2026 Kinemo. 4D Cinema Technology.</p></footer>
    </main>
  </div>
</template>
<style scoped>
.login-page {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
      radial-gradient(
          ellipse at 50% 25%,
          rgba(139, 92, 246, 0.09),
          transparent 50%
      ),
      #10111b;
  color: #f4f4f7;
  font-family: Inter, Arial, sans-serif;
}

.login-content {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  box-sizing: border-box;
}

.login-card {
  width: 100%;
  max-width: 390px;
  padding: 30px;
  box-sizing: border-box;
  background: #191a27;
  border: 1px solid #303040;
  border-radius: 16px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
}

.login-heading {
  text-align: center;
  margin-bottom: 26px;
}

.brand {
  color: #b49afa;
  font-size: 28px;
  font-weight: 750;
  letter-spacing: -1px;
  margin-bottom: 22px;
}

.brand span {
  color: #2dd4bf;
}

.login-heading h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 650;
  letter-spacing: -0.4px;
}

.login-heading p {
  margin: 9px 0 0;
  color: #9d9daf;
  font-size: 13px;
  line-height: 1.6;
}

.form-group {
  margin-bottom: 18px;
  text-align: left;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #d9d9e4;
  font-size: 12px;
  font-weight: 600;
}

.input-wrapper {
  position: relative;
}

.input-icon {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  color: #89899e;
  font-size: 13px;
  pointer-events: none;
}

.form-group input {
  width: 100%;
  height: 44px;
  padding: 0 12px 0 36px;
  box-sizing: border-box;
  background: #12131e;
  border: 1px solid #39394c;
  border-radius: 8px;
  color: #f4f4f7;
  outline: none;
  font-family: inherit;
  font-size: 13px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.form-group input::placeholder {
  color: #85859a;
}

.form-group input:focus {
  border-color: #a78bfa;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
}

.password-input input {
  padding-right: 42px;
}

.show-password {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  padding: 4px;
  color: #9393a8;
  background: transparent;
  border: none;
  cursor: pointer;
}

.show-password:hover {
  color: #c4b5fd;
}

.sign-in-button {
  width: 100%;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 5px;
  padding: 10px;
  color: #ffffff;
  background: #7955c7;
  border: none;
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.sign-in-button:hover:not(:disabled) {
  background: #8966d7;
}

.separator {
  height: 1px;
  background: #303040;
  margin: 22px 0;
}

.account-section,
.subscription-section {
  text-align: center;
}

.account-section p,
.subscription-section p {
  margin: 0 0 12px;
  color: #a6a6b8;
  font-size: 12px;
  line-height: 1.6;
}

.secondary-button {
  width: 100%;
  min-height: 39px;
  padding: 9px 12px;
  color: #c4b5fd;
  background: transparent;
  border: 1px solid #62518b;
  border-radius: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.secondary-button:hover:not(:disabled) {
  background: rgba(139, 92, 246, 0.1);
}

.subscription-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0;
  background: transparent;
  border: none;
  color: #b49afa;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.subscription-button i {
  font-size: 10px;
}

.subscription-button:hover {
  color: #ddd0ff;
}

.account-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 22px;
  padding: 12px;
  background: rgba(45, 212, 191, 0.06);
  border: 1px solid #31534f;
  border-radius: 8px;
  color: #5eead4;
  text-align: center;
}

.account-info strong {
  font-size: 12px;
  font-weight: 600;
}

.account-info p {
  margin: 4px 0 0;
  color: #a6b9b8;
  font-size: 11px;
  line-height: 1.5;
}

.password-hint {
  display: block;
  margin-top: 7px;
  color: #9d9daf;
  font-size: 11px;
}

.error-message,
.success-message {
  padding: 11px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.5;
  text-align: center;
}

.error-message {
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
}

.success-message {
  color: #5eead4;
  background: rgba(45, 212, 191, 0.08);
  border: 1px solid #31534f;
}

.status-message {
  color: #b49afa;
  font-size: 12px;
  text-align: center;
}

button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

button:focus-visible {
  outline: 2px solid #b49afa;
  outline-offset: 3px;
}

.login-footer {
  margin-top: 24px;
  text-align: center;
  color: #85859a;
  font-size: 11px;
}

.login-footer p {
  margin: 12px 0 0;
}

.language-options {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}

.language-options button {
  padding: 0;
  background: transparent;
  border: none;
  color: #9393a8;
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
}

.language-options button.active {
  color: #c4b5fd;
  font-weight: 600;
}

@media (max-width: 480px) {
  .login-card {
    padding: 25px 22px;
  }

  .login-content {
    padding: 24px 16px;
  }

  .brand {
    font-size: 25px;
  }
}

.sign-in-button { text-decoration: none; box-sizing: border-box; }
</style>
