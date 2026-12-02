<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBackend } from '../../../shared/application/use-backend.js';
import BackendRecords from '../../../shared/presentation/components/backend-records.vue';
import '../subscription.css';

const { locale } = useI18n();
const { busy, error, run } = useBackend();

const isSpanish = computed(() => locale.value.startsWith('es'));
const tr = (es, en) => isSpanish.value ? es : en;

const items = ref([]);
const cinemas = ref([]);
const cinemaEdits = ref({});
const cinemaName = id => cinemas.value.find(c => c.id === id)?.name ?? items.value.find(s => s.cinemaId === id)?.cinemaName ?? `Cinema #${id}`;
const effectiveStatus = item => normalizeStatus(item.status) === 'ACTIVE' && item.endDate && new Date(item.endDate).getTime() <= Date.now() ? 'EXPIRED' : normalizeStatus(item.status);
const expiredCount = computed(() => items.value.filter(item => effectiveStatus(item) === 'EXPIRED').length);
const renameCinema = async cinema => {
  const name = (cinemaEdits.value[cinema.id] ?? cinema.name).trim();
  if (!name || name.length > 150 || busy.value) return;
  message.value = '';
  const success = await run(async http => {
    const { data } = await http.patch(`/cinemas/${cinema.id}`, { name });
    cinemas.value = cinemas.value.map(c => c.id === cinema.id ? data : c);
    delete cinemaEdits.value[cinema.id];
  });
  if (success) message.value = tr('Nombre actualizado.', 'Name updated.');
};
const plans = ref([]);
const newPlans = ref({});
const search = ref('');
const statusFilter = ref('');
const message = ref('');

const normalizeStatus = status =>
    String(status ?? '').toUpperCase();

const activeCount = computed(() =>
    items.value.filter(item =>
        effectiveStatus(item) === 'ACTIVE'
    ).length
);

const statuses = computed(() =>
    [...new Set(items.value.map(effectiveStatus).filter(Boolean))]
);

const planName = id =>
    plans.value.find(plan => String(plan.id) === String(id))?.name
    ?? `Plan ${id}`;

const planPrice = id => {
  const plan = plans.value.find(plan =>
      String(plan.id) === String(id)
  );

  return plan?.price != null ? `$${plan.price}` : '—';
};

const statusLabel = status => {
  const labels = {
    ACTIVE: tr('Activa', 'Active'),
    PASTDUE: tr('Pago pendiente', 'Past due'),
    PENDING: tr('Pendiente', 'Pending'),
    INACTIVE: tr('Inactiva', 'Inactive'),
    CANCELLED: tr('Cancelada', 'Cancelled'),
    CANCELED: tr('Cancelada', 'Canceled'),
    EXPIRED: tr('Vencida', 'Expired'),
    SUSPENDED: tr('Suspendida', 'Suspended')
  };

  return labels[normalizeStatus(status)] ?? status ?? '—';
};

const statusClass = status => {
  const value = normalizeStatus(status);

  if (value === 'ACTIVE') return 'sb-status-active';
  if (value === 'PENDING') return 'sb-status-pending';

  if (
      ['INACTIVE', 'CANCELLED', 'CANCELED', 'EXPIRED', 'SUSPENDED']
          .includes(value)
  ) {
    return 'sb-status-inactive';
  }

  return '';
};

const filteredItems = computed(() => {
  const query = search.value.trim().toLowerCase();

  return items.value.filter(item => {
    const matchesSearch = [
      item.id,
      item.cinemaId,
      cinemaName(item.cinemaId),
      `#${item.cinemaId}`,
      planName(item.planId)
    ].some(value =>
        String(value ?? '').toLowerCase().includes(query)
    );

    const matchesStatus =
        !statusFilter.value ||
        effectiveStatus(item) === statusFilter.value;

    return matchesSearch && matchesStatus;
  });
});

const availablePlans = item =>
    plans.value.filter(plan =>
        String(plan.id) !== String(item.planId)
    );

const formatDate = value => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString(
      isSpanish.value ? 'es-PE' : 'en-US'
  );
};

const load = () => {
  message.value = '';

  return run(async http => {
    const [subscriptionsResponse, plansResponse, cinemasResponse] =
        await Promise.all([
          http.get('/subscriptions'),
          http.get('/subscription-plans'),
          http.get('/cinemas')
        ]);

    cinemas.value = cinemasResponse.data.value ?? cinemasResponse.data;
    items.value =
        subscriptionsResponse.data.value ??
        subscriptionsResponse.data;

    plans.value =
        plansResponse.data.value ??
        plansResponse.data;
  });
};

const changePlan = async item => {
  const newPlanId = newPlans.value[item.id];

  if (!newPlanId || busy.value) return;

  message.value = '';

  const success = await run(async http => {
    await http.post(
        `/subscriptions/${item.id}/plan-changes`,
        { newPlanId }
    );
    const { data } = await http.get(`/subscriptions/${item.id}`);

    items.value = items.value.map(row =>
        row.id === data.id ? data : row
    );

    newPlans.value[item.id] = null;
  });

  if (success) {
    message.value = tr(
        'Plan actualizado correctamente.',
        'Plan updated successfully.'
    );
  }
};

const clearFilters = () => {
  search.value = '';
  statusFilter.value = '';
};

const dialog = ref(null);
const mode = ref('');
const selected = ref(null);
const selectedCinema = computed(() => cinemas.value.find(c => c.id === selected.value?.cinemaId));
const unassigned = computed(() => cinemas.value.filter(c => !items.value.some(s => s.cinemaId === c.id)));
const openDialog = async (type, item) => {
  message.value = '';
  selected.value = item;
  mode.value = type;
  if (type === 'rename') cinemaEdits.value[item.cinemaId] = cinemaName(item.cinemaId);
  if (type === 'plan') newPlans.value[item.id] = null;
  await nextTick();
  dialog.value?.showModal();
};
const closeDialog = () => { if (!busy.value) dialog.value?.close(); };
const saveDialog = async () => {
  if (mode.value === 'rename' && selectedCinema.value) {
    await renameCinema(selectedCinema.value);
  } else if (mode.value === 'plan') {
    await changePlan(selected.value);
  }
  if (message.value && !error.value) closeDialog();
};
onMounted(load);
</script>

<template>
  <section class="sb-page">
    <div class="sb-breadcrumb">
      <router-link to="/dashboard">
        Dashboard
      </router-link>

      <i class="pi pi-chevron-right"/>

      <span>
                {{ tr('Suscripciones', 'Subscriptions') }}
            </span>
    </div>

    <header class="sb-heading">
      <div class="sb-heading-content">
        <div class="sb-module-icon">
          <i class="pi pi-credit-card"/>
        </div>

        <div>
          <h1>
            {{ tr('Suscripciones', 'Subscriptions') }}
          </h1>

          <p>
            {{
              tr(
                  'Administra los planes y suscripciones de los cines.',
                  'Manage cinema plans and subscriptions.'
              )
            }}
          </p>
        </div>
      </div>

      <span class="sb-badge">{{ tr('Gestión', 'Management') }}</span>
    </header>

    <div class="sb-stats">
      <article class="sb-stat">
        <div class="sb-stat-top">
                    <span>
                        {{ tr('Cines registrados', 'Registered cinemas') }}
                    </span>

          <i class="pi pi-id-card"/>
        </div>

        <strong>{{ cinemas.length }}</strong>
      </article>

      <article class="sb-stat">
        <div class="sb-stat-top">
                    <span>
                        {{ tr('Suscripciones activas', 'Active Subscriptions') }}
                    </span>

          <i class="pi pi-check-circle"/>
        </div>

        <strong>{{ activeCount }}</strong>
      </article>

      <article class="sb-stat">
        <div class="sb-stat-top">
                    <span>
                        {{ tr('Suscripciones vencidas', 'Expired subscriptions') }}
                    </span>

          <i class="pi pi-box"/>
        </div>

        <strong>{{ expiredCount }}</strong>
      </article>
    </div>

    <div class="sb-alert sb-info">
      <i class="pi pi-info-circle"/>

      {{
        tr(
            'La gestión de pagos no está disponible. No se realizarán cargos hasta configurar una pasarela de pago real.',
            'Payment processing is unavailable. No charges will be made until a real payment gateway is configured.'
        )
      }}
    </div>

    <div
        v-if="error"
        class="sb-alert sb-error"
        role="alert"
    >
      <i class="pi pi-exclamation-circle"/>
      {{ error }}
    </div>

    <div
        v-if="message"
        class="sb-alert sb-success"
        role="status"
    >
      <i class="pi pi-check-circle"/>
      {{ message }}
    </div>

    <article class="sb-card">
      <header class="sb-card-header">
        <div>
          <h2>
            {{ tr('Gestión de suscripciones', 'Subscription Management') }}
          </h2>

          <p>
            {{
              tr(
                  'Consulta las suscripciones y sus planes actuales.',
                  'Review subscriptions and their current plans.'
              )
            }}
          </p>
        </div>

        <div class="sb-actions">
          <button
              type="button"
              class="sb-button sb-secondary"
              :disabled="busy"
              @click="load"
          >
            <i :class="busy ? 'pi pi-spin pi-spinner' : 'pi pi-refresh'"/>

            {{ tr('Actualizar', 'Refresh') }}
          </button>

          <router-link
              to="/subscriptions"
              class="sb-button sb-primary"
          >
            <i class="pi pi-plus"/>

            {{ tr('Contratar plan', 'Choose Plan') }}
          </router-link>
        </div>
      </header>

      <div class="sb-card-body">
        <div class="sb-toolbar">
          <input
              v-model="search"
              class="sb-input"
              type="text"
              :placeholder="tr('Buscar cine, ID o plan...', 'Search cinema, ID or plan...')"
          />

          <select
              v-model="statusFilter"
              class="sb-select"
              :aria-label="tr('Filtrar por estado', 'Filter by status')"
          >
            <option value="">
              {{ tr('Todos los estados', 'All Statuses') }}
            </option>

            <option
                v-for="status in statuses"
                :key="status"
                :value="status"
            >
              {{ statusLabel(status) }}
            </option>
          </select>

          <button
              type="button"
              class="sb-button sb-secondary"
              @click="clearFilters"
          >
            <i class="pi pi-filter-slash"/>

            {{ tr('Limpiar', 'Clear') }}
          </button>
        </div>
      </div>

      <div
          v-if="!filteredItems.length"
          class="sb-empty"
      >
        <i :class="busy ? 'pi pi-spin pi-spinner' : 'pi pi-credit-card'"/>

        <h3>
          {{
            busy
                ? tr('Cargando...', 'Loading...')
                : tr('Sin suscripciones', 'No Subscriptions')
          }}
        </h3>

        <p v-if="!busy">
          {{
            items.length
                ? tr('No hay resultados para los filtros seleccionados.', 'No results match the selected filters.')
                : tr('Las suscripciones registradas aparecerán aquí.', 'Registered subscriptions will appear here.')
          }}
        </p>
      </div>
    </article>

    <article v-if="filteredItems.length" class="sb-card">
      <div class="sb-table-wrapper sb-registry-table">
        <table>
          <thead><tr><th>Cinema ID</th><th>{{ tr('Cine', 'Cinema') }}</th><th>{{ tr('Plan', 'Plan') }}</th><th>{{ tr('Estado', 'Status') }}</th><th>{{ tr('Vencimiento', 'Expiration') }}</th><th>{{ tr('Acciones', 'Actions') }}</th></tr></thead>
          <tbody>
            <tr v-for="item in filteredItems" :key="item.id">
              <td>#{{ item.cinemaId }}</td><td>{{ cinemaName(item.cinemaId) }}</td><td>{{ planName(item.planId) }}</td>
              <td><span class="sb-status" :class="statusClass(effectiveStatus(item))">{{ statusLabel(effectiveStatus(item)) }}</span></td><td>{{ formatDate(item.endDate) }}</td>
              <td><div class="sb-row-actions">
                <button type="button" class="sb-icon-button" :title="tr('Editar nombre', 'Edit name')" :aria-label="tr('Editar nombre', 'Edit name')" :disabled="busy || !cinemas.some(c => c.id === item.cinemaId)" @click="openDialog('rename', item)"><i class="pi pi-pencil"/></button>
                <button type="button" class="sb-icon-button" :title="tr('Cambiar plan', 'Change plan')" :aria-label="tr('Cambiar plan', 'Change plan')" :disabled="busy" @click="openDialog('plan', item)"><i class="pi pi-arrow-right-arrow-left"/></button>
                <button type="button" class="sb-icon-button" :title="tr('Ver detalles', 'View details')" :aria-label="tr('Ver detalles', 'View details')" @click="openDialog('details', item)"><i class="pi pi-eye"/></button>
              </div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
    <article v-if="unassigned.length" class="sb-card">
      <header class="sb-card-header"><h2>{{ tr('Cines sin suscripción', 'Cinemas without subscriptions') }}</h2></header>
      <div class="sb-card-body sb-cinema-list">
        <div v-for="cinema in unassigned" :key="cinema.id" class="sb-cinema-row"><strong>#{{ cinema.id }}</strong><span>{{ cinema.name }}</span><button class="sb-icon-button" :aria-label="tr('Editar nombre', 'Edit name')" @click="openDialog('rename', { cinemaId: cinema.id })"><i class="pi pi-pencil"/></button></div>
      </div>
    </article>
    <dialog ref="dialog" class="sb-modal" @cancel="busy && $event.preventDefault()">
      <template v-if="selected">
        <header class="sb-card-header"><div><h2>{{ mode === 'rename' ? tr('Editar cine', 'Edit cinema') : mode === 'plan' ? tr('Cambiar plan', 'Change plan') : tr('Detalles de suscripción', 'Subscription details') }}</h2><p>#{{ selected.cinemaId }} · {{ cinemaName(selected.cinemaId) }}</p></div><button type="button" class="sb-icon-button" :disabled="busy" :aria-label="tr('Cerrar', 'Close')" @click="closeDialog"><i class="pi pi-times"/></button></header>
        <div class="sb-card-body">
          <div v-if="error && mode !== 'details'" class="sb-alert sb-error" role="alert">{{ error }}</div>
          <form v-if="mode !== 'details'" class="sb-modal-form" @submit.prevent="saveDialog">
            <div v-if="mode === 'rename'" class="sb-field"><label for="sb-edit-name">{{ tr('Nombre del cine', 'Cinema name') }}</label><input id="sb-edit-name" v-model="cinemaEdits[selected.cinemaId]" class="sb-input" required maxlength="150" :disabled="busy"/></div>
            <div v-else class="sb-field"><label for="sb-edit-plan">{{ tr('Nuevo plan', 'New plan') }}</label><p class="sb-modal-note">{{ tr('Plan actual', 'Current plan') }}: {{ planName(selected.planId) }} · {{ planPrice(selected.planId) }}</p><select id="sb-edit-plan" v-model="newPlans[selected.id]" class="sb-select" required :disabled="busy"><option :value="null" disabled>{{ tr('Seleccionar nuevo plan', 'Select new plan') }}</option><option v-for="plan in availablePlans(selected)" :key="plan.id" :value="plan.id">{{ plan.name }} — ${{ plan.price }}</option></select></div>
            <div class="sb-actions"><button type="button" class="sb-button sb-secondary" :disabled="busy" @click="closeDialog">{{ tr('Cancelar', 'Cancel') }}</button><button type="submit" class="sb-button sb-primary" :disabled="busy || (mode === 'rename' ? !cinemaEdits[selected.cinemaId]?.trim() || cinemaEdits[selected.cinemaId]?.trim() === selectedCinema?.name : !newPlans[selected.id])">{{ busy ? tr('Guardando...', 'Saving...') : tr('Guardar cambios', 'Save changes') }}</button></div>
          </form>
          <template v-else>
            <div class="sb-information"><div class="sb-info-item"><span>{{ tr('Plan', 'Plan') }}</span><strong>{{ planName(selected.planId) }}</strong></div><div class="sb-info-item"><span>{{ tr('Precio', 'Price') }}</span><strong>{{ planPrice(selected.planId) }}</strong></div><div class="sb-info-item"><span>{{ tr('Estado', 'Status') }}</span><strong>{{ statusLabel(effectiveStatus(selected)) }}</strong></div><div class="sb-info-item"><span>{{ tr('Vencimiento', 'Expiration') }}</span><strong>{{ formatDate(selected.endDate) }}</strong></div></div>
            <details class="sb-details"><summary>{{ tr('Información completa', 'Full information') }}</summary><div class="sb-details-content"><BackendRecords :value="{ ...selected, cinemaName: cinemaName(selected.cinemaId) }"/></div></details>
          </template>
        </div>
      </template>
    </dialog>
  </section>
</template>
<style scoped>
.sb-row-actions { display:flex; gap:8px; align-items:center; }
.sb-icon-button { display:inline-grid; place-items:center; width:36px; height:36px; border:1px solid #343647; border-radius:8px; background:#1e202b; color:#c4b5fd; cursor:pointer; }
.sb-icon-button:hover:not(:disabled) { border-color:#a78bfa; background:#29223e; }
.sb-icon-button:disabled { opacity:.45; cursor:not-allowed; }
.sb-modal { width:min(520px, calc(100% - 32px)); max-height:85vh; padding:0; border:1px solid #343647; border-radius:14px; background:#161720; color:#f1f1f5; overflow:auto; }
.sb-modal::backdrop { background:rgba(0,0,0,.65); }
.sb-modal-form { display:grid; gap:20px; }
.sb-modal-note { color:#a5a7b8; font-size:13px; margin:0; }
.sb-modal .sb-alert { margin-bottom:16px; }
.sb-registry-table table { min-width:780px; }
</style>
