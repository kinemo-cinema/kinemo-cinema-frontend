<script setup>
import {useI18n} from 'vue-i18n';
import '../scheduling.css';
const {locale}=useI18n();
const tr=(es,en)=>locale.value.startsWith('es')?es:en;
</script>
<template><section class="kc ks"><header class="kc-hero"><small>BC02 · KINEMO</small><h1>{{tr('Programación','Scheduling')}}</h1><p>{{tr('Organiza las funciones y los horarios de tus salas.','Manage cinema shows and room schedules.')}}</p></header><nav class="kc-nav"><router-link :to="{name:'scheduling-shows'}"><i class="pi pi-calendar"/> {{tr('Funciones','Shows')}}</router-link></nav><router-view/></section></template>
