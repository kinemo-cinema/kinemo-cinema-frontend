const sensory = () => import('./views/connected-sensory.vue');
export default [
 {path:'',redirect:{name:'catalog-movies'}},
 {path:'movies',name:'catalog-movies',component:()=>import('./views/movie-list.vue')},
 {path:'movies/new',name:'catalog-movie-new',component:()=>import('./views/movie-form.vue')},
 {path:'movies/:id/edit',name:'catalog-movie-edit',component:()=>import('./views/movie-form.vue')},
 {path:'genres',name:'catalog-genres',component:()=>import('./views/genre-list.vue')},
 {path:'genres/new',name:'catalog-genre-new',redirect:{name:'catalog-genres'}},
 {path:'genres/:id/edit',name:'catalog-genre-edit',redirect:{name:'catalog-genres'}},
 {path:'sensory-files',name:'catalog-sensory-files',component:sensory},
 {path:'sensory-tracks',name:'catalog-sensory-tracks',component:sensory},
 {path:'configuration-history',name:'catalog-configuration-history',component:sensory},
 {path:'sensory-files/new',name:'catalog-sensory-file-new',redirect:{name:'catalog-sensory-files'}},
 {path:'sensory-files/:id/edit',name:'catalog-sensory-file-edit',redirect:{name:'catalog-sensory-files'}},
 {path:'sensory-tracks/new',name:'catalog-sensory-track-new',redirect:{name:'catalog-sensory-tracks'}},
 {path:'sensory-tracks/:id/edit',name:'catalog-sensory-track-edit',redirect:{name:'catalog-sensory-tracks'}},
];
