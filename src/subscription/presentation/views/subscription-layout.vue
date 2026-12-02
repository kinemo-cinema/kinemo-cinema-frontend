<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { BaseApi } from '../../../shared/infrastructure/base-api.js';
import '../subscription.css';
import { isManager } from '../../../iam/application/session.js';

const router = useRouter();
const { locale } = useI18n();
const api = new BaseApi();

const isSpanish = computed(() => locale.value.startsWith('es'));
const tr = (es, en) => isSpanish.value ? es : en;

const currentStep = ref(1);
const selectedPlan = ref(null);
const cinemaId = ref(null);
const cinemaName = ref('');
const cinemas = ref([]);
const cinemaMode = ref('new');
const cinemasLoading = ref(false);
const cinemasError = ref('');
const savedCinema = ref(null);
const chosenCinema = computed(() => cinemas.value.find(c => c.id === cinemaId.value));
const displayCinema = computed(() => savedCinema.value?.name || (cinemaMode.value === 'existing' ? chosenCinema.value?.name : cinemaName.value.trim()));
const displayId = computed(() => savedCinema.value?.id ?? (cinemaMode.value === 'existing' ? cinemaId.value : null));
const loadCinemas = async () => {
  if (!isManager()) return;
  cinemasLoading.value = true;
  cinemasError.value = '';
  try {
    const { data } = await api.http.get('/cinemas');
    cinemas.value = data.value ?? data;
  } catch (error) { cinemasError.value = error.message; }
  finally { cinemasLoading.value = false; }
};
const createdSubscription = ref(null);
const plans = ref([]);
const plansLoading = ref(true);
const plansError = ref('');
const formError = ref('');
const submitting = ref(false);
const paymentSimulated = ref(false);
const subscriptionRegistered = ref(false);

const planType = plan =>
    String(plan?.planType || plan?.name || '').toLowerCase();

const planContent = computed(() => ({
  starter: {
    icon: 'pi pi-video',
    description: tr(
        'Ideal para cines independientes que buscan digitalizar sus operaciones.',
        'Ideal for independent cinemas looking to digitalize their operations.'
    ),
    features: [
      tr('Catálogo de películas y contenido sensorial', 'Movie and sensory content catalog'),
      tr('Programación de funciones', 'Show scheduling'),
      tr('Gestión de salas y asientos', 'Room and seat management'),
      tr('Control de ejecución 4D', '4D execution control'),
      tr('Gestión de mantenimiento', 'Maintenance management'),
      tr('Reportes operativos', 'Operational reports')
    ],
    support: tr('Soporte estándar', 'Standard support')
  },
  growth: {
    icon: 'pi pi-chart-line',
    description: tr(
        'Diseñado para cines en crecimiento con mayores necesidades operativas.',
        'Designed for growing cinemas with greater operational needs.'
    ),
    features: [
      tr('Todos los beneficios de Starter', 'All Starter benefits'),
      tr('Gestión de múltiples salas', 'Multi-screen management'),
      tr('Análisis de rendimiento', 'Performance analytics'),
      tr('Integraciones de ticketing', 'Ticketing integrations'),
      tr('Reportes operativos avanzados', 'Advanced operational reports'),
      tr('Soporte prioritario', 'Priority support')
    ],
    support: tr('Soporte prioritario', 'Priority support')
  },
  enterprise: {
    icon: 'pi pi-building',
    description: tr(
        'Una solución para complejos cinematográficos de mayor capacidad.',
        'A solution for large-scale cinema complexes.'
    ),
    features: [
      tr('Todos los beneficios de Growth', 'All Growth benefits'),
      tr('Operaciones de mayor capacidad', 'Large-scale operations'),
      tr('Gestión centralizada de salas', 'Centralized screen management'),
      tr('Acompañamiento en la implementación', 'Implementation assistance'),
      tr('Capacitación personalizada', 'Personalized training'),
      tr('Soporte técnico dedicado', 'Dedicated technical support')
    ],
    support: tr('Soporte dedicado', 'Dedicated support')
  }
}));

const getContent = plan =>
    planContent.value[planType(plan)] || {
      icon: 'pi pi-box',
      description: tr(
          'Plan de suscripción Kinemo.',
          'Kinemo subscription plan.'
      ),
      features: [],
      support: '—'
    };

const isRecommended = plan => planType(plan) === 'growth';

const formatPrice = price =>
    new Intl.NumberFormat(isSpanish.value ? 'es-PE' : 'en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(Number(price));

const loadPlans = async () => {
  plansLoading.value = true;
  plansError.value = '';

  try {
    const { data } = await api.http.get('/subscription-plans');
    const records = data.value ?? data;

    plans.value = Array.isArray(records)
        ? [...records].sort((a, b) => a.price - b.price)
        : [];
  } catch {
    plansError.value = tr(
        'No se pudieron consultar los planes.',
        'Unable to load subscription plans.'
    );
  } finally {
    plansLoading.value = false;
  }
};

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
};

const choosePlan = plan => {
  selectedPlan.value = plan;
  currentStep.value = 2;
  formError.value = '';
  scrollToTop();
};

const backToPlans = () => {
  if (savedCinema.value) { cinemaMode.value = "existing"; cinemaId.value = savedCinema.value.id; savedCinema.value = null; }
  currentStep.value = 1;
  formError.value = '';
  scrollToTop();
};

const submitRequest = () => {
  if (submitting.value || !selectedPlan.value) return;

  formError.value = '';

  if (cinemaMode.value === 'existing' ? !chosenCinema.value : !cinemaName.value.trim() || cinemaName.value.trim().length > 150) {
    formError.value = tr(
        'Ingresa un nombre o selecciona un cine válido.',
        'Enter a name or select a valid cinema.'
    );
    return;
  }

  paymentSimulated.value = false;
  subscriptionRegistered.value = false;
  createdSubscription.value = null;
  currentStep.value = 3;
  scrollToTop();
};

const simulatePayment = () => {
  paymentSimulated.value = true;
  currentStep.value = 4;
  scrollToTop();
};

const registerSubscription = async () => {
  if (!isManager() || !paymentSimulated.value || submitting.value ||
      subscriptionRegistered.value || !selectedPlan.value) return;

  submitting.value = true;
  formError.value = '';

  try {
    if (cinemaMode.value === 'new' && !savedCinema.value) {
      const { data: cinema } = await api.http.post('/cinemas', { name: cinemaName.value.trim() });
      savedCinema.value = cinema;
      cinemas.value = [...cinemas.value, cinema];
    }
    const { data } = await api.http.post('/subscriptions', {
      cinemaId: displayId.value,
      planId: selectedPlan.value.id
    });

    createdSubscription.value = data;
    subscriptionRegistered.value = true;
  } catch (error) {
    formError.value =
        error.response?.data?.detail ||
        error.response?.data?.title || error.message ||
        tr(
            'No se pudo registrar la suscripción.',
            'Unable to register the subscription.'
        );
  } finally {
    submitting.value = false;
  }
};


const goToLogin = () => router.push('/');
const steps = computed(() => [tr('Elegir plan', 'Choose plan'), tr('Información', 'Information'), tr('Pago simulado', 'Simulated payment'), tr('Confirmación', 'Confirmation')]);
const goToManagement = () => router.push('/subscriptions/manage');

onMounted(() => { loadPlans(); loadCinemas(); });
</script>

<template>
  <div class="sb-public">
    <header class="sb-public-header">
      <router-link to="/" class="sb-brand">
        Kinemo<span>.</span>
      </router-link>

      <div class="sb-actions">
        <div class="sb-language">
          <button
              type="button"
              :class="{ 'sb-selected': !isSpanish }"
              @click="locale = 'en'"
          >
            EN
          </button>

          <button
              type="button"
              :class="{ 'sb-selected': isSpanish }"
              @click="locale = 'es'"
          >
            ES
          </button>
        </div>

        <button
            type="button"
            class="sb-button sb-secondary"
            :disabled="submitting"
            @click="goToLogin"
        >
          <i class="pi pi-sign-in"/>
          {{ tr('Iniciar sesión', 'Sign In') }}
        </button>
      </div>
    </header>

    <main class="sb-public-content">
      <div class="sb-steps checkout-steps">
        <template v-for="(step, index) in steps" :key="index">
          <div v-if="index" class="sb-step-line"/>
          <div class="sb-step" :class="{ 'sb-step-active': currentStep >= index + 1 }" :aria-current="currentStep === index + 1 ? 'step' : undefined">
            <span><i v-if="currentStep > index + 1" class="pi pi-check"/><template v-else>{{ index + 1 }}</template></span>
            {{ step }}
          </div>
        </template>
      </div>

      <template v-if="currentStep === 1">
        <section class="sb-public-heading sb-pricing-heading">
          <p class="sb-eyebrow">
            {{ tr('Planes Kinemo', 'Kinemo Plans') }}
          </p>

          <h1>
            {{ tr('Un plan para cada cine', 'A plan for every cinema') }}<span>.</span>
          </h1>

          <p>
            {{
              tr(
                  'Simplifica tus operaciones y lleva la experiencia 4D de tu cine al siguiente nivel.',
                  'Simplify your operations and take your cinema’s 4D experience to the next level.'
              )
            }}
          </p>

          <div class="sb-billing-label">
            <i class="pi pi-calendar"/>
            {{ tr('Suscripción mensual', 'Monthly subscription') }}
          </div>
        </section>

        <div v-if="plansError" class="sb-alert sb-error" role="alert">
          <i class="pi pi-exclamation-circle"/>
          {{ plansError }}

          <button
              type="button"
              class="sb-button sb-secondary"
              @click="loadPlans"
          >
            {{ tr('Reintentar', 'Retry') }}
          </button>
        </div>

        <div
            v-else-if="plansLoading || !plans.length"
            class="sb-card sb-empty"
        >
          <i :class="plansLoading ? 'pi pi-spin pi-spinner' : 'pi pi-box'"/>

          <h3>
            {{
              plansLoading
                  ? tr('Consultando planes...', 'Loading plans...')
                  : tr('No hay planes disponibles', 'No plans available')
            }}
          </h3>

          <p v-if="!plansLoading">
            {{
              tr(
                  'Los planes registrados aparecerán aquí.',
                  'Registered plans will appear here.'
              )
            }}
          </p>
        </div>

        <template v-else>
          <section class="sb-plans">
            <article
                v-for="plan in plans"
                :key="plan.id"
                class="sb-plan sb-pricing-card"
                :class="{ 'sb-plan-recommended': isRecommended(plan) }"
            >
              <div class="sb-plan-top">
                <div class="sb-module-icon">
                  <i :class="getContent(plan).icon"/>
                </div>

                <span
                    v-if="isRecommended(plan)"
                    class="sb-recommended-label"
                >
                  <i class="pi pi-star-fill"/>
                  {{ tr('Recomendado', 'Recommended') }}
                </span>
              </div>

              <div class="sb-plan-intro">
                <h2>{{ plan.name }}</h2>

                <p class="sb-plan-description">
                  {{ getContent(plan).description }}
                </p>
              </div>

              <div class="sb-price-section">
                <div class="sb-price-line">
                  <strong class="sb-price">
                    {{ formatPrice(plan.price) }}
                  </strong>

                  <span>{{ tr('/ mes', '/ month') }}</span>
                </div>

                <small>USD</small>
              </div>

              <button
                  type="button"
                  class="sb-button"
                  :class="isRecommended(plan) ? 'sb-primary' : 'sb-secondary'"
                  @click="choosePlan(plan)"
              >
                {{ tr('Elegir', 'Choose') }} {{ plan.name }}
                <i class="pi pi-arrow-right"/>
              </button>

              <div class="sb-plan-capacity">
                <i class="pi pi-desktop"/>

                <div>
                  <strong>
                    {{ tr('Hasta', 'Up to') }}
                    {{ plan.maxScreens }}
                    {{ tr('salas', 'screens') }}
                  </strong>

                  <small>
                    {{ tr('Capacidad del plan', 'Plan capacity') }}
                  </small>
                </div>
              </div>

              <div class="sb-benefits">
                <h3>{{ tr('Beneficios del plan', 'Plan benefits') }}</h3>

                <div
                    v-for="feature in getContent(plan).features"
                    :key="feature"
                    class="sb-benefit"
                >
                  <i class="pi pi-check"/>
                  <span>{{ feature }}</span>
                </div>
              </div>
            </article>
          </section>

          <section class="sb-trust">
            <div class="sb-trust-item">
              <i class="pi pi-shield"/>

              <div>
                <strong>
                  {{ tr('Seguridad en todos los planes', 'Safety in every plan') }}
                </strong>

                <p>
                  {{ tr('Control operativo y de emergencias.', 'Operational and emergency control.') }}
                </p>
              </div>
            </div>

            <div class="sb-trust-item">
              <i class="pi pi-chart-line"/>

              <div>
                <strong>
                  {{ tr('Crece con Kinemo', 'Grow with Kinemo') }}
                </strong>

                <p>
                  {{ tr('Cambia de plan según tus necesidades.', 'Change plans as your needs evolve.') }}
                </p>
              </div>
            </div>

            <div class="sb-trust-item">
              <i class="pi pi-cog"/>

              <div>
                <strong>
                  {{ tr('Gestión centralizada', 'Centralized management') }}
                </strong>

                <p>
                  {{ tr('Tus operaciones en una plataforma.', 'Your operations in one platform.') }}
                </p>
              </div>
            </div>
          </section>

        </template>

        <div class="sb-alert sb-info sb-payment-notice">
          <i class="pi pi-info-circle"/>

          {{
            tr(
                'Seleccionar un plan no genera ningún cargo. Los pagos aún no están habilitados.',
                'Selecting a plan does not generate any charges. Payments are not enabled yet.'
            )
          }}
        </div>
      </template>

      <template v-else-if="currentStep === 2 && selectedPlan">
        <section class="sb-public-heading">
          <p class="sb-eyebrow">
            {{ tr('Tu información', 'Your Information') }}
          </p>

          <h1>{{ tr('Configura tu cine', 'Configure your cinema') }}</h1>

          <p>
            {{
              tr(
                  'Registra un cine nuevo o selecciona uno existente.',
                  'Register a new cinema or select an existing one.'
              )
            }}
          </p>
        </section>

        <div class="sb-checkout">
          <article class="sb-card">
            <header class="sb-card-header">
              <div>
                <h2>{{ tr('Información del cine', 'Cinema Information') }}</h2>

                <p>
                  {{ tr('Completa los datos requeridos.', 'Complete the required information.') }}
                </p>
              </div>
            </header>

            <div class="sb-card-body">
              <form
                  class="sb-checkout-form"
                  @submit.prevent="submitRequest"
              >
                <div v-if="isManager()" class="sb-field">
                  <label for="cinema-mode">{{ tr('Tipo de registro', 'Registration type') }}</label>
                  <select id="cinema-mode" v-model="cinemaMode" class="sb-select" :disabled="!!savedCinema">
                    <option value="new">{{ tr('Nuevo cine', 'New cinema') }}</option>
                    <option value="existing">{{ tr('Cine existente', 'Existing cinema') }}</option>
                  </select>
                </div>
                <div v-if="cinemaMode === 'existing'" class="sb-field">
                  <label for="cinema-id">{{ tr('Seleccionar cine', 'Select cinema') }}</label>
                  <select id="cinema-id" v-model="cinemaId" class="sb-select" required :disabled="cinemasLoading">
                    <option :value="null" disabled>{{ tr('Selecciona un cine', 'Select a cinema') }}</option>
                    <option v-for="cinema in cinemas" :key="cinema.id" :value="cinema.id">#{{ cinema.id }} — {{ cinema.name }}</option>
                  </select>
                  <div v-if="cinemasError" class="sb-alert sb-error">{{ cinemasError }} <button type="button" class="sb-button sb-secondary" @click="loadCinemas">{{ tr('Reintentar', 'Retry') }}</button></div>
                </div>
                <div v-else class="sb-field">
                  <label for="cinema-name">{{ tr('Nombre del cine', 'Cinema name') }}</label>
                  <input id="cinema-name" v-model="cinemaName" class="sb-input" required maxlength="150" :disabled="!!savedCinema" placeholder="Kinemo Lima" />
                  <label>Cinema ID</label>
                  <input class="sb-input" readonly :value="displayId ?? tr('Asignación automática', 'Automatically assigned')" />
                </div>

                <div
                    v-if="formError"
                    class="sb-alert sb-error"
                    role="alert"
                >
                  <i class="pi pi-exclamation-circle"/>
                  {{ formError }}
                </div>

                <div class="sb-alert sb-info">
                  <i class="pi pi-info-circle"/>

                  {{
                    tr(
                        'No se realizará ningún cobro al registrar la suscripción.',
                        'No payment will be charged when registering your subscription.'
                    )
                  }}
                </div>

                <button
                    type="submit"
                    class="sb-button sb-primary"
                    :disabled="submitting"
                >
                  <i :class="submitting ? 'pi pi-spin pi-spinner' : 'pi pi-check'"/>

                  {{ tr('Continuar al pago', 'Continue to payment') }}
                </button>

                <button
                    type="button"
                    class="sb-button sb-secondary"
                    :disabled="submitting"
                    @click="backToPlans"
                >
                  <i class="pi pi-arrow-left"/>
                  {{ tr('Volver a los planes', 'Back to Plans') }}
                </button>
              </form>
            </div>
          </article>

          <article class="sb-plan sb-checkout-summary">
            <p class="sb-eyebrow">
              {{ tr('Resumen de suscripción', 'Subscription Summary') }}
            </p>

            <div class="sb-module-icon">
              <i :class="getContent(selectedPlan).icon"/>
            </div>

            <h2>{{ selectedPlan.name }}</h2>

            <div class="sb-price-line">
              <strong class="sb-price">
                {{ formatPrice(selectedPlan.price) }}
              </strong>

              <span>{{ tr('/ mes', '/ month') }}</span>
            </div>

            <p class="sb-plan-description">
              {{ getContent(selectedPlan).description }}
            </p>

            <div class="sb-plan-capacity">
              <i class="pi pi-desktop"/>

              <strong>
                {{ tr('Hasta', 'Up to') }}
                {{ selectedPlan.maxScreens }}
                {{ tr('salas', 'screens') }}
              </strong>
            </div>

            <div class="sb-benefits">
              <div
                  v-for="feature in getContent(selectedPlan).features"
                  :key="feature"
                  class="sb-benefit"
              >
                <i class="pi pi-check"/>
                <span>{{ feature }}</span>
              </div>
            </div>

            <button
                type="button"
                class="sb-button sb-secondary"
                :disabled="submitting"
                @click="backToPlans"
            >
              {{ tr('Cambiar plan', 'Change Plan') }}
            </button>
          </article>
        </div>
      </template>

      <template v-else-if="currentStep === 3 && selectedPlan">
        <section class="sb-public-heading">
          <p class="sb-eyebrow">{{ tr('Pago simulado', 'Simulated payment') }}</p>
          <h1>{{ tr('Confirmar contratación', 'Confirm subscription') }}</h1>
          <p>{{ tr('Revisa los detalles de tu plan.', 'Review your plan details.') }}</p>
        </section>
        <article class="sb-card payment-card">
          <div class="payment-icon"><i class="pi pi-credit-card"/></div>
          <h2>{{ selectedPlan.name }}</h2>
          <div class="payment-price">{{ formatPrice(selectedPlan.price) }} <small>{{ tr('/ mes', '/ month') }}</small></div>
          <div class="sb-information">
            <div class="sb-info-item"><span>{{ tr('Cine', 'Cinema') }}</span><strong>{{ displayCinema }}</strong></div>
            <div class="sb-info-item"><span>Cinema ID</span><strong>{{ displayId == null ? tr('Por asignar', 'Pending assignment') : '#' + displayId }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Máximo de salas', 'Maximum screens') }}</span><strong>{{ selectedPlan.maxScreens }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Método de pago', 'Payment method') }}</span><strong>{{ tr('Simulación', 'Simulation') }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Cargo real', 'Actual charge') }}</span><strong>$0.00</strong></div>
          </div>
          <div class="sb-alert sb-info"><i class="pi pi-info-circle"/>{{ tr('Esta es una demostración. No se solicitarán datos bancarios ni se realizará ningún cobro.', 'This is a demonstration. No banking details or actual payment are required.') }}</div>
          <button type="button" class="sb-button sb-primary" @click="simulatePayment"><i class="pi pi-check"/>{{ tr('Simular pago', 'Simulate payment') }}</button>
          <button type="button" class="sb-button sb-secondary" @click="currentStep = 2; scrollToTop()"><i class="pi pi-arrow-left"/>{{ tr('Volver', 'Back') }}</button>
        </article>
      </template>

      <template v-else-if="currentStep === 4 && selectedPlan">
        <section class="sb-confirmation">
          <div class="sb-confirmation-icon"><i class="pi pi-check"/></div>
          <p class="sb-eyebrow">{{ subscriptionRegistered ? tr('Suscripción registrada', 'Subscription registered') : tr('Simulación completada', 'Simulation completed') }}</p>
          <h1>{{ tr('¡Gracias por elegir Kinemo!', 'Thanks for choosing Kinemo!') }}</h1>
          <p>{{ subscriptionRegistered ? tr('Tu suscripción se ha registrado correctamente.', 'Your subscription has been registered successfully.') : tr('Has completado la demostración de contratación. Aún no se ha registrado una suscripción.', 'You have completed the demonstration. No subscription has been registered yet.') }}</p>
          <div class="sb-information">
            <div v-if="createdSubscription?.id != null" class="sb-info-item"><span>{{ tr('ID de suscripción', 'Subscription ID') }}</span><strong>#{{ createdSubscription.id }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Plan seleccionado', 'Selected plan') }}</span><strong>{{ selectedPlan.name }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Cine', 'Cinema') }}</span><strong>{{ displayCinema }}</strong></div>
            <div class="sb-info-item"><span>Cinema ID</span><strong>{{ displayId == null ? tr('Por asignar', 'Pending assignment') : '#' + displayId }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Precio mensual', 'Monthly price') }}</span><strong>{{ formatPrice(selectedPlan.price) }}</strong></div>
            <div class="sb-info-item"><span>{{ tr('Máximo de salas', 'Maximum screens') }}</span><strong>{{ selectedPlan.maxScreens }}</strong></div>
          </div>
          <div v-if="formError" class="sb-alert sb-error" role="alert">{{ formError }}</div>
          <div class="sb-alert sb-info">{{ tr('No se ha procesado ningún pago real.', 'No actual payment has been processed.') }}</div>
          <button v-if="isManager() && !subscriptionRegistered" type="button" class="sb-button sb-primary" :disabled="submitting" @click="registerSubscription"><i :class="submitting ? 'pi pi-spin pi-spinner' : 'pi pi-check'"/>{{ tr('Registrar suscripción', 'Register subscription') }}</button>
          <button v-if="isManager()" type="button" class="sb-button sb-secondary" :disabled="submitting" @click="goToManagement">{{ tr('Administrar suscripciones', 'Manage subscriptions') }}</button>
          <template v-else>
            <p>{{ tr('La contratación real requiere una cuenta de gerente autorizada.', 'Registration requires an authorized manager account.') }}</p>
            <button type="button" class="sb-button sb-primary" @click="goToLogin">{{ tr('Volver al inicio', 'Back to home') }}</button>
          </template>
          <button v-if="!subscriptionRegistered" type="button" class="sb-button sb-secondary" :disabled="submitting" @click="backToPlans">{{ tr('Volver a los planes', 'Back to plans') }}</button>
        </section>
      </template>
    </main>

    <footer class="sb-public-footer">
      <router-link to="/" class="sb-brand">
        Kinemo<span>.</span>
      </router-link>

      <p>
        © {{ new Date().getFullYear() }} Kinemo.
        {{ tr('Todos los derechos reservados.', 'All rights reserved.') }}
      </p>
    </footer>
  </div>
</template>

<style scoped>
.payment-card {
  width: 100%;
  max-width: 460px;
  margin: 24px auto;
  padding: 30px;
  box-sizing: border-box;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.payment-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: rgba(139, 92, 246, 0.12);
  color: #b49afa;
  font-size: 23px;
}
.payment-card h2 { margin: 0; font-size: 21px; }
.payment-price { color: #b49afa; font-size: 30px; font-weight: 700; }
.payment-price small { color: #9393a8; font-size: 13px; font-weight: 400; }
.payment-card .sb-button { width: 100%; justify-content: center; }
.payment-card .sb-information { text-align: left; }
.payment-card .sb-alert { font-size: 12px; line-height: 1.6; }
.checkout-steps { flex-wrap: wrap; justify-content: center; }
@media (max-width: 600px) {
  .payment-card { padding: 22px; }
  .checkout-steps { gap: 12px; }
  .checkout-steps .sb-step-line { display: none; }
}
</style>
