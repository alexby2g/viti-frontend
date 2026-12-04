<template>
  <main class="studio premium-studio nexora-comic mobile-first-studio" :class="{'rail-compact':railCompact}" @keydown.esc="mobileNavOpen=false">
    <button v-if="mobileNavOpen" class="rail-scrim" type="button" aria-label="Cerrar menú" @click="mobileNavOpen=false"/><aside id="nexora-studio-menu" class="rail" :class="{'mobile-expanded':mobileNavOpen}" aria-label="Navegación del estudio">
      <router-link to="/" class="brand"><img src="/nexora-logo.svg" alt="Nexora Studio"/></router-link>
      <button class="rail-collapse" type="button" :aria-expanded="!railCompact" :aria-label="railCompact?'Expandir menú':'Reducir menú'" @click="railCompact=!railCompact"><q-icon :name="railCompact?'menu_open':'menu'"/><span> {{railCompact?'Expandir':'Reducir'}} menú</span></button>
      <div class="nav-label">CREACIÓN</div>
      <button :class="{'nav-active':activeSection==='inicio'}" :aria-current="activeSection==='inicio'?'page':undefined" @click="goSection('inicio')" aria-label="Panel creativo"><q-icon name="dashboard"/> <span class="rail-text">Panel creativo</span></button>
      <button :class="{'nav-active':activeSection==='biblioteca'}" :aria-current="activeSection==='biblioteca'?'page':undefined" @click="goSection('biblioteca')" aria-label="Biblioteca multimedia"><q-icon name="movie"/> <span class="rail-text">Biblioteca multimedia</span></button>
      <button :class="{'nav-active':activeSection==='papelera'}" :aria-current="activeSection==='papelera'?'page':undefined" @click="goSection('papelera')" aria-label="Papelera de reciclaje"><q-icon name="delete_sweep"/> <span class="rail-text">Papelera de reciclaje</span> <span v-if="trashTotal" class="nav-count">{{trashTotal}}</span></button>
      <button :class="{'nav-active':activeSection==='actividad'}" :aria-current="activeSection==='actividad'?'page':undefined" @click="goSection('actividad')" aria-label="Historial de actividad"><q-icon name="history"/> <span class="rail-text">Historial de actividad</span></button>
      <button :class="{'nav-active':activeSection==='publicar'}" :aria-current="activeSection==='publicar'?'page':undefined" @click="goSection('publicar')" aria-label="Nueva publicación"><q-icon name="cloud_upload"/> <span class="rail-text">Nueva publicación</span></button>
      <button :class="{'nav-active':activeSection==='creator-workspace'}" :aria-current="activeSection==='creator-workspace'?'page':undefined" @click="goSection('creator-workspace')" aria-label="Espacio de creación"><q-icon name="dashboard_customize"/> <span class="rail-text">Espacio de creación</span></button>
      <button :class="{'nav-active':activeSection==='media-finder'}" :aria-current="activeSection==='media-finder'?'page':undefined" :disabled="busy" aria-label="Buscador multimedia" @click="goSection('media-finder')"><q-icon name="travel_explore"/> <span class="rail-text">Buscar y descargar</span></button>
      <button :disabled="busy" aria-label="Editor de video" @click="openVideoEditor()"><q-icon name="content_cut"/> <span class="rail-text">Editor de video</span></button>
      <router-link to="/sensaciones/studio/colecciones" aria-label="Álbumes y proyectos"><q-icon name="collections"/> <span class="rail-text">Álbumes y proyectos</span></router-link>
      <router-link to="/sensaciones/studio/marca" aria-label="Identidad visual"><q-icon name="palette"/> <span class="rail-text">Identidad visual</span></router-link>
      <div class="nav-label">ADMINISTRACIÓN</div>
      <button :class="{'nav-active':activeSection==='customers'}" :aria-current="activeSection==='customers'?'page':undefined" :disabled="busy" @click="goSection('customers')" aria-label="Clientes y mensajes"><q-icon name="forum"/> <span class="rail-text">Clientes y mensajes</span></button>
      <button :class="{'nav-active':activeSection==='community'}" :aria-current="activeSection==='community'?'page':undefined" :disabled="busy" @click="goSection('community')" aria-label="Comunidad creativa"><q-icon name="groups"/> <span class="rail-text">Comunidad creativa</span></button>
      <button :class="{'nav-active':activeSection==='creators'}" :aria-current="activeSection==='creators'?'page':undefined" :disabled="busy" @click="goSection('creators')" aria-label="Perfiles de creadores"><q-icon name="badge"/> <span class="rail-text">Perfiles de creadores</span></button>
      <button :class="{'nav-active':activeSection==='estado'}" :aria-current="activeSection==='estado'?'page':undefined" @click="goSection('estado')" aria-label="Estado del estudio"><q-icon name="monitor_heart"/> <span class="rail-text">Estado del estudio</span></button>
      <button v-if="auth.user?.rol==='superadmin'" :class="{'nav-active':activeSection==='integrations'}" :aria-current="activeSection==='integrations'?'page':undefined" :disabled="busy" @click="goSection('integrations')" aria-label="Integraciones de Google"><q-icon name="extension"/> <span class="rail-text">Integraciones de Google</span></button>
      <button :class="{'nav-active':activeSection==='control'}" :aria-current="activeSection==='control'?'page':undefined" :disabled="busy" @click="goSection('control')" aria-label="Almacenamiento y control"><q-icon name="storage"/> <span class="rail-text">Almacenamiento y control</span></button>
       <button v-if="auth.user?.rol==='superadmin'" :class="{'nav-active':activeSection==='security'}" :aria-current="activeSection==='security'?'page':undefined" :disabled="busy" @click="goSection('security')" aria-label="Centro de seguridad"><q-icon name="shield"/> <span class="rail-text">Centro de seguridad</span> <span v-if="securityUnread" class="nav-count">{{securityUnread}}</span></button>
      <div class="nav-label">OTROS ESPACIOS</div>
      <router-link to="/panel" class="legacy-link" aria-label="Gestión anterior Viti"><q-icon name="inventory_2"/> <span>Gestión anterior · Viti<small>Clientes, sistemas y pagos</small></span><q-icon name="chevron_right"/></router-link>
      <div class="rail-bottom"><div class="mobile-extra-links"><router-link to="/nexora/mi-cuenta"><q-icon name="account_circle"/> Portal de clientes</router-link><NexoraInstallButton/></div><router-link to="/" aria-label="Ver sitio público"><q-icon name="public"/> <span class="rail-text">Ver sitio público</span></router-link><button :disabled="busy" aria-label="Cerrar sesión" @click="logout"><q-icon name="logout"/> <span class="rail-text">Cerrar sesión</span></button></div>
    </aside>
    <nav class="mobile-studio-nav" aria-label="Navegación móvil"><button type="button" :class="{current:activeSection==='inicio'}" :aria-current="activeSection==='inicio'?'page':undefined" @click="goSection('inicio')"><q-icon name="home" size="23px"/>Inicio</button><button type="button" :class="{current:activeSection==='creator-workspace'}" :aria-current="activeSection==='creator-workspace'?'page':undefined" @click="goSection('creator-workspace')" :disabled="busy"><q-icon name="dashboard_customize" size="23px"/>Crear</button><button type="button" class="mobile-primary" @click="createSheet=true" :disabled="busy" aria-label="Crear nueva producción" :aria-expanded="createSheet"><q-icon name="add" size="26px"/>Nuevo</button><button type="button" :class="{current:activeSection==='biblioteca'}" :aria-current="activeSection==='biblioteca'?'page':undefined" @click="goSection('biblioteca')"><q-icon name="collections" size="23px"/>Biblioteca</button><button type="button" :aria-expanded="mobileNavOpen" aria-controls="nexora-studio-menu" @click="mobileNavOpen=!mobileNavOpen"><q-icon :name="mobileNavOpen?'close':'menu'" size="23px"/>Más<span v-if="securityUnread" class="mobile-dot" aria-label="Hay avisos de seguridad"/></button></nav><div ref="workspace" class="workspace">
      <div class="mobile-appbar"><router-link to="/" aria-label="Nexora, portada"><img src="/nexora-logo.svg" alt="Nexora Studio" width="142" height="39"/></router-link><div><button type="button" aria-label="Actualizar estudio" :disabled="busy||loading" @click="refresh"><q-icon name="refresh" size="22px"/></button><button type="button" aria-label="Clientes y mensajes" :disabled="busy" @click="goSection('customers')"><q-icon name="forum" size="22px"/></button><button type="button" aria-label="Abrir menú" :aria-expanded="mobileNavOpen" @click="mobileNavOpen=!mobileNavOpen"><q-icon name="menu" size="24px"/></button></div></div>
      <q-dialog v-model="createSheet" position="bottom"><q-card dark class="nx-create-sheet"><q-card-section class="nx-sheet-head"><div><small>NEXORA STUDIO</small><h2>¿Qué quieres crear?</h2></div><q-btn flat round icon="close" aria-label="Cerrar creación" v-close-popup/></q-card-section><q-card-section class="nx-create-options"><button v-for="action in createActions" :key="action.id" type="button" :disabled="busy" @click="chooseCreate(action.id)"><q-icon :name="action.icon" size="28px"/><strong>{{action.label}}</strong><small>{{action.description}}</small><q-icon name="chevron_right" class="nx-create-arrow"/></button></q-card-section></q-card></q-dialog>
      <div class="studio-topline"><span><q-icon name="fiber_manual_record" size="10px"/> Espacio creativo</span><div class="studio-top-actions"><NexoraInstallButton compact/><router-link to="/nexora/mi-cuenta"><q-icon name="account_circle" size="19px"/> Portal de clientes</router-link></div></div>
      <header class="studio-header"><div><div class="eyebrow nx-kicker">NEXORA CREATIVE STUDIO / {{sectionCopy[activeSection].label}}</div><h1 class="nx-display">{{sectionCopy[activeSection].title}}</h1><p>{{sectionCopy[activeSection].description}}</p></div><div class="header-actions"><q-btn outline color="grey-4" icon="refresh" label="Actualizar" no-caps :disable="busy||loading" @click="refresh"/><q-btn unelevated color="deep-orange" icon="add" label="Nueva publicación" no-caps @click="goSection('publicar')"/></div></header>
      <q-banner v-if="error" class="bg-negative text-white q-mb-md" rounded>{{error}}<template #action><q-btn flat label="Actualizar" @click="refresh"/></template></q-banner>
      <q-banner v-if="notice" class="bg-positive text-white q-mb-md" rounded>{{notice}}</q-banner>
      <section v-show="activeSection==='inicio'" id="inicio" class="dashboard">
        <NexoraCreativeHome :user-id="auth.user?.id" :active="activeSection==='inicio'" :disabled="busy" @open="openWorkspaceTool" @plans="openRecentPlan"/>
        <button type="button" class="mobile-summary-toggle" :aria-expanded="mobileStats" @click="mobileStats=!mobileStats"><q-icon name="insights"/> Resumen del estudio <q-icon :name="mobileStats?'expand_less':'expand_more'"/></button><div class="mobile-summary" :class="{'summary-expanded':mobileStats}"><div class="section-title dashboard-heading"><h2>Tu estudio en cifras</h2><span>{{overview?.counts?'Datos del estudio':'Datos aún no disponibles'}}</span></div>
        <div class="stats"><button v-for="stat in stats" :key="stat.key" class="stat" :disabled="!overview?.ready||busy" @click="openStat(stat.key)"><q-icon :name="stat.icon" size="24px"/><strong>{{overview?.counts?.[stat.key]??'—'}}</strong><span>{{stat.label}}</span><q-icon class="stat-arrow" name="arrow_outward" size="16px"/></button></div>
        <div class="section-title dashboard-heading"><h2>Accesos creativos</h2><q-btn flat color="deep-orange" icon="dashboard_customize" label="Centro de creación" no-caps @click="goSection('creator-workspace')"/></div>
        <div class="quick-grid"><button class="quick-card" :disabled="busy" @click="openVideoEditor()"><q-icon name="content_cut"/><strong>Nexora Video Lab</strong><span>Montaje, sonido y efectos visuales</span><q-icon class="quick-arrow" name="arrow_forward"/></button><button class="quick-card" @click="goSection('publicar')"><q-icon name="cloud_upload"/><strong>Nueva publicación</strong><span>Sube una foto o un video como borrador</span><q-icon class="quick-arrow" name="arrow_forward"/></button><router-link class="quick-card" to="/sensaciones/studio/colecciones"><q-icon name="collections_bookmark"/><strong>Álbumes y proyectos</strong><span>Organiza tus producciones y comparaciones</span><q-icon class="quick-arrow" name="arrow_forward"/></router-link><router-link class="quick-card" to="/sensaciones/studio/marca"><q-icon name="palette"/><strong>Nexora Brand Studio</strong><span>Personaliza marca, servicios y colores</span><q-icon class="quick-arrow" name="arrow_forward"/></router-link></div>
        <button class="health-shortcut" @click="goSection('estado')"><q-icon :name="overview?.ready?'check_circle':'info'" :color="overview?.ready?'positive':'orange-4'" size="28px"/><span><strong>{{overview?.ready?'Módulo habilitado':'Revisar estado del estudio'}}</strong><small>{{overview?.uploads_available?'Carga de archivos disponible':'Consulta la configuración de carga y almacenamiento'}}</small></span><q-icon name="chevron_right"/></button></div>
      </section>
      <section v-if="activeSection==='media-finder'" class="section"><NexoraMediaFinder :key="auth.user?.id" :user-id="auth.user?.id" @edit="f=>openVideoEditor(null,f)" @library="goSection('biblioteca')"/></section>
      <section v-if="activeSection==='creator-workspace'" class="section"><NexoraCreatorWorkspace :user-id="auth.user?.id" :initial-request="workspaceRequest" :initial-plan-id="workspacePlanId" :disabled="busy" @open="openWorkspaceTool" @drafts="openStat('drafts')" @request="openWorkspaceRequest"/></section>
      <section v-if="activeSection==='customers'" class="section"><NexoraCustomerAdmin :initial-thread="workspaceThread" @plan="planCustomerRequest"/></section>
      <section v-if="activeSection==='community'" class="section"><NexoraCommunityModeration :active="true"/></section>
      <section v-if="activeSection==='creators'" class="section"><NexoraCreatorAdmin/></section>
      <section v-if="activeSection==='integrations'&&auth.user?.rol==='superadmin'" class="section"><NexoraGoogleMedia :key="auth.user?.id" settings-only/></section>
      <section v-if="activeSection==='control'" class="section"><NexoraControlCenter/><NexoraBackupCenter v-if="auth.user?.rol==='superadmin'"/></section>
      <section v-show="activeSection==='estado'" id="estado" class="section health">
        <template v-if="overview?.diagnostics">
        <div class="section-title"><h2>Estado del estudio</h2><q-btn flat color="deep-orange" icon="refresh" label="Comprobar" no-caps @click="refresh"/></div>
        <div class="health-grid"><div v-for="check in healthChecks" :key="check.label" class="health-item"><q-icon :name="check.ok?'check_circle':'info'" :color="check.ok?'positive':'orange-4'" size="22px"/><div><strong>{{check.label}}</strong><small>{{check.detail}}</small></div></div></div>
        <q-expansion-item dark label="Detalles de las tablas audiovisuales" icon="storage" class="q-mt-md"><div class="table-list"><div v-for="(present,name) in overview.diagnostics.tables" :key="name"><q-icon :name="present?'check_circle':'warning'" :color="present?'positive':'orange-4'"/> {{name}}</div><p v-if="!Object.keys(overview.diagnostics.tables).length">No se pudo consultar el esquema.</p></div></q-expansion-item>
        <p class="health-note">La revisión no modifica datos ni prueba escrituras en el almacenamiento. No muestra claves ni contraseñas.</p></template><div v-else class="empty-state"><q-icon name="monitor_heart" size="42px"/><h3>Diagnóstico no disponible</h3><p>Actualiza para consultar el estado del módulo audiovisual.</p><q-btn outline color="deep-orange" icon="refresh" label="Comprobar" no-caps :disable="busy" @click="refresh"/></div>
      </section>
      <q-banner v-if="overview&&!overview.ready" class="warning q-mb-md" rounded>El módulo audiovisual todavía no está habilitado. Consulta Estado del estudio para identificar la causa.</q-banner>
      <section v-show="activeSection==='publicar'" id="publicar" class="section publish-panel">
        <div class="section-title"><h2>Nueva publicación</h2><span>Se guarda como borrador</span></div>
        <p v-if="overview&&!overview.uploads_available">{{!overview.ready?'Carga deshabilitada: primero activa el módulo y su esquema.':'Carga deshabilitada: falta configurar el almacenamiento persistente.'}}</p>
        <div class="publish-layout"><q-form @submit="upload" class="form">
          <q-input dark outlined v-model="title" :disable="busy" label="Título" maxlength="150" :rules="[v=>!!v?.trim()||'Escribe un título']"/>
          <q-input dark outlined v-model="description" :disable="busy" label="Descripción" type="textarea" maxlength="2000"/>
          <q-file dark outlined v-model="file" :disable="busy" clearable :label="fileLabel" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm" :max-file-size="overview?.max_video_bytes||3145728" @rejected="error='Archivo no admitido o demasiado grande.'"/>
          <q-btn v-if="file?.type?.startsWith('video/')" outline color="deep-orange" icon="content_cut" label="Recortar o editar video" no-caps :disable="busy" @click="openVideoEditor(null,file)"/>
          <q-file v-if="file?.type?.startsWith('video/')" dark outlined v-model="posterFile" :disable="busy||posterWorking" label="Portada personalizada (opcional, hasta 1 MiB)" accept=".jpg,.jpeg,.png,.webp" :max-file-size="1048576" clearable @rejected="error='Portada no admitida o mayor a 1 MiB.'"/>
          <div v-if="file?.type?.startsWith('video/')&&!uploadValidation" class="poster-tools"><div class="poster-options"><q-btn outline color="deep-orange" icon="photo_camera" label="Usar fotograma actual" no-caps :disable="busy||posterWorking||!previewDuration" :loading="posterWorking" @click="captureCurrentPoster"/><q-btn v-if="posterFile" flat color="grey-4" label="Quitar portada" no-caps :disable="busy||posterWorking" @click="posterFile=null"/></div><p>Reproduce o desplázate hasta el momento deseado en la vista previa y captura ese fotograma. Si no eliges una portada, se intentará generar una automáticamente.</p><img v-if="posterPreview" :src="posterPreview" alt="Portada seleccionada"/><p v-if="posterCaptureError" role="alert">{{posterCaptureError}}</p></div>
          <p v-if="uploadValidation" class="upload-validation" role="alert">{{uploadValidation}}</p><q-btn color="deep-orange" type="submit" label="Guardar borrador" no-caps :loading="busy" :disable="busy||posterWorking||!overview?.uploads_available||!file||!!uploadValidation||!title.trim()"/>
        </q-form><div class="publish-guide"><q-icon name="publish" size="32px" color="deep-orange"/><h3>Flujo de publicación</h3><div><span>01</span><p><strong>Elige el material</strong><br/>{{fileLabel}}</p></div><div><span>02</span><p><strong>Prepara tu producción</strong><br/>Añade título, descripción y portada. Abre Nexora Video Lab para editar.</p></div><div><span>03</span><p><strong>Revisa antes de publicar</strong><br/>El archivo se guarda como borrador hasta que decidas publicarlo.</p></div><div v-if="localPreview&&!uploadValidation" class="local-preview"><video v-if="file?.type?.startsWith('video/')" ref="localVideo" :key="localPreview" :src="localPreview" controls playsinline preload="metadata" @loadedmetadata="readPreviewDuration" @durationchange="readPreviewDuration"/><img v-else :src="localPreview" alt="Vista previa local de la fotografía"/></div><div v-if="file" class="selected-file"><q-icon :name="file.type.startsWith('video/')?'movie':'image'"/><span><strong>{{file.name}}</strong><small>{{(file.size/1048576).toFixed(2)}} MiB</small></span></div></div></div>
        <div v-if="uploadStage" class="upload-status" role="status" aria-live="polite"><div><strong>{{uploadStage}}</strong><span v-if="uploadStage==='Transfiriendo archivo…'&&uploadProgressKnown">{{Math.round(progress*100)}}%</span></div><q-linear-progress :indeterminate="uploadStage!=='Transfiriendo archivo…'||!uploadProgressKnown" :value="progress" color="deep-orange" class="q-my-sm"/><small>El material no se publica automáticamente. Espera a que termine el guardado.</small></div>
        <NexoraBatchUpload :overview="overview" :disabled="(busy&&!batchBusy)||posterWorking||!overview?.uploads_available" @busy="setBatchBusy" @saved="refresh"/>
      </section>
      <section v-show="activeSection==='biblioteca'" id="biblioteca" class="section library-panel">
        <div class="section-title"><h2>Biblioteca multimedia</h2><q-btn-toggle v-model="libraryView" :options="[{value:'grid',icon:'grid_view',slot:'grid'},{value:'list',icon:'view_list',slot:'list'}]" unelevated toggle-color="deep-orange" color="grey-9" text-color="white" aria-label="Vista de biblioteca"><template #grid><q-tooltip>Cuadrícula</q-tooltip></template><template #list><q-tooltip>Lista</q-tooltip></template></q-btn-toggle></div>
        <button type="button" class="mobile-filter-toggle" :aria-expanded="mobileFilters" @click="mobileFilters=!mobileFilters"><q-icon name="tune"/> Buscar y filtrar <q-icon :name="mobileFilters?'expand_less':'expand_more'"/></button><q-form class="filters" :class="{'filters-open':mobileFilters}" @submit="applyFilters">
          <q-input dark outlined dense v-model="search" label="Buscar título" maxlength="100" clearable/>
          <q-select dark outlined dense v-model="kind" :options="kinds" emit-value map-options label="Tipo"/>
          <q-select dark outlined dense v-model="status" :options="statuses" emit-value map-options label="Estado"/>
          <q-btn color="deep-orange" type="submit" label="Filtrar" no-caps :disable="!overview?.ready"/>
        </q-form>
        <q-spinner v-if="loading" color="deep-orange" size="36px"/>
        <div v-else-if="overview?.ready&&!items.length" class="empty-state"><q-icon name="perm_media" size="48px"/><h3>Sin publicaciones para mostrar</h3><p>{{search||kind||status?'Prueba con otros filtros.':'Crea tu primera producción audiovisual.'}}</p><q-btn v-if="search||kind||status" outline color="deep-orange" label="Limpiar filtros" no-caps @click="resetFilters"/><q-btn v-else unelevated color="deep-orange" icon="add" label="Nueva publicación" no-caps @click="goSection('publicar')"/></div>
        <div v-show="!loading" class="media-grid" :class="{'media-list':libraryView==='list'}">
          <article v-for="item in items" :key="item.id" class="media">
            <button class="thumbnail" @click="openPreview(item)" :aria-label="'Ver '+item.title"><img v-if="item.poster_url||item.kind==='photo'" :src="mediaUrl(item.poster_url||item.url)" alt="" loading="lazy"/><q-icon :name="item.kind==='video'?'play_circle':'image'" size="38px"/><span>Vista previa</span></button>
            <div class="media-copy"><span class="state" :class="{live:item.published}">{{item.published?'Publicado':'Borrador'}}</span><h3>{{item.title}}</h3><p>{{item.description||'Sin descripción'}}</p><div class="media-actions"><q-btn flat dense color="deep-orange" icon="edit" label="Editar" no-caps @click="openEdit(item)"/><q-btn v-if="item.kind==='video'" flat dense color="deep-orange" icon="content_cut" label="Recortar" no-caps :disable="busy" @click="openVideoEditor(item)"/><q-btn v-if="item.kind==='video'" flat dense color="deep-orange" icon="image" label="Portada" no-caps @click="openPoster(item)"/><q-btn outline dense color="deep-orange" :label="item.published?'Retirar':'Publicar'" no-caps :disable="busy" @click="publish(item)"/><q-btn flat dense color="negative" icon="delete_forever" label="Eliminar" no-caps :disable="busy||deleteBusy" @click="requestDelete(item)"/></div></div>
          </article>
        </div>
        <q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" @update:model-value="load"/>
      </section>
      <section v-show="activeSection==='papelera'" id="papelera" class="section trash-panel">
        <div class="section-title">
          <div><h2>Papelera de reciclaje</h2><span>{{trashTotal}} elementos conservados durante 7 días</span></div>
          <q-btn outline color="negative" icon="delete_sweep" label="Vaciar papelera" no-caps :disable="busy||trashLoading||!trashTotal" @click="requestEmptyTrash"/>
        </div>
        <q-banner rounded class="trash-banner">
          Los videos y fotografías permanecen en R2 durante 7 días. Puedes restaurarlos antes del vencimiento. Al vaciar la papelera se eliminarán definitivamente los archivos originales y sus portadas.
        </q-banner>
        <q-spinner v-if="trashLoading" color="deep-orange" size="36px"/>
        <div v-else-if="!trashItems.length" class="empty-state">
          <q-icon name="delete_outline" size="48px"/>
          <h3>La papelera está vacía</h3>
          <p>El contenido que envíes aquí estará disponible para restaurarlo durante 7 días.</p>
          <q-btn outline color="deep-orange" label="Volver a la biblioteca" no-caps @click="goSection('biblioteca')"/>
        </div>
        <div v-else class="trash-grid">
          <article v-for="item in trashItems" :key="item.id" class="trash-card">
            <div class="trash-icon"><q-icon :name="item.kind==='video'?'movie':'image'" size="28px"/></div>
            <div class="trash-copy">
              <span class="trash-kind">{{item.kind==='video'?'VIDEO':'FOTOGRAFÍA'}} · {{item.published?'PUBLICADO':'BORRADOR'}}</span>
              <h3>{{item.title}}</h3>
              <p>{{item.description||'Sin descripción'}}</p>
              <small>Eliminado: {{formatTrashDate(item.deleted_at)}}</small>
              <small v-if="item.deleted_by_name">Eliminado por: {{item.deleted_by_name}}</small>
              <small v-else-if="item.deleted_by">Eliminado por cuenta #{{item.deleted_by}}</small>
              <small>Vence: {{formatTrashDate(item.expires_at)}} · {{daysRemaining(item)}} días restantes</small>
            </div>
            <div class="trash-card-actions">
              <q-btn unelevated color="deep-orange" icon="restore" label="Restaurar" no-caps :disable="busy" @click="restoreMedia(item)"/>
            </div>
          </article>
        </div>
        <q-pagination v-if="trashLast>1" v-model="trashPage" :max="trashLast" color="deep-orange" @update:model-value="loadTrash"/>
      </section>
      <section v-show="activeSection==='actividad'" id="actividad" class="section activity-panel">
        <div class="section-title">
          <div><h2>Historial de actividad</h2><span>{{activityTotal}} operaciones registradas</span></div>
          <q-btn flat color="deep-orange" icon="refresh" label="Actualizar historial" no-caps :disable="activityLoading||busy" @click="loadActivity"/>
        </div>
        <q-banner rounded class="activity-banner">
          Registro de operaciones del estudio. Cada entrada identifica al usuario responsable y conserva la fecha, el tipo de cambio y el contenido afectado.
        </q-banner>
        <q-form class="activity-filters" @submit.prevent="applyActivityFilters">
          <q-input dark outlined dense clearable v-model="activitySearch" label="Buscar usuario o contenido"/>
          <q-select dark outlined dense clearable emit-value map-options v-model="activityAction" :options="activityActions" label="Tipo de actividad"/>
          <q-input dark outlined dense v-model="activityFrom" type="date" label="Desde"/>
          <q-input dark outlined dense v-model="activityTo" type="date" label="Hasta"/>
          <div class="activity-filter-actions">
            <q-btn color="deep-orange" type="submit" label="Filtrar" no-caps :disable="activityLoading"/>
            <q-btn flat color="grey-4" label="Limpiar" no-caps :disable="activityLoading" @click="resetActivityFilters"/>
          </div>
        </q-form>
        <q-spinner v-if="activityLoading" color="deep-orange" size="36px"/>
        <div v-else-if="!activityItems.length" class="empty-state">
          <q-icon name="history" size="48px"/>
          <h3>No hay actividad para mostrar</h3>
          <p>{{activitySearch||activityAction||activityFrom||activityTo?'Prueba con otros filtros.':'Las próximas operaciones del estudio aparecerán aquí.'}}</p>
        </div>
        <div v-else class="activity-list">
          <article v-for="entry in activityItems" :key="entry.id" class="activity-card">
            <div class="activity-icon"><q-icon :name="activityIcon(entry.action)" size="23px"/></div>
            <div class="activity-copy">
              <div class="activity-heading"><strong>{{entry.label}}</strong><time>{{formatTrashDate(entry.created_at)}}</time></div>
              <p>{{entry.description||entry.label}}</p>
              <div class="activity-meta">
                <span><q-icon name="person" size="14px"/> {{entry.actor_name}}</span>
                <span v-if="entry.details?.title||entry.details?.brand"><q-icon name="folder_open" size="14px"/> {{entry.details.title||entry.details.brand}}</span>
                <span v-if="entry.details?.kind">{{entry.details.kind==='video'?'Video':entry.details.kind==='photo'?'Fotografía':entry.details.kind}}</span>
                <span v-if="entry.details?.changed_fields?.length">Campos: {{entry.details.changed_fields.map(activityFieldLabel).join(', ')}}</span>
                <span v-if="entry.details?.media_count!==undefined">{{entry.details.media_count}} elementos</span>
                <span v-if="entry.details?.deleted_count!==undefined">{{entry.details.deleted_count}} eliminados · {{entry.details.failed_count||0}} pendientes</span>
              </div>
            </div>
          </article>
        </div>
        <q-pagination v-if="activityLast>1" v-model="activityPage" :max="activityLast" color="deep-orange" @update:model-value="loadActivity"/>
      </section>
      <section v-show="activeSection==='security'" id="security" class="section security-panel">
        <div class="section-title">
          <div><h2>Centro de seguridad</h2><span>Control de accesos, sesiones y cambios de permisos</span></div>
          <div class="security-actions no-print">
            <q-btn outline color="grey-4" icon="refresh" label="Actualizar" no-caps :loading="securityLoading||securitySessionsLoading" @click="loadSecurity"/>
            <q-btn outline color="deep-orange" icon="table_view" label="Exportar para Excel" no-caps @click="exportSecurityCsv"/>
            <q-btn flat color="grey-4" icon="picture_as_pdf" label="Imprimir / PDF" no-caps @click="printSecurityReport"/>
          </div>
        </div>
        <q-banner rounded class="security-banner">
          <template #avatar><q-icon name="verified_user" size="26px"/></template>
          La revisión detecta 5 o más intentos fallidos desde una misma dirección IP en 15 minutos. Las alertas son preventivas: no se bloquean cuentas automáticamente para evitar interrumpir accesos legítimos.
        </q-banner>
        <q-form class="security-export-filter no-print" @submit.prevent="exportSecurityCsv">
          <q-input dark outlined dense v-model="securityFrom" type="date" label="Exportar desde"/>
          <q-input dark outlined dense v-model="securityTo" type="date" label="Hasta"/>
          <q-btn color="deep-orange" icon="download" label="Descargar CSV" type="submit" no-caps/>
        </q-form>
        <NexoraTwoFactor v-if="auth.user?.rol==='superadmin'" :key="'2fa-'+auth.user.id" :active="activeSection==='security'"/>
        <NexoraProtectionPreferences v-if="auth.user?.rol==='superadmin'" :key="'preferences-'+auth.user.id" :active="activeSection==='security'"/>
        <NexoraSecurityNotifications v-if="auth.user?.rol==='superadmin' && auth.user?.id" :key="auth.user.id" :user-id="auth.user.id" :active="activeSection==='security'" @unread="securityUnread=$event"/>
        <q-spinner v-if="securityLoading" color="deep-orange" size="36px"/>
        <template v-else-if="securityOverview">
          <div class="security-stats">
            <article class="security-stat"><span>Accesos rechazados · 24 h</span><strong>{{securityOverview.summary?.failed_logins_24h??0}}</strong><small>Intentos de autenticación fallidos</small></article>
            <article class="security-stat"><span>Accesos correctos · 24 h</span><strong>{{securityOverview.summary?.successful_logins_24h??0}}</strong><small>Sesiones web y de escritorio</small></article>
            <article class="security-stat"><span>Sesiones de dispositivos</span><strong>{{securityOverview.summary?.active_native_sessions??0}}</strong><small>Tokens nativos vigentes</small></article>
            <article class="security-stat" :class="{'security-stat-alert':securityOverview.summary?.suspicious_ips_15m>0}"><span>IP con actividad repetida · 15 min</span><strong>{{securityOverview.summary?.suspicious_ips_15m??0}}</strong><small>Umbral de 5 intentos por IP</small></article>
          </div>
          <div v-if="securityOverview.alerts?.length" class="security-alerts">
            <div class="security-subtitle"><h3>Alertas de acceso</h3><q-badge color="negative">{{securityOverview.alerts.length}} IP con actividad repetida</q-badge></div>
            <article v-for="alert in securityOverview.alerts" :key="alert.ip" class="security-alert">
              <q-icon name="gpp_maybe" color="negative" size="24px"/>
              <div><strong>{{alert.ip}}</strong><small>{{alert.attempts}} intentos fallidos · último: {{formatTrashDate(alert.last_attempt)}}</small></div>
            </article>
          </div>
          <div v-else class="security-clear"><q-icon name="shield_check" size="20px"/> No se detectan IP que superen el umbral de intentos fallidos en los últimos 15 minutos.</div>
          <div v-if="securityOverview.admin_alerts?.length" class="security-admin-alerts">
            <div class="security-subtitle"><h3>Operaciones administrativas importantes</h3><q-badge color="warning">{{securityOverview.admin_alerts.length}} cambios · 24 h</q-badge></div>
            <article v-for="event in securityOverview.admin_alerts" :key="event.id" class="security-alert">
              <q-icon :name="event.action.includes('permisos')?'admin_panel_settings':'manage_accounts'" color="warning" size="22px"/>
              <div><strong>{{event.label}}</strong><small>{{event.description||event.label}}</small><small>{{event.actor}} · {{formatTrashDate(event.created_at)}}<template v-if="event.ip"> · IP {{event.ip}}</template></small></div>
            </article>
          </div>
          <div class="security-columns">
            <section class="security-subpanel">
              <div class="security-subtitle"><h3>Intentos rechazados recientes</h3><span>Últimos 7 días</span></div>
              <div v-if="!securityOverview.recent_failures?.length" class="security-empty">No hay intentos fallidos recientes registrados.</div>
              <article v-for="event in securityOverview.recent_failures||[]" :key="event.id" class="security-event">
                <q-icon name="lock" color="negative"/>
                <div><strong>{{event.label}}</strong><small>{{event.actor}} · {{event.reason||'Intento rechazado'}}</small><small>IP {{event.ip||'no disponible'}} · {{formatTrashDate(event.created_at)}}</small></div>
              </article>
            </section>
            <section class="security-subpanel">
              <div class="security-subtitle"><h3>Actividad administrativa</h3><span>Últimos 30 días</span></div>
              <div v-if="!securityOverview.recent_activity?.length" class="security-empty">Todavía no hay eventos administrativos recientes.</div>
              <article v-for="event in securityOverview.recent_activity||[]" :key="event.id" class="security-event">
                <q-icon :name="event.action.includes('permisos')?'admin_panel_settings':event.action.includes('sesion')?'devices':'manage_accounts'" color="deep-orange"/>
                <div><strong>{{event.label}}</strong><small>{{event.description||event.label}}</small><small>{{event.actor}} · {{formatTrashDate(event.created_at)}}<template v-if="event.ip"> · IP {{event.ip}}</template></small></div>
              </article>
            </section>
          </div>
          <div class="security-sessions-heading">
            <div><h3>Sesiones de dispositivos</h3><span>{{securitySessionsTotal}} sesiones registradas</span></div>
            <q-btn flat color="deep-orange" icon="refresh" label="Actualizar sesiones" no-caps :loading="securitySessionsLoading" @click="loadSecuritySessions"/>
          </div>
          <q-form class="security-session-filter no-print" @submit.prevent="applySecuritySessionSearch">
            <q-input dark outlined dense clearable v-model="securitySessionSearch" label="Buscar usuario o rol"/>
            <q-btn color="deep-orange" type="submit" label="Buscar" no-caps :disable="securitySessionsLoading"/>
            <q-btn flat color="grey-4" label="Limpiar" no-caps :disable="securitySessionsLoading" @click="resetSecuritySessionSearch"/>
          </q-form>
          <q-spinner v-if="securitySessionsLoading" color="deep-orange" size="30px"/>
          <div v-else-if="!securitySessions.length" class="security-empty">No hay sesiones nativas activas para mostrar.</div>
          <div v-else class="security-session-list">
            <article v-for="session in securitySessions" :key="session.id" class="security-session">
              <div class="security-device"><q-icon :name="session.platform==='android'?'phone_android':session.platform==='ios'?'phone_iphone':session.platform==='windows'?'desktop_windows':session.platform==='macos'?'laptop_mac':'devices'" size="25px"/></div>
              <div class="security-session-copy">
                <div class="security-session-title"><strong>{{session.user_name||session.username}}</strong><q-badge :color="session.user_status==='activo'?'positive':'warning'">{{session.user_status}}</q-badge><q-badge v-if="session.current_user" color="info">Sesión actual</q-badge></div>
                <small>@{{session.username}} · {{session.role}} · {{session.platform}}</small>
                <small>{{session.device_label}} · Creada {{formatTrashDate(session.created_at)}}</small>
                <small>Último uso: {{formatTrashDate(session.last_used_at)}} · Expira: {{formatTrashDate(session.expires_at)}}</small>
              </div>
              <div class="security-session-actions no-print">
                <q-btn flat dense color="negative" icon="logout" label="Revocar" no-caps :disable="session.current_user" @click="requestSecurityRevoke(session)"/>
                <q-btn flat dense color="deep-orange" icon="phonelink_erase" label="Cerrar todas" no-caps @click="requestSecurityRevokeUser(session)"/>
              </div>
            </article>
          </div>
          <q-pagination v-if="securitySessionsLast>1" v-model="securitySessionsPage" :max="securitySessionsLast" color="deep-orange" @update:model-value="loadSecuritySessions"/>
          <p class="security-footnote">Por seguridad, el panel no muestra tokens, contraseñas ni identificadores completos de dispositivos. Para revocar una sesión se vuelve a solicitar la contraseña actual del superadministrador.</p>
        </template>
        <div v-else class="empty-state"><q-icon name="shield" size="44px"/><h3>Centro de seguridad no disponible</h3><p>Actualiza el panel para consultar los accesos y sesiones.</p></div>
      </section>
      <q-dialog v-model="securityRevokeDialog" persistent>
        <q-card dark class="dialog delete-dialog">
          <q-card-section>
            <div class="delete-heading"><q-icon name="security" color="negative" size="25px"/><h2>{{securityRevokeMode==='user'?'Cerrar sesiones del usuario':'Revocar sesión del dispositivo'}}</h2></div>
            <p v-if="securityRevokeTarget">Se {{securityRevokeMode==='user'?'cerrarán las sesiones nativas de':'revocará el acceso de'}} <strong>{{securityRevokeTarget.user_name||securityRevokeTarget.username}}</strong>. {{securityRevokeMode==='user'?'La sesión web del panel no se modifica.':'El dispositivo tendrá que volver a iniciar sesión.'}}</p>
            <p class="delete-hint">Confirma tu contraseña actual. No se almacena ni se añade al historial.</p>
          </q-card-section>
          <q-form @submit="confirmSecurityRevoke">
            <q-card-section class="form">
              <q-input dark outlined v-model="securityRevokePassword" type="password" autocomplete="current-password" label="Contraseña actual del superadministrador" :disable="securityRevokeBusy" :rules="[v=>!!v||'Ingresa tu contraseña']"/>
              <p v-if="securityRevokeError" class="delete-error" role="alert">{{securityRevokeError}}</p>
            </q-card-section>
            <q-card-actions align="right">
              <q-btn flat label="Cancelar" :disable="securityRevokeBusy" @click="closeSecurityRevoke"/>
              <q-btn color="negative" icon="logout" :label="securityRevokeMode==='user'?'Cerrar sesiones':'Revocar sesión'" type="submit" :loading="securityRevokeBusy" :disable="securityRevokeBusy||!securityRevokePassword"/>
            </q-card-actions>
          </q-form>
        </q-card>
      </q-dialog>
      <q-dialog v-model="photoEditor" persistent maximized><NexoraPhotoStudio v-if="photoEditor" :user-id="auth.user?.id" @close="photoEditor=false"/></q-dialog>
      <q-dialog v-model="videoEditor" persistent maximized><SensacionesVideoEditor v-if="videoEditor" :item="editorItem" :initial-file="editorFile" :initial-tool="editorTool" :user-id="auth.user?.id" :max-bytes="overview?.max_video_bytes||3145728" @close="videoEditor=false" @result="acceptVideoEdit"/></q-dialog>
      <q-dialog v-model="editing"><q-card dark class="dialog"><q-card-section><h2>Editar publicación</h2></q-card-section><q-form @submit="saveEdit"><q-card-section class="form"><q-input dark outlined v-model="editTitle" label="Título" maxlength="150" :rules="[v=>!!v?.trim()||'Escribe un título']"/><q-input dark outlined v-model="editDescription" label="Descripción" type="textarea" maxlength="2000"/></q-card-section><q-card-actions align="right"><q-btn flat label="Cancelar" v-close-popup/><q-btn color="deep-orange" label="Guardar" type="submit" :loading="busy"/></q-card-actions></q-form></q-card></q-dialog>
      <q-dialog v-model="deleteDialog" persistent>
        <q-card dark class="dialog delete-dialog">
          <q-card-section>
            <div class="delete-heading"><q-icon name="delete_sweep" color="deep-orange" size="25px"/> <h2>Mover a la papelera</h2></div>
            <p>Vas a mover <strong>{{deleteTarget?.title}}</strong> ({{deleteTarget?.kind==='video'?'video':'fotografía'}} · {{deleteTarget?.published?'publicado':'borrador'}}).</p>
            <q-banner rounded class="bg-orange-10 text-white">El original y su portada se conservarán durante 7 días. Podrás restaurarlos desde la Papelera de reciclaje.</q-banner>
            <p class="delete-hint">Por seguridad, confirma con la contraseña actual de tu cuenta. No se guarda en el navegador.</p>
          </q-card-section>
          <q-form @submit="deleteMedia">
            <q-card-section class="form">
              <q-input dark outlined v-model="deletePassword" type="password" autocomplete="current-password" label="Contraseña actual de tu cuenta" :disable="deleteBusy" :rules="[v=>!!v||'Ingresa tu contraseña']"/>
              <p v-if="deleteError" class="delete-error" role="alert">{{deleteError}}</p>
            </q-card-section>
            <q-card-actions align="right">
              <q-btn flat label="Cancelar" :disable="deleteBusy" @click="closeDeleteDialog"/>
              <q-btn color="deep-orange" icon="delete_sweep" label="Mover a la papelera" type="submit" :loading="deleteBusy" :disable="deleteBusy||!deletePassword"/>
            </q-card-actions>
          </q-form>
        </q-card>
      </q-dialog>
      <q-dialog v-model="emptyTrashDialog" persistent>
        <q-card dark class="dialog delete-dialog">
          <q-card-section>
            <div class="delete-heading"><q-icon name="warning_amber" color="negative" size="25px"/> <h2>Vaciar papelera definitivamente</h2></div>
            <p>Esta acción eliminará permanentemente <strong>{{trashTotal}} elementos</strong>, incluidos los archivos originales y las portadas que todavía permanezcan aquí.</p>
            <q-banner rounded class="bg-negative text-white">No podrás recuperar estos contenidos después de confirmar.</q-banner>
            <p class="delete-hint">Confirma con la contraseña actual de tu cuenta. La contraseña no se guarda en el navegador.</p>
          </q-card-section>
          <q-form @submit="emptyTrash">
            <q-card-section class="form">
              <q-input dark outlined v-model="emptyTrashPassword" type="password" autocomplete="current-password" label="Contraseña actual de tu cuenta" :disable="emptyTrashBusy" :rules="[v=>!!v||'Ingresa tu contraseña']"/>
              <p v-if="emptyTrashError" class="delete-error" role="alert">{{emptyTrashError}}</p>
            </q-card-section>
            <q-card-actions align="right">
              <q-btn flat label="Cancelar" :disable="emptyTrashBusy" @click="closeEmptyTrashDialog"/>
              <q-btn color="negative" icon="delete_forever" label="Vaciar definitivamente" type="submit" :loading="emptyTrashBusy" :disable="emptyTrashBusy||!emptyTrashPassword"/>
            </q-card-actions>
          </q-form>
        </q-card>
      </q-dialog>
      <q-dialog v-model="posterDialog"><q-card dark class="dialog"><q-card-section><h2>Portada del video</h2><p>Sube una imagen o selecciona el archivo original para capturar un fotograma.</p></q-card-section><q-card-section class="form"><q-file dark outlined v-model="replacementPoster" label="Imagen (hasta 1 MiB)" accept=".jpg,.jpeg,.png,.webp" :max-file-size="1048576" clearable/><q-file dark outlined v-model="originalVideo" label="Video original (captura local)" accept=".mp4,.webm" clearable/><p v-if="posterError">{{posterError}}</p></q-card-section><q-card-actions align="right"><q-btn flat label="Cancelar" v-close-popup :disable="busy"/><q-btn color="deep-orange" label="Guardar portada" :disable="!replacementPoster&&!originalVideo" :loading="busy" @click="replacePoster"/></q-card-actions></q-card></q-dialog>
      <q-dialog :model-value="!!preview" @update:model-value="v=>{if(!v)preview=null}" maximized><div class="preview"><q-btn flat color="white" label="Cerrar" @click="preview=null"/><video v-if="preview?.kind==='video'" :src="mediaUrl(preview.url)" :poster="mediaUrl(preview.poster_url)" controls playsinline preload="metadata"/><img v-else-if="preview" :src="mediaUrl(preview.url)" :alt="preview.title"/><p v-if="preview">{{preview.title}}</p></div></q-dialog>
    </div>
  </main>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount,watch,nextTick} from 'vue'
import {useRouter} from 'vue-router'
import {useAuthStore} from '../stores/auth'
import axios from 'axios'
import {api,initCsrf} from '../boot/axios'
import {mediaUrl} from '../services/sensacionesMedia'
import {capturePoster} from '../services/sensacionesPoster'
import {validateUpload,uploadFraction,requiresDirectUpload} from '../services/sensacionesUpload'
import SensacionesVideoEditor from '../components/SensacionesVideoEditor.vue'
import NexoraMediaFinder from '../components/NexoraMediaFinder.vue'
import NexoraGoogleMedia from '../components/NexoraGoogleMedia.vue'
import NexoraCreatorWorkspace from '../components/NexoraCreatorWorkspace.vue'
import NexoraCreativeHome from '../components/NexoraCreativeHome.vue'
import NexoraInstallButton from '../components/NexoraInstallButton.vue'
import NexoraPhotoStudio from '../components/NexoraPhotoStudio.vue'
import {workspaceTool,workspaceRequestId} from '../services/nexoraWorkspace'
import NexoraBatchUpload from '../components/NexoraBatchUpload.vue'
import NexoraCommunityModeration from '../components/NexoraCommunityModeration.vue'
import NexoraCreatorAdmin from '../components/NexoraCreatorAdmin.vue'
import NexoraControlCenter from '../components/NexoraControlCenter.vue'
import NexoraSecurityNotifications from '../components/NexoraSecurityNotifications.vue'
import NexoraTwoFactor from '../components/NexoraTwoFactor.vue'
import NexoraProtectionPreferences from '../components/NexoraProtectionPreferences.vue'
import NexoraBackupCenter from '../components/NexoraBackupCenter.vue'
import NexoraCustomerAdmin from '../components/NexoraCustomerAdmin.vue'
const router=useRouter(),auth=useAuthStore()
const overview=ref(null),title=ref(''),description=ref(''),file=ref(null),items=ref([]),error=ref(''),notice=ref(''),busy=ref(false),loading=ref(false),page=ref(1),last=ref(1),progress=ref(0)
const batchBusy=ref(false)
const photoEditor=ref(false)
const videoEditor=ref(false),editorItem=ref(null),editorFile=ref(null),editorTool=ref('media')
const posterFile=ref(null),posterDialog=ref(false),replacementPoster=ref(null),originalVideo=ref(null),posterTarget=ref(null),posterError=ref('')
const localPreview=ref(''),uploadStage=ref(''),uploadProgressKnown=ref(false)
const localVideo=ref(null),previewDuration=ref(0),posterPreview=ref(''),posterWorking=ref(false),posterCaptureError=ref('')
let posterRevision=0,disposed=false
watch(file,selected=>{
  ++posterRevision;previewDuration.value=0;posterCaptureError.value='';posterWorking.value=false
  posterFile.value=null
  if(localPreview.value)URL.revokeObjectURL(localPreview.value)
  localPreview.value=selected?URL.createObjectURL(selected):''
})
watch(posterFile,selected=>{
  if(posterPreview.value)URL.revokeObjectURL(posterPreview.value)
  posterPreview.value=selected?URL.createObjectURL(selected):''
})
function readPreviewDuration(){
  const d=localVideo.value?.duration
  previewDuration.value=Number.isFinite(d)&&d>0?d:0
}
async function captureCurrentPoster(){
  const selected=file.value,v=localVideo.value,d=previewDuration.value
  if(busy.value||posterWorking.value||!selected||!v||!d)return
  const revision=++posterRevision
  posterWorking.value=true;posterCaptureError.value=''
  try{
    const image=await capturePoster(selected,v.currentTime/d)
    if(!disposed&&revision===posterRevision&&file.value===selected)posterFile.value=image
  }catch{
    if(!disposed&&revision===posterRevision)posterCaptureError.value='No se pudo capturar este fotograma. Prueba otro momento o sube una portada.'
  }finally{if(!disposed&&revision===posterRevision)posterWorking.value=false}
}
onBeforeUnmount(()=>{disposed=true;++posterRevision;if(localPreview.value)URL.revokeObjectURL(localPreview.value);if(posterPreview.value)URL.revokeObjectURL(posterPreview.value)})
const uploadValidation=computed(()=>file.value?validateUpload(file.value,overview.value):'')
function reportUpload(e){
  const fraction=uploadFraction(e)
  uploadProgressKnown.value=fraction!==null
  if(fraction!==null)progress.value=fraction
}
const search=ref(''),kind=ref(''),status=ref(''),editing=ref(false),editId=ref(null),editTitle=ref(''),editDescription=ref(''),preview=ref(null)
const deleteDialog=ref(false),deleteTarget=ref(null),deletePassword=ref(''),deleteError=ref(''),deleteBusy=ref(false)
const trashItems=ref([]),trashTotal=ref(0),trashPage=ref(1),trashLast=ref(1),trashLoading=ref(false)
const activityItems=ref([]),activityTotal=ref(0),activityPage=ref(1),activityLast=ref(1),activityLoading=ref(false)
const activitySearch=ref(''),activityAction=ref(''),activityFrom=ref(''),activityTo=ref('')
const securityUnread=ref(0)
const securityOverview=ref(null),securitySessions=ref([]),securitySessionsTotal=ref(0),securitySessionsPage=ref(1),securitySessionsLast=ref(1)
const securityLoading=ref(false),securitySessionsLoading=ref(false),securitySessionSearch=ref('')
const securityRevokeDialog=ref(false),securityRevokeMode=ref('session'),securityRevokeTarget=ref(null),securityRevokePassword=ref(''),securityRevokeError=ref(''),securityRevokeBusy=ref(false)
const securityFrom=ref(''),securityTo=ref('')
const emptyTrashDialog=ref(false),emptyTrashPassword=ref(''),emptyTrashError=ref(''),emptyTrashBusy=ref(false)
const activityActions=[
 {label:'Todas las actividades',value:''},
 {label:'Contenido subido',value:'nexora_media_created'},
 {label:'Contenido modificado',value:'nexora_media_updated'},
 {label:'Contenido publicado',value:'nexora_media_published'},
 {label:'Publicación retirada',value:'nexora_media_unpublished'},
 {label:'Enviado a la papelera',value:'nexora_media_trashed'},
 {label:'Contenido restaurado',value:'nexora_media_restored'},
 {label:'Papelera vaciada',value:'nexora_media_trash_emptied'},
 {label:'Eliminación rechazada',value:'nexora_media_delete_rejected'},
 {label:'Vaciado rechazado',value:'nexora_media_trash_empty_rejected'},
 {label:'Portada modificada',value:'nexora_media_poster_updated'},
 {label:'Identidad visual modificada',value:'nexora_brand_settings_updated'},
 {label:'Álbum o proyecto creado',value:'nexora_collection_created'},
 {label:'Álbum o proyecto modificado',value:'nexora_collection_updated'},
]
const kinds=[{label:'Todos',value:''},{label:'Fotografías',value:'photo'},{label:'Videos',value:'video'}]
const statuses=[{label:'Todos',value:''},{label:'Publicados',value:'published'},{label:'Borradores',value:'draft'}]
const stats=[{key:'photos',label:'Fotografías',icon:'image'},{key:'videos',label:'Videos',icon:'movie'},{key:'published',label:'Publicados',icon:'public'},{key:'drafts',label:'Borradores',icon:'edit_note'},{key:'albums',label:'Álbumes',icon:'collections'},{key:'projects',label:'Proyectos',icon:'folder'},{key:'comparisons',label:'Comparaciones',icon:'compare'}]
const healthChecks=computed(()=>{const d=overview.value?.diagnostics;if(!d)return [];return [
{label:'Base de datos',ok:d.database_available,detail:d.database_available?'Conectada · '+d.database_driver:'No disponible'},
{label:'Tablas audiovisuales',ok:d.schema_ready,detail:Object.values(d.tables||{}).filter(Boolean).length+' de 5 detectadas'},
{label:'Módulo Nexora',ok:d.module_enabled,detail:d.module_enabled?'Habilitado por configuración':'Desactivado por configuración'},
{label:'Almacenamiento',ok:d.storage_configured,detail:d.storage_configured?'Configurado · conexión aún no probada':'Persistencia no configurada'},
{label:'Videos grandes',ok:d.large_uploads_enabled,detail:d.large_uploads_enabled?'Habilitados por configuración':'Desactivados'},
{label:'Marca de agua',ok:d.watermark_available,detail:d.watermark_available?'GD y opción habilitados':'No habilitada'}
]})
const fileLabel=computed(()=>overview.value?.direct_uploads?'Foto (15 MiB) o video (250 MiB)':'Foto o video (3 MiB)')
const workspace=ref(null),activeSection=ref('inicio'),libraryView=ref('grid'),mobileNavOpen=ref(false),workspacePlanId=ref(null)
const createSheet=ref(false),mobileFilters=ref(false),mobileStats=ref(false)
const createActions=[{id:'video',label:'Editar video',description:'Recortes, efectos y sonido',icon:'movie'},{id:'photo',label:'Editar foto',description:'Color, fondos y retoque',icon:'photo_camera'},{id:'plan',label:'Plan de producción',description:'Organiza un proyecto',icon:'dashboard_customize'},{id:'publish',label:'Subir contenido',description:'Guarda un borrador',icon:'cloud_upload'}]
function chooseCreate(id){if(busy.value)return;createSheet.value=false;if(id==='video')openVideoEditor();else if(id==='photo')openWorkspaceTool('photo');else if(id==='plan')goSection('creator-workspace');else if(id==='publish')goSection('publicar')}
const railCompact=ref(false)
onMounted(()=>{try{railCompact.value=localStorage.getItem('nexora:rail-compact')==='1';const saved=localStorage.getItem('nexora:library-view');if(['grid','list'].includes(saved))libraryView.value=saved}catch{/* optional storage */}})
watch(railCompact,v=>{try{localStorage.setItem('nexora:rail-compact',v?'1':'0')}catch{/* optional storage */}})
watch(libraryView,v=>{try{localStorage.setItem('nexora:library-view',v)}catch{/* optional storage */}})
const sectionCopy={integrations:{label:'INTEGRACIONES',title:'Integraciones y servicios de Google',description:'Administra tu clave, comprueba la conexión y consulta las cuotas del proyecto.'},'media-finder':{label:'MEDIA FINDER',title:'Buscar y descargar',description:'Descubre archivos multimedia autorizados e impórtalos a tus producciones.'},'creator-workspace':{label:'CREATOR WORKSPACE',title:'Centro de creación',description:'Organiza tu próxima producción y accede directamente a las herramientas.'},inicio:{label:'PANEL CREATIVO',title:'Tu espacio de creación.',description:'Organiza, edita y publica tus producciones audiovisuales.'},biblioteca:{label:'BIBLIOTECA',title:'Biblioteca multimedia',description:'Revisa tus producciones, edita metadatos y administra publicaciones.'},papelera:{label:'PAPELERA',title:'Papelera de reciclaje',description:'Restaura tus fotografías y videos durante los 7 días de recuperación.'},actividad:{label:'ACTIVIDAD',title:'Historial de actividad',description:'Consulta quién realizó cada operación y cuándo ocurrió.'},security:{label:'SEGURIDAD',title:'Centro de seguridad',description:'Supervisa accesos, sesiones de dispositivos y cambios de permisos.'},publicar:{label:'PUBLICAR',title:'Nueva producción',description:'Prepara tus fotografías y videos para el portafolio.'},customers:{label:'CLIENTES',title:'Clientes y mensajes',description:'Aprueba accesos y responde solicitudes de fotografía, video y diseño.'},community:{label:'COMUNIDAD',title:'Comunidad creativa',description:'Revisa las propuestas de los colaboradores.'},creators:{label:'CREADORES',title:'Creator Profiles',description:'Administra perfiles y portafolios autorizados.'},control:{label:'CONTROL CENTER',title:'Control Center',description:'Consulta cuotas, reservas y estado técnico del almacenamiento.'},estado:{label:'DIAGNÓSTICO',title:'Estado del estudio',description:'Comprueba la disponibilidad del módulo sin modificar datos.'}}
const workspaceRequest=ref(null),workspaceThread=ref(null)
function planCustomerRequest(request){if(busy.value||!workspaceRequestId(request?.id))return;goSection('creator-workspace');workspaceRequest.value={id:workspaceRequestId(request.id),customerId:workspaceRequestId(request.customerId)}}
function openWorkspaceRequest(id){if(busy.value||!workspaceRequestId(id))return;goSection('customers');workspaceThread.value=workspaceRequestId(id)}
function goSection(id){if(!Object.hasOwn(sectionCopy,id))return;createSheet.value=false;mobileNavOpen.value=false;workspacePlanId.value=null;workspaceRequest.value=null;workspaceThread.value=null;activeSection.value=id;if(id==='papelera')loadTrash();if(id==='actividad')loadActivity();if(id==='security')loadSecurity();nextTick(()=>workspace.value?.scrollIntoView({behavior:'smooth',block:'start'}))}
function resetFilters(){search.value='';kind.value='';status.value='';return applyFilters()}
function openStat(key){if(['albums','projects','comparisons'].includes(key)){router.push('/sensaciones/studio/colecciones');return}search.value='';kind.value=key==='photos'?'photo':key==='videos'?'video':'';status.value=key==='published'?'published':key==='drafts'?'draft':'';goSection('biblioteca');applyFilters()}
function setBatchBusy(value){batchBusy.value=value;busy.value=value}
async function logout(){if(busy.value)return;await auth.logout();await router.replace('/')}
function fail(e){error.value=e.response?.data?.message||'No se pudo completar la operación.'}
async function loadOverview(){overview.value=(await api.get('/sensaciones/studio/overview')).data}
let libraryRevision=0,trashRevision=0,activityRevision=0
async function load(){
  const revision=++libraryRevision
  if(!overview.value?.ready){items.value=[];last.value=1;loading.value=false;return}
  loading.value=true
  try{
    const {data}=await api.get('/sensaciones/studio/media',{params:{page:page.value,q:search.value||undefined,kind:kind.value||undefined,status:status.value||undefined}})
    if(disposed||revision!==libraryRevision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta de biblioteca inválida')
    items.value=data.data;last.value=Math.max(1,Number(data.last_page)||1)
    if(page.value>last.value){page.value=last.value;return await load()}
  }catch(e){if(!disposed&&revision===libraryRevision){items.value=[];fail(e)}}finally{if(!disposed&&revision===libraryRevision)loading.value=false}
}
async function loadTrash(){
  const revision=++trashRevision
  if(!overview.value?.ready){trashItems.value=[];trashTotal.value=0;trashLast.value=1;trashLoading.value=false;return}
  trashLoading.value=true
  try{
    const {data}=await api.get('/sensaciones/studio/trash',{params:{page:trashPage.value}})
    if(disposed||revision!==trashRevision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta de papelera inválida')
    trashItems.value=data.data;trashTotal.value=Math.max(0,Number(data.total)||0);trashLast.value=Math.max(1,Number(data.last_page)||1)
    if(trashPage.value>trashLast.value){trashPage.value=trashLast.value;return await loadTrash()}
  }catch(e){if(!disposed&&revision===trashRevision){trashItems.value=[];trashTotal.value=0;fail(e)}}finally{if(!disposed&&revision===trashRevision)trashLoading.value=false}
}
function formatTrashDate(value){if(!value)return 'No disponible';const date=new Date(value);return Number.isNaN(date.getTime())?'Fecha no disponible':date.toLocaleString('es-BO',{dateStyle:'medium',timeStyle:'short'})}
function daysRemaining(item){const remaining=Date.parse(item?.expires_at)-Date.now();return Number.isFinite(remaining)?Math.max(0,Math.ceil(remaining/86400000)):0}
async function loadActivity(){
  const revision=++activityRevision
  if(!overview.value?.ready){activityItems.value=[];activityTotal.value=0;activityLast.value=1;activityLoading.value=false;return}
  activityLoading.value=true
  try{
    const {data}=await api.get('/sensaciones/studio/activity',{params:{
      page:activityPage.value,
      q:String(activitySearch.value??'').trim()||undefined,
      action:activityAction.value||undefined,
      from:activityFrom.value||undefined,
      to:activityTo.value||undefined,
      per_page:30,
    }})
    if(disposed||revision!==activityRevision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta de actividad inválida')
    activityItems.value=data.data;activityTotal.value=Math.max(0,Number(data.total)||0);activityLast.value=Math.max(1,Number(data.last_page)||1)
    if(activityPage.value>activityLast.value){activityPage.value=activityLast.value;return await loadActivity()}
  }catch(e){if(!disposed&&revision===activityRevision){activityItems.value=[];activityTotal.value=0;fail(e)}}finally{if(!disposed&&revision===activityRevision)activityLoading.value=false}
}
function applyActivityFilters(){activityPage.value=1;return loadActivity()}
function resetActivityFilters(){activitySearch.value='';activityAction.value='';activityFrom.value='';activityTo.value='';activityPage.value=1;return loadActivity()}
function activityIcon(action){
  if(action.includes('published'))return 'public'
  if(action.includes('trashed')||action.includes('trash'))return 'delete_sweep'
  if(action.includes('restored'))return 'restore'
  if(action.includes('created'))return 'cloud_upload'
  if(action.includes('poster'))return 'image'
  if(action.includes('collection'))return 'collections'
  if(action.includes('brand'))return 'palette'
  if(action.includes('updated'))return 'edit'
  return 'history'
}
function activityFieldLabel(field){return ({title:'título',description:'descripción',brand:'marca',headline:'encabezado',tagline:'eslogan',primary:'color principal',secondary:'color secundario',background:'fondo',logo_id:'logotipo',intro_id:'video de presentación',services:'servicios',seo_title:'título SEO',seo_description:'descripción SEO',watermark:'marca de agua',whatsapp:'WhatsApp'})[field]||field}
let securityRevision=0,securitySessionsRevision=0
async function loadSecurity(){
  const revision=++securityRevision
  securityLoading.value=true
  try{
    const {data}=await api.get('/sensaciones/studio/security')
    if(disposed||revision!==securityRevision)return
    securityOverview.value=data
  }catch(e){if(!disposed&&revision===securityRevision){securityOverview.value=null;fail(e)}}
  finally{if(!disposed&&revision===securityRevision)securityLoading.value=false}
  await loadSecuritySessions()
}
async function loadSecuritySessions(){
  const revision=++securitySessionsRevision
  securitySessionsLoading.value=true
  try{
    const {data}=await api.get('/sensaciones/studio/security/sessions',{params:{page:securitySessionsPage.value,q:String(securitySessionSearch.value??'').trim()||undefined,per_page:30}})
    if(disposed||revision!==securitySessionsRevision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta de sesiones inválida')
    securitySessions.value=data.data;securitySessionsTotal.value=Math.max(0,Number(data.total)||0);securitySessionsLast.value=Math.max(1,Number(data.last_page)||1)
    if(securitySessionsPage.value>securitySessionsLast.value){securitySessionsPage.value=securitySessionsLast.value;return await loadSecuritySessions()}
  }catch(e){if(!disposed&&revision===securitySessionsRevision){securitySessions.value=[];securitySessionsTotal.value=0;fail(e)}}
  finally{if(!disposed&&revision===securitySessionsRevision)securitySessionsLoading.value=false}
}
function applySecuritySessionSearch(){securitySessionsPage.value=1;return loadSecuritySessions()}
function resetSecuritySessionSearch(){securitySessionSearch.value='';securitySessionsPage.value=1;return loadSecuritySessions()}
function requestSecurityRevoke(session){if(!session||session.current_user)return;securityRevokeMode.value='session';securityRevokeTarget.value=session;securityRevokePassword.value='';securityRevokeError.value='';securityRevokeDialog.value=true}
function requestSecurityRevokeUser(session){if(!session)return;securityRevokeMode.value='user';securityRevokeTarget.value=session;securityRevokePassword.value='';securityRevokeError.value='';securityRevokeDialog.value=true}
function closeSecurityRevoke(){if(securityRevokeBusy.value)return;securityRevokeDialog.value=false;securityRevokeTarget.value=null;securityRevokePassword.value='';securityRevokeError.value=''}
async function confirmSecurityRevoke(){
  const target=securityRevokeTarget.value
  if(!target||securityRevokeBusy.value||!securityRevokePassword.value)return
  securityRevokeBusy.value=true;securityRevokeError.value=''
  try{
    await initCsrf()
    if(securityRevokeMode.value==='user'){
      await api.post('/sensaciones/studio/security/users/'+target.user_id+'/sessions/revoke',{current_password:securityRevokePassword.value})
    }else{
      await api.delete('/sensaciones/studio/security/sessions/'+target.id,{data:{current_password:securityRevokePassword.value}})
    }
    securityRevokeDialog.value=false;securityRevokeTarget.value=null;securityRevokePassword.value=''
    notice.value=securityRevokeMode.value==='user'?'Se cerraron las sesiones nativas del usuario.':'La sesión del dispositivo fue revocada.'
    await loadSecurity()
  }catch(e){securityRevokeError.value=e.response?.data?.errors?.current_password?.[0]||e.response?.data?.message||'No se pudo completar la revocación.'}
  finally{securityRevokeBusy.value=false}
}
async function exportSecurityCsv(){
  try{
    const {data}=await api.get('/sensaciones/studio/security/export',{params:{from:securityFrom.value||undefined,to:securityTo.value||undefined},responseType:'blob'})
    const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a');link.href=url;link.download='nexora-seguridad.csv';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url)
  }catch(e){fail(e)}
}
function printSecurityReport(){window.print()}
async function refresh(){error.value='';try{await loadOverview();await load();if(activeSection.value==='papelera')await loadTrash();if(activeSection.value==='actividad')await loadActivity();if(activeSection.value==='security')await loadSecurity()}catch(e){fail(e)}}
async function applyFilters(){page.value=1;await load()}
async function upload(){
  if(!file.value||busy.value||posterWorking.value||!overview.value?.uploads_available)return
  const validation=validateUpload(file.value,overview.value)
  if(validation){error.value=validation;return}
  busy.value=true;error.value='';notice.value='';progress.value=0;uploadProgressKnown.value=false
  uploadStage.value='Preparando archivo…'
  try {
    const selected=file.value
    const uploadTitle=title.value.trim(),uploadDescription=description.value
    await initCsrf()
    let id,poster=null,posterWarning=''
    if(selected.type.startsWith('video/')){
      poster=posterFile.value
      if(!poster)try{poster=await capturePoster(selected)}catch{posterWarning='No se pudo capturar la portada automáticamente. Puedes añadirla desde Biblioteca.'}
    }
    uploadStage.value='Transfiriendo archivo…'
    if(requiresDirectUpload(selected)){
      const {data}=await api.post('/sensaciones/studio/uploads',{title:uploadTitle,description:uploadDescription,mime:selected.type,bytes:selected.size})
      try{await axios.put(data.url,selected,{headers:data.headers,withCredentials:false,withXSRFToken:false,timeout:0,onUploadProgress:reportUpload})}catch{throw new Error('R2 rechazó la carga directa o el navegador bloqueó la conexión (CORS). No se publicó el video.')}
      uploadStage.value='Verificando y guardando borrador…'
      id=(await api.post('/sensaciones/studio/uploads/'+data.id+'/finish')).data.id
    }else{
      const form=new FormData();form.append('title',uploadTitle);form.append('description',uploadDescription);form.append('file',selected)
      id=(await api.post('/sensaciones/studio/media',form,{onUploadProgress:e=>{reportUpload(e);if(progress.value===1)uploadStage.value='Verificando y guardando borrador…'}})).data.id
    }
    uploadStage.value='Guardando detalles…'
    if(poster&&id)try{await savePoster(id,poster)}catch{posterWarning='Video guardado; no se pudo guardar la portada. Añádela desde Biblioteca.'}
    title.value='';description.value='';file.value=null;posterFile.value=null;page.value=1;notice.value='Borrador guardado. '+posterWarning;await refresh()
  }catch(e){error.value=e.response?.data?.message||e.message||'No se pudo cargar.'}finally{busy.value=false;uploadStage.value=''}
}
async function publish(item){if(busy.value)return;busy.value=true;error.value='';notice.value='';try{await initCsrf();await api.patch('/sensaciones/studio/media/'+item.id,{published:!item.published});notice.value=item.published?'Publicación retirada.':'Publicación visible.';await refresh()}catch(e){fail(e)}finally{busy.value=false}}
function requestDelete(item){
  if(busy.value||deleteBusy.value||!item)return
  deleteTarget.value=item;deletePassword.value='';deleteError.value='';deleteDialog.value=true
}
function closeDeleteDialog(){
  if(deleteBusy.value)return
  deleteDialog.value=false;deleteTarget.value=null;deletePassword.value='';deleteError.value=''
}
async function deleteMedia(){
  const target=deleteTarget.value
  if(!target||busy.value||deleteBusy.value||!deletePassword.value)return
  busy.value=true;deleteBusy.value=true;deleteError.value='';error.value='';notice.value=''
  try{
    await initCsrf()
    await api.delete('/sensaciones/studio/media/'+target.id,{data:{current_password:deletePassword.value}})
    if(preview.value?.id===target.id)preview.value=null
    if(editId.value===target.id)editing.value=false
    deleteDialog.value=false;deleteTarget.value=null
    notice.value=target.kind==='video'?'Video movido a la papelera. Puedes restaurarlo durante 7 días.':'Fotografía movida a la papelera. Puedes restaurarla durante 7 días.'
    await refresh();await loadTrash()
  }catch(e){
    deleteError.value=e.response?.data?.errors?.current_password?.[0]||e.response?.data?.message||'No se pudo eliminar el contenido.'
  }finally{
    deletePassword.value='';deleteBusy.value=false;busy.value=false
  }
}
async function restoreMedia(item){
  if(!item||busy.value)return
  busy.value=true;error.value='';notice.value=''
  try{
    await initCsrf()
    await api.post('/sensaciones/studio/trash/'+item.id+'/restore')
    notice.value='Contenido restaurado correctamente.'
    await refresh();await loadTrash()
  }catch(e){fail(e)}finally{busy.value=false}
}
function requestEmptyTrash(){if(busy.value||trashLoading.value||!trashTotal.value)return;emptyTrashPassword.value='';emptyTrashError.value='';emptyTrashDialog.value=true}
function closeEmptyTrashDialog(){if(emptyTrashBusy.value)return;emptyTrashDialog.value=false;emptyTrashPassword.value='';emptyTrashError.value=''}
async function emptyTrash(){
  if(busy.value||emptyTrashBusy.value||!emptyTrashPassword.value)return
  busy.value=true;emptyTrashBusy.value=true;emptyTrashError.value='';error.value='';notice.value=''
  try{
    await initCsrf()
    const {data}=await api.delete('/sensaciones/studio/trash',{data:{current_password:emptyTrashPassword.value}})
    emptyTrashDialog.value=false
    notice.value=data.failed_count>0
      ? 'Papelera vaciada parcialmente: '+data.deleted_count+' eliminados y '+data.failed_count+' pendientes de reintento.'
      : 'Papelera vacía. Se eliminaron definitivamente '+data.deleted_count+' contenidos.'
    trashPage.value=1
    await refresh();await loadTrash()
  }catch(e){emptyTrashError.value=e.response?.data?.errors?.current_password?.[0]||e.response?.data?.message||'No se pudo vaciar la papelera.'}
  finally{emptyTrashPassword.value='';emptyTrashBusy.value=false;busy.value=false}
}
function openEdit(item){editId.value=item.id;editTitle.value=item.title;editDescription.value=item.description||'';editing.value=true}
async function saveEdit(){if(busy.value)return;busy.value=true;error.value='';try{await initCsrf();await api.patch('/sensaciones/studio/media/'+editId.value+'/metadata',{title:editTitle.value,description:editDescription.value});editing.value=false;notice.value='Cambios guardados.';await refresh()}catch(e){fail(e)}finally{busy.value=false}}
async function savePoster(id,image){const data=new FormData();data.append('poster',image);await api.post('/sensaciones/studio/media/'+id+'/poster',data)}
function openPoster(item){posterTarget.value=item.id;replacementPoster.value=null;originalVideo.value=null;posterError.value='';posterDialog.value=true}
async function replacePoster(){if(busy.value)return;busy.value=true;posterError.value='';try{const image=replacementPoster.value||await capturePoster(originalVideo.value);await initCsrf();await savePoster(posterTarget.value,image);posterDialog.value=false;notice.value='Portada guardada.';await refresh()}catch{posterError.value='No se pudo guardar la portada. Prueba una imagen JPG de menos de 1 MiB.'}finally{busy.value=false}}
function openRecentPlan(id){goSection('creator-workspace');workspacePlanId.value=typeof id==='string'?id:null}
function openWorkspaceTool(tool){if(busy.value)return;mobileNavOpen.value=false;if(tool==='photo'){photoEditor.value=true;return}openVideoEditor(null,null,workspaceTool(tool))}
function openVideoEditor(item=null,initial=null,tool='media'){
  if(busy.value)return
  editorItem.value=item;editorFile.value=initial;editorTool.value=workspaceTool(tool);videoEditor.value=true
}
function acceptVideoEdit(output){
  if(busy.value||!output)return
  if(output.size>(overview.value?.max_video_bytes||3145728)){error.value='El video supera el límite de publicación del servidor. Descarga el resultado desde el editor.';return}
  if(editorItem.value){
    if((file.value||title.value.trim()||description.value.trim())&&!window.confirm('¿Usar la edición en el formulario? Se sustituirán los campos aún no guardados.'))return
    title.value=(editorItem.value.title+' · Edición').slice(0,150)
    description.value=editorItem.value.description||''
  }else if(!title.value.trim()){title.value='Video editado'}
  file.value=output;videoEditor.value=false;editorItem.value=null;editorFile.value=null
  notice.value='Edición preparada. Revisa el formulario y pulsa Guardar borrador para subir la nueva copia.'
  goSection('publicar')
}
function openPreview(item){preview.value=item}
onMounted(refresh)
</script>
<style scoped>
.studio{min-height:100vh;background:#101014;color:#f5f5f5;display:grid;grid-template-columns:245px minmax(0,1fr);font-family:system-ui,sans-serif}.rail{position:sticky;top:0;height:100vh;overflow-y:auto;padding:25px 16px;background:#18181d;border-right:1px solid #ffffff13;display:flex;flex-direction:column;gap:7px}.brand{display:flex!important;align-items:center;gap:10px;font-weight:900;letter-spacing:.06em;font-size:14px;margin-bottom:20px}.brand img{width:38px}.brand small{display:block;font-size:9px;color:#ff9b6a;letter-spacing:.16em}.rail a,.rail button{display:flex;align-items:center;gap:10px;background:none;border:0;text-align:left;text-decoration:none;color:#dedde0;padding:11px 10px;border-radius:8px;font:inherit;cursor:pointer}.rail a:hover,.rail button:hover,.rail .nav-active{background:#ff681e1c;color:#ff9b6a}.nav-label{font-size:10px;font-weight:800;letter-spacing:.15em;color:#999;margin:20px 10px 4px}.rail-bottom{margin-top:auto;padding-top:20px}.workspace{padding:clamp(18px,4vw,48px);min-width:0}.studio-header{display:flex;justify-content:space-between;gap:20px;align-items:center;flex-wrap:wrap;margin-bottom:28px}.eyebrow{font-size:11px;color:#ff9b6a;letter-spacing:.18em;font-weight:800}.studio h1{font-size:clamp(30px,5vw,52px);line-height:1.1;margin:10px 0}.studio h2{font-size:22px;line-height:1.3;margin:0}.studio p{color:#b8b8bd;overflow-wrap:anywhere}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:10px;margin:24px 0}.stat{padding:16px;background:#1d1d23;border:1px solid #ffffff12;border-radius:12px;display:grid;gap:8px}.stat .q-icon{color:#ff8d52}.stat strong{font-size:30px;line-height:1}.stat span{font-size:12px;color:#b8b8bd}.section{padding:22px;margin:24px 0;background:#19191f;border:1px solid #ffffff12;border-radius:14px;scroll-margin-top:16px}.section-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px;flex-wrap:wrap}.section-title>span{font-size:12px;color:#ff9b6a}.form{display:grid;gap:14px;max-width:700px}.filters{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;margin-bottom:20px}.media-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}.media{border:1px solid #ffffff14;border-radius:11px;overflow:hidden;background:#24242b}.thumbnail{aspect-ratio:16/8;width:100%;border:0;color:#ffad83;background:radial-gradient(ellipse,#64351f,#101014 75%);display:grid;place-content:center;gap:8px;cursor:pointer}.thumbnail span{font-size:12px}.media-copy{padding:14px}.state{font-size:11px;background:#554020;padding:4px 8px;border-radius:5px;color:#ffe1a5}.state.live{background:#164d39;color:#b1f4d3}.media h3{font-size:17px;line-height:1.3;margin:12px 0 8px;overflow-wrap:anywhere}.media-copy p{font-size:13px;white-space:pre-wrap}.media-actions{display:flex;justify-content:space-between;gap:6px}.warning{background:#382b20;color:#ffe1a5}.dialog{width:min(95vw,550px);background:#222229}.delete-dialog{max-width:540px}.delete-heading{display:flex;align-items:center;gap:10px}.delete-heading h2{font-size:20px}.delete-hint{font-size:12px;margin:12px 0 0}.delete-error{color:#ff9a9a!important;font-size:13px;margin:0}.preview{background:#08080a;color:#fff;display:flex;align-items:center;justify-content:center;flex-direction:column;padding:16px}.preview img,.preview video{max-width:100%;max-height:80vh;object-fit:contain}@media(max-width:850px){.studio{grid-template-columns:1fr}.rail{position:relative;height:auto;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;padding:12px}.brand{width:100%;margin:0}.rail-bottom{display:flex;margin:0;padding:0}.nav-label{display:none}.rail a,.rail button{font-size:12px}.filters{grid-template-columns:1fr 1fr}.section{padding:16px}}@media(max-width:480px){.filters{grid-template-columns:1fr}}
.rail .legacy-link{border:1px solid #ffffff20;margin-top:4px;align-items:center}.legacy-link span{flex:1}.legacy-link small{display:block;font-size:10px;color:#aaa;margin-top:4px}
.rail .brand{display:grid!important;gap:6px}.rail .brand img{width:100%;max-width:205px;height:auto}.rail .brand small{letter-spacing:.16em}
.health-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}.health-item{display:flex;align-items:flex-start;gap:10px;padding:13px;background:#222229;border-radius:9px}.health-item strong{display:block;font-size:13px}.health-item small{display:block;margin-top:4px;color:#b8b8bd}.table-list{display:grid;gap:7px;padding:12px;color:#ccc;font-size:13px;overflow-wrap:anywhere}.health-note{font-size:12px}
.studio .media-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))}.thumbnail{position:relative;overflow:hidden;isolation:isolate}.thumbnail img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}.thumbnail:has(img)::before{content:'';position:absolute;inset:0;background:#0005;z-index:-1}.thumbnail .q-icon,.thumbnail span{filter:drop-shadow(0 1px 4px #000)}.media-actions{flex-wrap:wrap}

/* 6.7 Creative dashboard: shared surfaces, visual hierarchy and responsive navigation. */
.studio{background:#101014;grid-template-columns:248px minmax(0,1fr);--studio-border:#ffffff13;--studio-muted:#a4a4ae;--studio-accent:#ff985c}.workspace{width:100%;max-width:1550px;margin:0 auto;padding:clamp(18px,3vw,42px)}.rail{background:#15151b;padding:23px 14px;gap:5px}.rail a,.rail button{border-radius:9px;font-size:13px;min-height:42px}.rail .nav-active{box-shadow:inset 3px 0 #ff681e;background:#ff681e18;color:#ffb28b}.rail button:disabled{opacity:.5;cursor:not-allowed}.studio-header{margin-bottom:26px;padding-bottom:20px;border-bottom:1px solid var(--studio-border)}.studio-header h1{font-size:clamp(29px,3.6vw,45px);letter-spacing:-.035em}.studio-header p{margin:6px 0}.header-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.dashboard{display:grid;gap:18px}.creative-hero{min-height:242px;display:grid;grid-template-columns:minmax(0,1.65fr) minmax(130px,.8fr);gap:20px;align-items:center;padding:clamp(22px,3vw,38px);background:radial-gradient(ellipse at 95% 10%,#563222 0%,transparent 55%),linear-gradient(125deg,#24232c,#1a1a21 65%,#231e22);border:1px solid #ff985c2b;border-radius:18px;overflow:hidden}.creative-hero h2{font-size:clamp(28px,4vw,46px);letter-spacing:-.045em;line-height:1.04;max-width:530px;margin:16px 0}.creative-hero p{max-width:510px;line-height:1.65}.hero-art{display:flex;flex-direction:column;align-items:center;gap:16px;color:#ff985c66;transform:rotate(-5deg)}.hero-art>.q-icon{font-size:clamp(90px,15vw,180px);filter:drop-shadow(0 14px 26px #0007)}.hero-art>span{font-size:10px;letter-spacing:.22em;font-weight:800;color:#ffb18c}.dashboard-heading{margin:6px 0 0}.dashboard-heading h2{font-size:19px}.dashboard-heading>span{color:var(--studio-muted)}.dashboard .stats{margin:0;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}.dashboard .stat{position:relative;min-width:0;color:#f5f5f5;text-align:left;cursor:pointer;font:inherit;gap:13px;padding:17px 13px;transition:background .15s,border-color .15s}.stat:disabled{cursor:default}.stat:not(:disabled):hover{background:#27242c;border-color:#ff985c66}.stat .stat-arrow{position:absolute;top:15px;right:12px;color:#a0a0a9;opacity:.7}.quick-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.quick-card{display:grid;gap:9px;position:relative;min-width:0;padding:18px 16px 22px;text-decoration:none;text-align:left;color:#f5f5f5;background:#1c1c23;border:1px solid var(--studio-border);border-radius:13px;font:inherit;cursor:pointer;transition:background .15s,border-color .15s}.quick-card:hover{border-color:#ff985c55;background:#27232b}.quick-card:disabled{opacity:.5;cursor:not-allowed}.quick-card>.q-icon:first-child{font-size:29px;color:var(--studio-accent)}.quick-card>strong{font-size:14px;padding-right:10px}.quick-card>span{font-size:12px;color:var(--studio-muted);line-height:1.5}.quick-card .quick-arrow{position:absolute;top:18px;right:14px;font-size:16px;color:#92929d}.health-shortcut{width:100%;border:1px solid var(--studio-border);border-radius:12px;background:#1a1a20;color:#eee;display:flex;align-items:center;gap:12px;text-align:left;padding:15px;font:inherit;cursor:pointer}.health-shortcut>span{flex:1;min-width:0}.health-shortcut small{display:block;color:var(--studio-muted);margin-top:4px}.publish-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(230px,1fr);gap:clamp(20px,4vw,45px);align-items:start}.publish-guide{border:1px solid var(--studio-border);background:#141419;border-radius:12px;padding:20px}.publish-guide h3{margin:9px 0 20px}.publish-guide>div{display:flex;gap:12px;align-items:start;margin-top:12px}.publish-guide>div>span:first-child{color:#ffb18c;font-size:12px;font-weight:700;padding-top:4px}.publish-guide p{margin:0;font-size:13px;line-height:1.55}.publish-guide strong{color:#eee}.selected-file{background:#222229;padding:12px;border-radius:8px;min-width:0}.selected-file span{min-width:0;overflow-wrap:anywhere}.selected-file small{display:block;color:var(--studio-muted)}.empty-state{display:grid;justify-items:center;text-align:center;gap:10px;padding:38px 16px;background:#141419;border:1px dashed #ffffff24;border-radius:12px;color:#ffb18c}.empty-state h3,.empty-state p{margin:0}.empty-state h3{font-size:17px;color:#eee}.media-list{grid-template-columns:1fr!important}.media-list .media{display:grid;grid-template-columns:190px minmax(0,1fr)}.media-list .thumbnail{aspect-ratio:auto;min-height:120px;height:100%;border-radius:0}.media-list .media-copy{padding:14px 20px}.media-list .media-actions{justify-content:flex-start}.media-list .media-copy p{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.media-grid:not(.media-list) .thumbnail{aspect-ratio:16/9}.rail a:focus-visible,.rail button:focus-visible,.stat:focus-visible,.quick-card:focus-visible,.health-shortcut:focus-visible{outline:2px solid #ffb18c;outline-offset:3px}
@media(max-width:1150px){.quick-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.publish-layout{grid-template-columns:1fr}.dashboard .stats{grid-template-columns:repeat(auto-fit,minmax(116px,1fr))}}
@media(max-width:850px){.studio{grid-template-columns:1fr}.rail{padding:12px 14px;position:relative;height:auto;overflow:visible}.rail .brand img{max-width:175px}.rail a,.rail button{font-size:12px;min-height:35px;padding:8px}.rail .legacy-link small{display:none}.workspace{padding:18px}.creative-hero{min-height:205px}.studio-header h1{font-size:32px}.dashboard .stats{grid-template-columns:repeat(auto-fit,minmax(108px,1fr))}}
@media(max-width:480px){.creative-hero{grid-template-columns:1fr;padding:20px}.hero-art{display:none}.quick-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.quick-card{padding:14px 11px}.quick-card .quick-arrow{top:14px;right:10px}.dashboard .stats{grid-template-columns:repeat(2,minmax(0,1fr))}.media-list .media{grid-template-columns:1fr}.media-list .thumbnail{aspect-ratio:16/9;height:auto}.header-actions .q-btn{font-size:12px}.studio-header{gap:10px}.publish-guide{padding:14px}}
.local-preview{display:block!important;background:#0b0b0f;border:1px solid #ffffff18;border-radius:9px;overflow:hidden}.local-preview img,.local-preview video{display:block;width:100%;max-height:220px;object-fit:contain}.upload-validation{color:#ffb28b!important;margin:0}.upload-status{margin-top:18px;padding:14px;background:#141419;border-radius:9px}.upload-status>div{display:flex;justify-content:space-between;gap:12px}.upload-status small{color:#b8b8bd}
.poster-tools{display:grid;gap:8px;padding:12px;background:#141419;border:1px solid #ffffff18;border-radius:9px}.poster-options{display:flex;flex-wrap:wrap;gap:8px}.poster-tools p{margin:0;font-size:12px}.poster-tools img{display:block;width:100%;max-height:190px;object-fit:contain;background:#08080a;border-radius:6px}

/* Consistent creative typography without external font requests. */
.studio{font-family:"Aptos","Segoe UI Variable","Segoe UI",system-ui,sans-serif;background:#111216;letter-spacing:.005em}
.studio h1,.studio h2{font-family:"Trebuchet MS","Segoe UI",system-ui,sans-serif;font-weight:650;letter-spacing:-.035em}
.studio-header h1{font-size:clamp(26px,3.1vw,40px);margin:7px 0}
.studio-header .eyebrow{font-size:10px;letter-spacing:.12em;font-weight:600}
.rail{background:#191a20}
.rail .nav-label{font-weight:600;letter-spacing:.11em;color:#a7a8b4}
.rail a,.rail button{border-radius:6px;font-size:13px}
.rail .nav-active{background:#ff985c17;box-shadow:inset 2px 0 #ff985c;color:#ffc3a1}
.rail a:focus-visible,.rail button:focus-visible,.quick-card:focus-visible,.stat:focus-visible{outline:2px solid #ffb38b;outline-offset:2px}
.creative-hero{background:linear-gradient(110deg,#25252e,#191a20 65%,#30231f);border-color:#ffffff1c;border-radius:12px}
.creative-hero h2{font-size:clamp(28px,4vw,43px)}
.hero-art{transform:none;color:#ff985c55}
.hero-art>span{font-size:9px;letter-spacing:.13em}
.quick-card,.dashboard .stat,.section{border-radius:9px;background:#1d1e25}
.quick-card>strong{font-weight:650}.quick-card>span{color:#b8b9c4}
@media(prefers-reduced-motion:reduce){.quick-card,.dashboard .stat{transition:none}}

.mobile-studio-nav{display:none}@media(max-width:680px){.studio{padding-bottom:calc(70px + env(safe-area-inset-bottom,0px))}.rail{display:none}.rail.mobile-expanded{display:flex;position:fixed;inset:0 0 calc(67px + env(safe-area-inset-bottom,0px));z-index:100;overflow-y:auto;align-content:flex-start;align-items:stretch;flex-direction:column;flex-wrap:nowrap;padding:16px}.rail.mobile-expanded .nav-label{display:block}.rail.mobile-expanded .rail-bottom{margin-top:auto;flex-wrap:wrap}.mobile-studio-nav{position:fixed;bottom:0;left:0;right:0;z-index:101;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding:7px 4px calc(7px + env(safe-area-inset-bottom,0px));background:#18191f;border-top:1px solid #ffffff25}.mobile-studio-nav button{display:grid;justify-items:center;align-content:center;gap:2px;min-height:45px;background:transparent;color:#eee;border:0;font:inherit;font-size:10px;cursor:pointer}.mobile-studio-nav button:focus-visible{outline:2px solid #ff985c}.workspace{padding:14px}.studio-header{margin-bottom:16px}.studio-header h1{font-size:26px}}

.nav-count{margin-left:auto;min-width:21px;padding:2px 6px;border-radius:999px;background:#ff985c20;color:#ffc19e;text-align:center;font-size:10px;font-weight:700}
.trash-banner{margin:12px 0 18px;background:#2a211c;color:#f2d4c2;border:1px solid #ff985c35}
.trash-grid{display:grid;gap:10px}
.trash-card{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:16px;padding:16px;border:1px solid var(--studio-border);border-radius:10px;background:#17181e}
.trash-icon{display:grid;place-items:center;width:46px;height:46px;border-radius:10px;background:#ff985c18;color:#ffb18c}
.trash-kind{font-size:10px;letter-spacing:.09em;color:#ffb18c;font-weight:700}
.trash-copy h3{margin:4px 0;font-size:16px;color:#f5f5f5}
.trash-copy p{margin:0 0 6px;color:var(--studio-muted);font-size:12px}
.trash-copy small{display:block;color:#b7b7c1;font-size:11px;line-height:1.55}
.trash-card-actions{display:flex;align-items:center;gap:8px}
@media(max-width:600px){.trash-card{grid-template-columns:40px minmax(0,1fr);gap:10px;padding:12px}.trash-icon{width:38px;height:38px}.trash-card-actions{grid-column:2;justify-content:flex-start}.trash-copy h3{font-size:14px}}

.activity-banner{margin:12px 0 18px;background:#20232b;color:#d8d9e1;border:1px solid #ffffff18}
.activity-filters{display:grid;grid-template-columns:minmax(180px,1.5fr) minmax(180px,1fr) minmax(130px,.8fr) minmax(130px,.8fr) auto;gap:10px;margin:12px 0 20px;align-items:center}
.activity-filter-actions{display:flex;gap:6px;align-items:center}
.activity-list{display:grid;gap:9px}
.activity-card{display:grid;grid-template-columns:44px minmax(0,1fr);gap:13px;padding:15px;border:1px solid var(--studio-border);border-radius:10px;background:#17181e}
.activity-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:9px;background:#ff985c18;color:#ffb18c}
.activity-copy{min-width:0}
.activity-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.activity-heading strong{font-size:14px;color:#f5f5f5}
.activity-heading time{font-size:11px;color:#b7b7c1;white-space:nowrap}
.activity-copy p{margin:5px 0 8px;color:#d0d0d6;font-size:13px}
.activity-meta{display:flex;flex-wrap:wrap;gap:7px 14px;color:var(--studio-muted);font-size:11px}
.activity-meta span{display:inline-flex;align-items:center;gap:4px}
.security-banner{margin:12px 0 18px;background:#202b2a;color:#d6e7e2;border:1px solid #3c7161}
.security-actions{display:flex;gap:8px;flex-wrap:wrap}
.security-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}
.security-stat{display:grid;gap:8px;padding:16px;border:1px solid var(--studio-border);border-radius:10px;background:#17181e}
.security-stat>span{font-size:11px;color:#b7b7c1;line-height:1.4}
.security-stat strong{font-size:32px;line-height:1;color:#f4f4f6}
.security-stat small{font-size:10px;color:var(--studio-muted)}
.security-stat-alert{border-color:#b54c4c;background:#291d20}
.security-alerts{display:grid;gap:9px;margin:18px 0;padding:15px;border:1px solid #8d4141;border-radius:10px;background:#281c20}
.security-admin-alerts{display:grid;gap:9px;margin:18px 0;padding:15px;border:1px solid #8d7444;border-radius:10px;background:#28251c}
.security-alert{display:flex;align-items:center;gap:12px;padding:10px;background:#17181e;border-radius:8px}
.security-alert strong,.security-alert small{display:block}
.security-alert small{font-size:11px;color:#b7b7c1;margin-top:4px}
.security-clear{display:flex;align-items:center;gap:9px;padding:13px;border:1px solid #326b55;border-radius:9px;background:#192820;color:#c7e8d6;font-size:12px}
.security-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:18px 0}
.security-subpanel{min-width:0;padding:15px;border:1px solid var(--studio-border);border-radius:10px;background:#17181e}
.security-subtitle{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.security-subtitle h3,.security-sessions-heading h3{margin:0;font-size:15px}
.security-subtitle>span,.security-sessions-heading span{font-size:11px;color:var(--studio-muted)}
.security-event{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-top:1px solid var(--studio-border)}
.security-event>div{min-width:0}
.security-event strong,.security-event small{display:block;overflow-wrap:anywhere}
.security-event strong{font-size:12px;color:#eee}
.security-event small{font-size:10px;color:#b7b7c1;margin-top:3px}
.security-empty{padding:18px;text-align:center;color:var(--studio-muted);font-size:12px}
.security-sessions-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:22px 0 12px}
.security-session-filter{display:grid;grid-template-columns:minmax(200px,1fr) auto auto;gap:8px;margin-bottom:14px}
.security-export-filter{display:grid;grid-template-columns:minmax(160px,1fr) minmax(160px,1fr) auto;gap:9px;max-width:720px;margin:0 0 18px}
@media(max-width:650px){.security-export-filter{grid-template-columns:1fr 1fr}.security-export-filter .q-btn{grid-column:1/-1}}
.security-session-list{display:grid;gap:9px}
.security-session{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:12px;align-items:center;padding:13px;border:1px solid var(--studio-border);border-radius:9px;background:#17181e}
.security-device{display:grid;place-items:center;width:40px;height:40px;border-radius:9px;background:#ff985c18;color:#ffb18c}
.security-session-copy{min-width:0;display:grid;gap:4px}
.security-session-title{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.security-session-title strong{font-size:13px;color:#f4f4f6}
.security-session-copy small{font-size:10px;color:#b7b7c1;overflow-wrap:anywhere}
.security-session-actions{display:flex;gap:4px;flex-wrap:wrap}
.security-footnote{font-size:11px;color:var(--studio-muted);margin-top:15px}
@media(max-width:1100px){.security-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.security-columns{grid-template-columns:1fr}}
@media(max-width:650px){.security-session{grid-template-columns:36px minmax(0,1fr);gap:9px;padding:11px}.security-device{width:34px;height:34px}.security-session-actions{grid-column:2}.security-session-filter{grid-template-columns:1fr auto}.security-session-filter .q-btn:last-child{grid-column:1/-1}.security-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.security-actions{width:100%}.security-actions .q-btn{flex:1}}
@media print{
  :global(body *){visibility:hidden!important}
  .security-panel,.security-panel *{visibility:visible!important;color:#111!important;background:transparent!important;border-color:#ccc!important;box-shadow:none!important}
  .security-panel{position:absolute!important;inset:0 auto auto 0!important;width:100%!important;margin:0!important;padding:0!important}
  .security-panel .no-print,.rail,.studio-header,.mobile-studio-nav,.q-dialog{display:none!important}
  .security-panel .security-stat strong{color:#111!important}
  .security-panel .security-alert,.security-panel .security-event,.security-panel .security-session{break-inside:avoid}
}

/* Premium UI: limited to Nexora Studio, no changes to the Viti shell. */
.premium-studio{--studio-border:#ffffff14;--studio-muted:#aaaab5;--studio-accent:#ffb187;background:#101115;grid-template-columns:252px minmax(0,1fr);font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.premium-studio .workspace{max-width:1600px;padding:24px clamp(18px,3vw,48px) 48px}
.premium-studio .rail{background:#17181d;padding:18px 12px;gap:4px;height:100dvh;scrollbar-width:thin}
.premium-studio .rail .brand{padding:8px 10px;margin:0 0 6px}
.premium-studio .rail .brand img{max-width:190px}
.premium-studio .rail a,.premium-studio .rail button{min-height:44px;border-radius:8px;line-height:1.25;gap:11px}
.premium-studio .rail .q-icon{flex-shrink:0;font-size:20px}
.premium-studio .rail .nav-active{background:#ffb18716;color:#ffd0b6;box-shadow:inset 2px 0 #ffb187}
.premium-studio .rail .nav-label{margin:17px 10px 3px}
.studio-topline{display:flex;align-items:center;justify-content:space-between;gap:10px;color:#aaaab5;font-size:12px;padding:2px 0 14px}
.studio-topline span,.studio-topline a{display:flex;gap:7px;align-items:center}
.studio-topline span .q-icon{color:#ffb187}
.studio-topline a{color:#f5e3d9;text-decoration:none;padding:8px 10px;border:1px solid #ffffff1b;border-radius:8px}
.premium-studio .studio-header{margin-bottom:20px;padding-bottom:18px;align-items:flex-end}
.premium-studio .studio-header h1{font:650 clamp(28px,3vw,44px)/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.045em}
.premium-studio .studio-header p{font-size:13px;line-height:1.6;max-width:620px}
.premium-studio .section{background:#18191e;border-radius:16px;padding:clamp(16px,2vw,26px);min-width:0}
.premium-studio .media{background:#1d1e24;border-radius:14px;min-width:0}
.premium-studio .media-copy{padding:15px}.premium-studio .media-actions{justify-content:flex-start;gap:4px}
.premium-studio .media-actions .q-btn{min-height:40px}.premium-studio .media-copy h3{margin:10px 0 4px}
.premium-studio .stat,.premium-studio .quick-card{background:#1b1c22;border-radius:12px}
.premium-studio .filters>*{min-width:0}.rail-collapse{display:flex!important}.rail-scrim{display:none}
@media(min-width:851px){.premium-studio.rail-compact{grid-template-columns:76px minmax(0,1fr)}.rail-compact .rail{padding-inline:8px}.rail-compact .rail a,.rail-compact .rail button{justify-content:center;gap:0;padding:10px 4px;font-size:0}.rail-compact .rail .rail-text,.rail-compact .rail .nav-label,.rail-compact .rail .rail-collapse span,.rail-compact .rail .legacy-link span,.rail-compact .rail .legacy-link>.q-icon:last-child{display:none}.rail-compact .rail .brand img{max-width:58px}.rail-compact .rail .nav-count{font-size:9px;position:absolute;right:2px;top:2px}.rail-compact .rail button{position:relative}}
@media(max-width:850px){.premium-studio,.premium-studio.rail-compact{grid-template-columns:minmax(0,1fr);padding-bottom:calc(78px + env(safe-area-inset-bottom,0px))}.premium-studio .rail{display:none}.premium-studio .rail.mobile-expanded{display:flex;position:fixed;inset:0 auto calc(72px + env(safe-area-inset-bottom,0px)) 0;width:min(84vw,350px);z-index:101;overflow:auto;padding:18px 12px;align-items:stretch;flex-direction:column;flex-wrap:nowrap;box-shadow:20px 0 60px #0008}.premium-studio .rail.mobile-expanded .nav-label{display:block}.premium-studio .rail .rail-collapse{display:none!important}.rail-scrim{display:block;position:fixed;inset:0;background:#0009;border:0;z-index:100}.premium-studio .workspace{padding:16px clamp(12px,3vw,24px) 20px}.premium-studio .mobile-studio-nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:fixed;inset:auto 0 0;z-index:102;background:#17181df5;border-top:1px solid #ffffff1e;padding:7px 6px calc(8px + env(safe-area-inset-bottom,0px));gap:4px;min-height:68px}.premium-studio .mobile-studio-nav button{position:relative;display:grid;justify-items:center;align-content:center;gap:3px;min-height:48px;min-width:0;background:transparent;color:#bdbdc7;border:0;border-radius:10px;font:500 11px/1.25 system-ui;cursor:pointer}.premium-studio .mobile-studio-nav .current{background:#ffb18713;color:#ffc6a5}.premium-studio .mobile-primary .q-icon{background:#ffad7d;color:#22170f;border-radius:10px;padding:4px;width:34px;height:34px}.mobile-dot{position:absolute;right:24%;top:4px;width:8px;height:8px;border-radius:50%;background:#ffad7d}.premium-studio .header-actions{width:100%;gap:8px}.premium-studio .header-actions .q-btn{min-height:44px;flex:1}.premium-studio .studio-header{gap:10px}.premium-studio .studio-topline{padding-bottom:8px}.premium-studio .section{margin:12px 0}.premium-studio .rail-bottom{display:grid}.premium-studio .filters .q-btn{min-height:44px}}
@media(max-width:480px){.premium-studio .studio-header h1{font-size:29px}.premium-studio .section{padding:13px}.premium-studio .media-grid:not(.media-list){grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.premium-studio .media-copy{padding:10px}.premium-studio .media-copy h3{font-size:14px}.premium-studio .media-copy p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:11px}.premium-studio .media-actions .q-btn{flex:1 1 auto;font-size:11px;min-height:38px}.premium-studio .thumbnail span{display:none}.premium-studio .thumbnail .q-icon{font-size:27px!important}.premium-studio .studio-topline a{font-size:11px}}
@media(prefers-reduced-motion:reduce){.premium-studio *{scroll-behavior:auto!important}}
.premium-studio .rail .rail-text{min-width:0}.premium-studio .rail-bottom a,.premium-studio .rail-bottom button{width:100%}.premium-studio .mobile-studio-nav button:focus-visible,.studio-topline a:focus-visible{outline:2px solid #ffb187;outline-offset:2px}
.studio-top-actions{display:flex;align-items:center;gap:4px;min-width:0}.studio-top-actions .q-btn{min-height:44px;min-width:40px;color:#ffc6a5}.studio-topline>span{min-width:0}@media(max-width:380px){.studio-topline>span{font-size:10px}.studio-top-actions a{padding:7px 5px;gap:4px}}

/* Mobile-first shell: real app bar, action sheet, and progressive disclosure. */
.mobile-appbar,.mobile-summary-toggle,.mobile-filter-toggle{display:none}
.nx-create-sheet{width:min(100%,540px);max-width:100%;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));background:#1c1e25;color:#f5f5f5;border-radius:22px 22px 0 0!important}
.nx-sheet-head{display:flex;justify-content:space-between;align-items:center;padding:20px 20px 8px}.nx-sheet-head small{color:#16d3d6;font-size:11px;letter-spacing:.12em;font-weight:800}.nx-sheet-head h2{margin:5px 0;font-size:24px;font-weight:800;line-height:1.2}
.nx-create-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:12px 16px}.nx-create-options button{position:relative;display:grid;justify-items:start;gap:6px;text-align:left;padding:15px 12px;border:1px solid #ffffff20;border-radius:14px;background:#272a32;color:#fff;min-height:112px;font:inherit;cursor:pointer}.nx-create-options button:first-child{background:#16d3d6;color:#101014}.nx-create-options button:nth-child(2){background:#f4c61d;color:#101014}.nx-create-options button strong{font-size:15px}.nx-create-options button small{font-size:12px;line-height:1.35}.nx-create-arrow{position:absolute;right:8px;top:14px}
@media(max-width:850px){
 .mobile-first-studio .workspace{padding:0 12px 20px;min-width:0}
 .mobile-appbar{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:64px;padding:calc(7px + env(safe-area-inset-top,0px)) 0 7px;border-bottom:1px solid #ffffff18;margin-bottom:14px}
 .mobile-appbar img{width:clamp(115px,36vw,160px);height:auto;display:block}.mobile-appbar>div{display:flex;gap:2px;align-items:center}.mobile-appbar button{display:grid;place-items:center;width:44px;height:44px;border:0;background:#1d2026;color:#f5f5f5;border-radius:10px;cursor:pointer}
 .mobile-first-studio .studio-topline{display:none}.mobile-first-studio .studio-header{padding:0 0 12px;margin-bottom:10px;gap:6px}.mobile-first-studio .studio-header h1{font-size:clamp(24px,6.6vw,36px)}.mobile-first-studio .studio-header p{font-size:12px;line-height:1.4;margin:4px 0}.mobile-first-studio .studio-header .eyebrow{font-size:9px}.mobile-first-studio .header-actions{display:none}
 .mobile-first-studio .mobile-studio-nav{min-height:66px;padding-inline:max(6px,env(safe-area-inset-left,0px))}.mobile-first-studio .mobile-studio-nav button{font-size:11px;min-height:48px}.mobile-first-studio .mobile-studio-nav .mobile-primary .q-icon{border-radius:15px;width:40px;height:40px;box-shadow:0 3px #f4c61d}
 .mobile-first-studio .rail.mobile-expanded{height:auto;max-height:calc(100dvh - 76px - env(safe-area-inset-bottom,0px));padding-top:calc(16px + env(safe-area-inset-top,0px))}
 .mobile-summary-toggle,.mobile-filter-toggle{display:flex;align-items:center;gap:10px;min-height:46px;border:1px solid #ffffff20;background:#1d2026;color:#f4f5f5;border-radius:10px;font:inherit;font-size:13px;padding:10px 12px;cursor:pointer;width:100%}.mobile-summary-toggle .q-icon:last-child,.mobile-filter-toggle .q-icon:last-child{margin-left:auto}
 .mobile-summary:not(.summary-expanded){display:none}.mobile-first-studio .library-panel .filters:not(.filters-open){display:none}.mobile-first-studio .library-panel .filters.filters-open{margin-top:10px}
 .mobile-first-studio .section{padding:12px;border-radius:13px}.mobile-first-studio .media-copy h3{overflow-wrap:anywhere}.mobile-first-studio .media-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.mobile-first-studio .media-actions .q-btn{min-width:0;min-height:44px;padding:4px 3px;font-size:11px}.mobile-first-studio .media-actions .q-icon{font-size:17px}.mobile-first-studio .media-actions .q-btn:last-child{grid-column:1/-1}
}
@media(max-width:380px){.mobile-first-studio .media-grid:not(.media-list){grid-template-columns:1fr}.mobile-first-studio .media-actions{grid-template-columns:repeat(3,minmax(0,1fr))}.mobile-first-studio .media-actions .q-btn:last-child{grid-column:auto}}
.mobile-extra-links{display:none}@media(max-width:850px){.mobile-extra-links{display:grid;gap:4px}.mobile-extra-links .q-btn{justify-content:flex-start}}
</style>
