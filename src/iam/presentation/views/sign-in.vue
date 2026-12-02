<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { AuthenticationApi } from '../../infrastructure/authentication-api.js'

const router = useRouter()
const route = useRoute()
const { t, locale } = useI18n()
const api = new AuthenticationApi()

const email = ref('')
const password = ref('')
const confirmation = ref('')
const showPassword = ref(false)
const errorMessage = ref('')
const busy = ref(false)
const creatingAccount = ref(false)
const needsReload = ref(false)

const isSpanish = computed(() => locale.value.startsWith('es'))
const tr = (es, en) => isSpanish.value ? es : en

const reloadPage = () => window.location.reload()

const signIn = async () => {
  if (busy.value) return

  errorMessage.value = ''
  needsReload.value = false

  if (!email.value.trim() || !password.value) {
    errorMessage.value = t('authentication.required')
    return
  }

  if (creatingAccount.value && (password.value.length < 10 || new TextEncoder().encode(password.value).length > 72)) {
    errorMessage.value = tr('La contraseña debe tener al menos 10 caracteres y un máximo de 72 bytes.', 'Password must have at least 10 characters and at most 72 bytes.')
    return
  }
  if (creatingAccount.value && password.value !== confirmation.value) {
    errorMessage.value = tr('Las contraseñas no coinciden.', 'Passwords do not match.')
    return
  }
  busy.value = true
  let authenticated = false

  try {
    if (creatingAccount.value) {
      await api.signUp(email.value.trim(), password.value)
    } else {
      await api.signIn(email.value.trim(), password.value)
    }

    authenticated = true

    const destination = route.query.redirect

    await router.replace(
        typeof destination === 'string' &&
        destination.startsWith('/') &&
        !destination.startsWith('//') &&
        destination !== '/'
            ? destination
            : '/dashboard'
    )
  } catch (error) {
    if (authenticated) {
      needsReload.value = true
      errorMessage.value = t('authentication.pageUnavailable')
    } else if (error.accountCreated) {
      creatingAccount.value = false
      errorMessage.value = t('authentication.createdSignIn')
    } else if (creatingAccount.value && !error.response) {
      creatingAccount.value = false
      errorMessage.value = t('authentication.registrationUnconfirmed')
    } else {
      errorMessage.value = error.response
          ? error.message
          : t('authentication.unavailable')
    }
  } finally {
    busy.value = false
  }
}

const toggleAccount = () => {
  creatingAccount.value = !creatingAccount.value
  errorMessage.value = ''
  password.value = ''
  confirmation.value = ''
  showPassword.value = false
  needsReload.value = false
}

const goToSubscription = () => {
  router.push('/subscriptions')
}
</script>

<template>
  <div class="login-page">
    <main class="login-content">
      <section class="login-card">
        <div class="login-heading">
          <div class="brand">Kinemo<span>.</span></div>

          <h1>
            {{
              creatingAccount
                  ? tr('Crea tu cuenta', 'Create your account')
                  : tr('Iniciar sesión', 'Sign in')
            }}
          </h1>

          <p>
            {{
              creatingAccount
                  ? tr(
                      'Accede a las herramientas operativas de Kinemo.',
                      'Access Kinemo’s operational tools.'
                  )
                  : tr(
                      'Gestiona la experiencia de tu cine.',
                      'Manage your cinema experience.'
                  )
            }}
          </p>
        </div>

        <div v-if="creatingAccount" class="account-info">
          <i class="pi pi-wrench"></i>
          <div>
            <strong>
              {{ tr('Cuenta de técnico', 'Technician account') }}
            </strong>
            <p>
              {{
                tr(
                    'Registro para el personal técnico y operativo.',
                    'Registration for technical and operational staff.'
                )
              }}
            </p>
          </div>
        </div>

        <p
            v-if="route.query.passwordChanged === '1'"
            class="success-message"
            role="status"
        >
          {{ t('passwordChange.success') }}
        </p>

        <form @submit.prevent="signIn">
          <div class="form-group">
            <label for="email">
              {{ tr('Correo electrónico', 'Email address') }}
            </label>

            <div class="input-wrapper">
              <i class="pi pi-envelope input-icon"></i>

              <input
                  id="email"
                  v-model="email"
                   :type="creatingAccount ? 'email' : 'text'"
                  inputmode="email"
                  :placeholder="tr('Ingresa tu correo', 'Enter your email')"
                  autocomplete="username"
                  required
                  maxlength="100"
                  :disabled="busy"
              />
            </div>
          </div>

          <div class="form-group">
            <label for="password">
              {{ t('authentication.password') }}
            </label>

            <div class="input-wrapper password-input">
              <i class="pi pi-lock input-icon"></i>

              <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  :placeholder="tr('Ingresa tu contraseña', 'Enter your password')"
                  :autocomplete="creatingAccount ? 'new-password' : 'current-password'"
                  required
                  :minlength="creatingAccount ? 10 : undefined"
                  maxlength="72"
                  :disabled="busy"
              />

              <button
                  type="button"
                  class="show-password"
                  :aria-label="t(showPassword ? 'authentication.hide' : 'authentication.show')"
                  @click="showPassword = !showPassword"
              >
                <i :class="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
              </button>
            </div>

            <small v-if="creatingAccount" class="password-hint">
              {{
                tr(
                    'Utiliza al menos 10 caracteres.',
                    'Use at least 10 characters.'
                )
              }}
            </small>
          </div>

          <div v-if="creatingAccount" class="form-group">
            <label for="confirmation">{{ tr('Confirmar contraseña', 'Confirm password') }}</label>
            <div class="input-wrapper">
              <i class="pi pi-lock input-icon"></i>
              <input id="confirmation" v-model="confirmation" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" required minlength="10" maxlength="72" :disabled="busy" :placeholder="tr('Repite tu contraseña', 'Repeat your password')" />
            </div>
          </div>

          <p
              v-if="errorMessage"
              class="error-message"
              role="alert"
          >
            {{ errorMessage }}
          </p>

          <p v-if="busy" class="status-message" role="status">
            {{ t('authentication.connecting') }}
          </p>

          <button
              v-if="needsReload"
              type="button"
              class="sign-in-button"
              @click="reloadPage"
          >
            {{ t('authentication.reload') }}
          </button>

          <button
              v-else
              type="submit"
              class="sign-in-button"
              :disabled="busy"
              :aria-busy="busy"
          >
            <i v-if="busy" class="pi pi-spin pi-spinner"></i>

            {{
              t(
                  busy
                      ? 'authentication.wait'
                      : creatingAccount
                          ? 'authentication.create'
                          : 'authentication.signIn'
              )
            }}
          </button>
        </form>

        <div class="separator"></div>

        <div class="account-section">
          <template v-if="!creatingAccount">
            <p>
              {{ tr('¿Eres técnico de un cine?', 'Are you a cinema technician?') }}
            </p>

            <button
                type="button"
                class="secondary-button"
                :disabled="busy || needsReload"
                @click="toggleAccount"
            >
              {{ tr('Crear una cuenta', 'Create an account') }}
            </button>
          </template>

          <template v-else>
            <p>
              {{ tr('¿Ya tienes una cuenta?', 'Already have an account?') }}
            </p>

            <button
                type="button"
                class="secondary-button"
                :disabled="busy || needsReload"
                @click="toggleAccount"
            >
              {{ tr('Volver a iniciar sesión', 'Back to sign in') }}
            </button>
          </template>
        </div>

        <div class="separator"></div>

        <div class="subscription-section">
          <p>
            {{
              tr(
                  '¿Quieres implementar Kinemo en tu cine?',
                  'Want to bring Kinemo to your cinema?'
              )
            }}
          </p>

          <button
              type="button"
              class="subscription-button"
              :disabled="busy || needsReload"
              @click="goToSubscription"
          >
            {{ tr('Explorar planes de suscripción', 'Explore subscription plans') }}
            <i class="pi pi-arrow-right"></i>
          </button>
        </div>
      </section>

      <footer class="login-footer">
        <div class="language-options">
          <button
              type="button"
              :class="{ active: isSpanish }"
              @click="locale = 'es'"
          >
            Español
          </button>

          <span>·</span>

          <button
              type="button"
              :class="{ active: !isSpanish }"
              @click="locale = 'en'"
          >
            English
          </button>
        </div>

        <p>© 2026 Kinemo. 4D Cinema Technology.</p>
      </footer>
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
</style>
