<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { getSession, canAccessPage } from '../../../iam/application/session.js';

const { t, locale } = useI18n();
const account = getSession();
const manager = account?.role === 'Manager';
const tr = (es, en) => locale.value.startsWith('es') ? es : en;
const management = [
  { bc: 'BC01', key: 'catalog', icon: 'pi pi-video', route: '/catalog' },
  { bc: 'BC02', key: 'scheduling', icon: 'pi pi-calendar', route: '/scheduling' },
  { bc: 'BC04', key: 'ticketing', icon: 'pi pi-ticket', route: '/ticketing' },
  { bc: 'BC08', key: 'analytics', icon: 'pi pi-chart-bar', route: '/analytics' },
  { bc: 'BC09', key: 'subscription', icon: 'pi pi-credit-card', route: '/subscriptions/manage' }
];
const operations = [
  { bc: 'BC03', key: 'rooms', icon: 'pi pi-building', route: '/room-readiness' },
  { bc: 'BC05', key: 'seat-control', icon: 'pi pi-th-large', route: '/seat-allocation' },
  { bc: 'BC06', key: 'execution', icon: 'pi pi-play-circle', route: '/execution' },
  { bc: 'BC07', key: 'maintenance', icon: 'pi pi-wrench', route: '/maintenance' }
];
const sections = computed(() => [
  ...(manager ? [{ key: 'management', title: tr('Gestión del cine', 'Cinema management'), description: tr('Contenido, programación y gestión comercial.', 'Content, scheduling and commercial management.'), modules: management }] : []),
  { key: 'operations', title: tr('Operaciones técnicas', 'Technical operations'), description: tr('Preparación de salas, asientos y experiencias 4D.', 'Room readiness, seating and 4D experiences.'), modules: operations }
].map(section => ({ ...section, modules: section.modules.filter(mod => canAccessPage(mod.route)) })));
</script>

<template>
  <main class="hub-dashboard">
    <header class="hub-hero">
      <div class="hub-hero-content">
        <span class="hub-brand">KINEMO 4D CINEMA PLATFORM</span>
        <h1>{{ tr('Bienvenido a Kinemo', 'Welcome to Kinemo') }}</h1>
        <p>{{ manager ? tr('Gestiona tu cine desde un solo lugar.', 'Manage your cinema from one place.') : tr('Gestiona las operaciones técnicas de tu cine.', "Manage your cinema's technical operations.") }}</p>
        <span class="hub-role" :class="{ technician: !manager }">{{ manager ? tr('Gerente', 'Manager') : tr('Técnico', 'Technician') }}</span>
      </div>
      <div class="hub-hero-icon" aria-hidden="true"><i class="pi pi-sparkles"></i></div>
    </header>
    <section v-for="section in sections" :key="section.key" class="hub-section" :class="section.key">
      <header class="hub-heading">
        <div><h2>{{ section.title }}</h2><p>{{ section.description }}</p></div>
        <span>{{ section.modules.length }} {{ tr('módulos', 'modules') }}</span>
      </header>
      <div class="hub-grid">
        <router-link v-for="mod in section.modules" :key="mod.bc" :to="mod.route" class="hub-card">
          <div class="hub-card-top"><span class="hub-icon"><i :class="mod.icon" aria-hidden="true"></i></span><span class="hub-code">{{ mod.bc }}</span></div>
          <h3>{{ t(`hub.modules.${mod.key}.title`) }}</h3>
          <p>{{ t(`hub.modules.${mod.key}.description`) }}</p>
          <div class="hub-card-footer"><span>{{ tr('Abrir módulo', 'Open module') }}</span><i class="pi pi-arrow-right" aria-hidden="true"></i></div>
        </router-link>
      </div>
    </section>
  </main>
</template>

<style scoped>
.hub-dashboard{width:100%;min-width:0;display:grid;gap:2rem;padding-bottom:1.5rem}
.hub-hero{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:2rem;min-height:205px;box-sizing:border-box;padding:2.5rem;border:1px solid var(--border,#2b2c3b);border-radius:14px;background:radial-gradient(circle at 85% 30%,rgba(139,92,246,.18),transparent 35%),linear-gradient(135deg,#16171e,#14151d)}
.hub-hero::before{content:"";position:absolute;width:260px;height:260px;top:-170px;left:-100px;background:rgba(52,214,176,.06);border-radius:50%}
.hub-hero-content{position:relative;z-index:1}
.hub-hero-icon{position:relative;display:grid;place-items:center;width:84px;height:84px;flex-shrink:0;border:1px solid rgba(139,92,246,.25);border-radius:22px;background:rgba(139,92,246,.1);color:#bba4ff;font-size:1.5rem}
.hub-role{display:inline-flex;align-items:center;gap:.45rem;margin-top:.8rem;font-size:.75rem;font-weight:600;color:#bba4ff}.hub-role.technician{color:#5eead4}.hub-role::before{content:"";width:7px;height:7px;border-radius:50%;background:#2dd4bf;flex-shrink:0}
.hub-brand{font-size:.7rem;font-weight:700;letter-spacing:.13em;color:#bba4ff}
.hub-hero h1{font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.2;margin:.55rem 0}
.hub-hero p,.hub-heading p,.hub-card p{color:var(--text-muted,#a0a3b7);line-height:1.55;margin:0;font-size:.86rem}
.hub-section{--accent:#bba4ff;--tint:rgba(139,92,246,.1);--edge:rgba(139,92,246,.35);min-width:0}.hub-section.operations{--accent:#5eead4;--tint:rgba(45,212,191,.09);--edge:rgba(45,212,191,.35)}
.hub-heading{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1rem}.hub-heading h2{font-size:1.15rem;margin:0 0 .3rem}.hub-heading>span{color:var(--text-muted,#a0a3b7);font-size:.75rem;white-space:nowrap}
.hub-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}.hub-card{display:flex;flex-direction:column;min-width:0;padding:1.15rem;border:1px solid var(--border,#2b2c3b);border-radius:12px;background:var(--bg-card,#171820);color:inherit;text-decoration:none;transition:border-color .18s,transform .18s}.hub-card:hover,.hub-card:focus-visible{border-color:var(--edge);transform:translateY(-2px)}.hub-card:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.hub-card-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem}.hub-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:var(--tint);color:var(--accent);font-size:1.1rem}.hub-code{color:var(--accent);font-size:.7rem;font-weight:700;letter-spacing:.04em}.hub-card h3{font-size:1rem;margin:0 0 .45rem}.hub-card p{flex:1;font-size:.82rem;overflow-wrap:anywhere}.hub-card-footer{display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border,#2b2c3b);margin-top:1rem;padding-top:.8rem;color:var(--accent);font-size:.78rem;font-weight:600}
@media(max-width:1050px){.hub-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.hub-hero{min-height:auto;padding:1.5rem}.hub-hero-icon{display:none}.hub-grid{grid-template-columns:1fr}.hub-dashboard{gap:1.5rem}.hub-heading{align-items:flex-start}}
@media(prefers-reduced-motion:reduce){.hub-card{transition:none}.hub-card:hover{transform:none}}
</style>
