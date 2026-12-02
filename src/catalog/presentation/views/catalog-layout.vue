<script setup>
import {useI18n} from 'vue-i18n';
import '../catalog.css';
const {t,locale}=useI18n();
const links=[['movies','movies','pi-video'],['genres','genres','pi-tags'],['sensory-files','sensoryFiles','pi-file'],['sensory-tracks','sensoryTracks','pi-sliders-h'],['configuration-history','configurationHistory','pi-history']];
</script>
<template><section class="kc"><header class="kc-hero"><small>BC01 · KINEMO</small><h1>Catalog &amp; Sensory</h1><p>{{locale.startsWith('es')?'Gestiona películas y contenido sensorial 4D.':'Manage movies and 4D sensory content.'}}</p></header><nav class="kc-nav"><router-link v-for="l in links" :key="l[0]" :to="{name:'catalog-'+l[0]}"><i :class="'pi '+l[2]"/> {{t('catalogNav.'+l[1])}}</router-link></nav><router-view/></section></template>
