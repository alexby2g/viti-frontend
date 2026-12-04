<template>
  <q-card ref="editorRoot" dark class="editor pro-workspace workflow-editor nexora-comic mobile-first-editor" :class="'mobile-view-'+mobileView" tabindex="0" @keydown="editKeyboard">
    <header class="editor-header">
      <div class="editor-brand"><div class="eyebrow nx-display-small">NEXORA / VIDEO LAB</div><h2>{{source?.name||'Nuevo video'}}</h2><p class="editor-byline">{{duration?'Edita a tu ritmo · el original se conserva':'Tu historia empieza aquí'}}</p></div>
      <div class="mobile-editor-actions"><q-btn flat round icon="close" aria-label="Cerrar editor móvil" :disable="working" @click="requestClose"/><q-btn unelevated color="deep-orange" icon="movie" label="Exportar" no-caps :disable="working||!supported||!duration||totalDuration<.5||totalDuration>300" @click="generate"/><q-btn flat round icon="more_horiz" aria-label="Más acciones de edición" :aria-expanded="mobileActionsOpen" @click="mobileActionsOpen=!mobileActionsOpen"/></div><div class="head-actions" :class="{'mobile-actions-open':mobileActionsOpen}"><q-btn flat dense icon="keyboard" aria-label="Activar atajos de edición" @click="focusEditor"><q-tooltip>Atajos: Espacio reproducir / pausar, flechas saltar 1 segundo, Shift + flechas 5 segundos, Ctrl + Z / Y.</q-tooltip></q-btn><q-btn flat dense icon="undo" aria-label="Deshacer edición" :disable="working||voiceActive||!undoReady" @click="undoEdit"/><q-btn flat dense icon="redo" aria-label="Rehacer edición" :disable="working||voiceActive||!redoStack.length" @click="redoEdit"/><q-btn v-if="voiceActive" color="negative" dense icon="stop" :label="'Mic · '+format(voiceSeconds)" no-caps @click="stopVoice"/><q-btn v-if="montageCount" flat color="deep-orange" icon="arrow_back" :label="'Volver al montaje ( '+montageCount+' )'" no-caps :disable="working" @click="openMontage"/><span v-if="duration" class="head-time">{{format(totalDuration)}} de salida</span><q-btn flat color="grey-4" icon="save" label="Proyecto" no-caps :disable="!duration||working" @click="activeTool='project';mobileActionsOpen=false;if(mobileView==='preview'||mobileView==='balanced')mobileView='tools'"/><q-btn unelevated color="deep-orange" icon="movie" label="Exportar" no-caps :disable="working||!supported||!duration||totalDuration<.5||totalDuration>300" @click="generate"/><q-btn v-if="duration" flat color="deep-orange" icon="folder_zip" label="Exportación larga" no-caps :disable="working||voiceActive" @click="openLongExport"/><q-btn flat round icon="close" aria-label="Cerrar editor" :disable="working" @click="requestClose"/></div>
    </header>
    <div v-if="editingClipId||montageCount" class="workflow-strip"><q-icon name="video_library"/><span>{{editingClipId?'Editando clip · guarda recorte, textos, stickers, animaciones y sonido directamente o exporta una copia con todos los efectos':'Montaje disponible · vuelve a la secuencia en cualquier momento'}}</span><q-btn v-if="editingClipId" unelevated dense color="deep-orange" icon="check" label="Guardar ajustes del clip" no-caps :disable="working||voiceActive||!duration" @click="applyVisualSettings"/><q-btn v-if="editingClipId&&result&&!resultStale" flat dense color="deep-orange" icon="check" label="Aplicar copia completa" no-caps :disable="working" @click="applyClipResult"/></div><nav class="tool-tabs" aria-label="Herramientas de edición"><div v-for="group in toolGroups" :key="group.label" class="tool-group"><span>{{group.label}}</span><div><button v-for="tool in group.items" :key="tool.id" type="button" :class="{active:activeTool===tool.id}" :aria-pressed="activeTool===tool.id" :title="tool.label" @click="activeTool=tool.id;if(mobileView==='preview'||mobileView==='balanced')mobileView='tools'"><q-icon :name="tool.icon" size="19px"/>{{tool.label}}</button></div></div><button :disabled="working" @click="openMontage"><q-icon name="video_library" size="20px"/>Montaje múltiple</button><button :disabled="working||voiceActive||captionBusy" @click="openThumbnail"><q-icon name="image" size="20px"/>Miniaturas</button><button :disabled="working||voiceActive||captionBusy" @click="openBrandKit"><q-icon name="palette" size="20px"/>Brand Kit</button></nav>
    <div class="mobile-workspace-switch" role="group" aria-label="Distribución del editor"><button v-for="mode in mobileViews" :key="mode.id" type="button" :aria-pressed="mobileView===mode.id" :class="{chosen:mobileView===mode.id}" @click="mobileView=mode.id"><q-icon :name="mode.icon" size="18px"/>{{mode.label}}</button></div>
    <q-banner v-if="error" dense class="bg-negative text-white editor-error">{{error}}<template #action><q-btn flat round dense icon="close" aria-label="Cerrar aviso" @click="error=''"/></template></q-banner>
    <div class="work-grid adjustable-grid" :style="{'--inspector-width':inspectorWidth+'px'}">
      <aside ref="inspector" class="inspector"><div class="inspector-intro"><small>HERRAMIENTA ACTIVA</small><strong>{{toolGroups.flatMap(g=>g.items).find(t=>t.id===activeTool)?.label}}</strong></div>
        <div v-show="activeTool==='media'" class="tool-panel"><h3>Archivos multimedia</h3><q-banner v-if="workspaceEntryHint" dense class="bg-grey-9 text-white q-mb-sm">{{workspaceEntryHint}}</q-banner>      <div v-if="item" class="source"><strong>{{item.title}}</strong><q-btn outline color="deep-orange" icon="download" label="Cargar video de la biblioteca" no-caps :disable="working" @click="loadRemote"/></div>
      <q-file ref="videoFilePicker" dark outlined :model-value="localFile" label="Seleccionar video original (MP4 o WebM)" accept=".mp4,.webm" :max-file-size="localVideoLimit" :disable="working" @update:model-value="selectLocal" @rejected="error='Selecciona un MP4 o WebM de hasta 2 GiB para editar localmente.'"/>
      <p v-if="item&&!source">Puedes utilizar la copia de la biblioteca o elegir el archivo original de tu computadora.</p><q-btn outline color="deep-orange" icon="folder_open" label="Abrir carpeta de respaldo" no-caps :disable="working||voiceActive||!longSupported" @click="restoreBackupFolder"/><p v-if="restoreFolderStatus" role="status" class="note">{{restoreFolderStatus}}</p>
<q-btn outline color="deep-orange" icon="video_library" label="Unir varios videos" no-caps :disable="working" @click="openMontage"/><p class="note">Importa un MP4 o WebM de hasta 2 GiB desde tu equipo. Tus originales no se modificarán. La edición es local; descarga el resultado y guarda tu proyecto antes de salir.</p></div>
        <div v-if="duration>0" v-show="activeTool==='trim'" class="tool-panel"><section v-if="selectedFragment" class="fragment-inspector"><div class="fragment-head"><div><small>FRAGMENTO DEL MONTAJE</small><h3>Clip {{selectedFragmentIndex+1}}</h3></div><q-btn flat round dense icon="close" aria-label="Cerrar propiedades del fragmento" @click="selectedFragmentIndex=null;fragmentNotice=''"/></div><div class="fragment-time"><q-input dark dense outlined type="number" v-model="fragmentStart" label="Inicio en original (s)" min="0" :max="duration" step=".01" :disable="working||voiceActive"/><q-input dark dense outlined type="number" v-model="fragmentEnd" label="Fin en original (s)" min=".5" :max="duration" step=".01" :disable="working||voiceActive"/></div><q-btn unelevated dense color="deep-orange" icon="check" label="Aplicar recorte al clip" no-caps :disable="working||voiceActive||fragmentStart===null||fragmentEnd===null||fragmentStart===''||fragmentEnd===''" @click="editSelectedFragment('range',{start:Number(fragmentStart),end:Number(fragmentEnd)})"/><p class="note">Duración en el montaje: {{format((selectedFragment.end-selectedFragment.start)/speed)}}</p><div class="fragment-actions"><q-btn outline dense color="deep-orange" no-caps icon="call_split" label="Dividir aquí" :disable="working||voiceActive||clips.length>=12||current-selectedFragment.start<.5||selectedFragment.end-current<.5" @click="editSelectedFragment('split',current)"/><q-btn flat dense no-caps icon="content_copy" label="Duplicar" :disable="working||voiceActive||clips.length>=12||queuedDuration+selectedFragment.end-selectedFragment.start>300" @click="editSelectedFragment('duplicate')"/><q-btn flat dense no-caps icon="arrow_back" label="Antes" :disable="working||voiceActive||selectedFragmentIndex===0" @click="reorderTimelineClip(selectedFragmentIndex,selectedFragmentIndex-1)"/><q-btn flat dense no-caps icon="arrow_forward" label="Después" :disable="working||voiceActive||selectedFragmentIndex===clips.length-1" @click="reorderTimelineClip(selectedFragmentIndex,selectedFragmentIndex+1)"/><q-btn flat dense no-caps color="negative" icon="delete_outline" label="Quitar" :disable="working||voiceActive||clips.length<=1" @click="editSelectedFragment('remove')"/></div><p v-if="fragmentNotice" role="status" class="note">{{fragmentNotice}}</p><p class="note">Estos cambios afectan al fragmento del montaje, no al archivo original. Revisa los tiempos de texto y efectos al cambiar su duración.</p></section><h3>Elige qué parte conservar</h3><q-banner v-if="totalDuration>300" dense class="long-export-banner"><strong>¿Video largo?</strong> Exporta el intervalo del original en archivos separados de hasta 5 minutos. <q-btn flat dense color="deep-orange" no-caps label="Exportar por partes" :disable="working||voiceActive" @click="openLongExport"/></q-banner><section class="lab-panel trim-first"><div class="trim-times"><div><small>Inicio</small><strong>{{format(start)}}</strong></div><div><small>Final</small><strong>{{format(end)}}</strong></div><div><small>Duración</small><strong>{{format(end-start)}}</strong></div></div><q-range dark color="deep-orange" :model-value="{min:start,max:end}" :min="0" :max="duration" :step=".1" :disable="working" @update:model-value="changeRange"/><p class="note">Arrastra los extremos para recortar. Usa el visor para revisar el resultado.</p><div class="options"><q-btn unelevated color="deep-orange" icon="play_arrow" label="Revisar recorte" no-caps :disable="working||end-start<.5" @click="playSelection"/><q-btn flat icon="call_split" label="Dividir aquí" no-caps :disable="working||current-start<.5||end-current<.5||clips.length>10||queuedDuration+end-start>300" @click="splitClip"/></div></section><q-expansion-item dense expand-separator icon="graphic_eq" label="Herramienta avanzada · quitar silencios" class="silence-expansion"><section class="lab-panel silence-panel"><h4><q-icon name="graphic_eq" color="deep-orange"/> Detección de silencios</h4><p class="note">Analiza el volumen del audio original de forma local. No identifica palabras ni distingue voz de música.</p><q-btn outline color="deep-orange" no-caps icon="graphic_eq" label="Analizar audio original" :loading="silenceBusy" :disable="working||voiceActive||waveBusy||silenceBusy" @click="analyzeSilences"/><p v-if="silenceStatus" class="note" role="status">{{silenceStatus}}</p><template v-if="silenceWave"><div class="volume"><span>Umbral: {{silenceThreshold}} dBFS</span><q-slider dark color="deep-orange" v-model="silenceThreshold" :min="-60" :max="-20" :step="5" :disable="working"/></div><div class="volume"><span>Pausa mínima: {{silenceMinimum}} s</span><q-slider dark color="deep-orange" v-model="silenceMinimum" :min=".3" :max="3" :step=".1" :disable="working"/></div><p class="note">Conserva 0,15 s de margen a cada lado del silencio y fragmentos de al menos 0,5 s.</p><template v-if="silenceProposal"><div class="silence-summary"><strong>{{silenceProposal.cuts.length}} pausas propuestas</strong><span>{{format(silenceProposal.removed)}} de origen por retirar · {{silenceProposal.segments.length}} fragmentos</span></div><p v-if="!silenceProposal.audible" class="note">No se detectó señal por encima del umbral. No se aplicará ningún recorte.</p><p v-if="silenceProposal.tooMany" class="note">Más de 12 fragmentos. Aumenta la duración mínima de pausa o reduce el umbral.</p><div class="silence-ranges"><div v-for="(cut,i) in silenceProposal.cuts.slice(0,24)" :key="i" class="clip-row"><small>{{format(cut.start)}} – {{format(cut.end)}}</small><q-btn flat dense round icon="play_arrow" aria-label="Ir a la pausa propuesta" :disable="working||voiceActive" @click="stopSelection();seekSource(cut.start)"/></div></div><q-btn unelevated color="deep-orange" no-caps icon="content_cut" label="Aplicar recortes editables" :disable="working||voiceActive||!canApplySilences" @click="applySilences"/></template><p v-else class="note">Selecciona un intervalo cubierto por el audio analizado.</p></template><p v-if="clips.length||captions.trim()" class="note">Para aplicar silencios, primero vacía la secuencia existente y retira o respalda los subtítulos; sus tiempos no se resincronizan automáticamente.</p><p class="note">Hasta 40 MiB y 10 minutos de origen. Algunos contenedores no permiten decodificar su audio en el navegador. Revisa cada corte antes de exportar.</p></section></q-expansion-item><section class="quick-clip lab-panel">
 <div class="quick-head"><q-icon name="bolt" color="deep-orange" size="25px"/><div><h4>Clips rápidos</h4><p class="note">Crea un fragmento para redes desde el archivo original.</p></div></div>
 <div class="quick-lengths"><q-btn v-for="n in quickClipLengths" :key="n" :outline="quickSeconds!==n" :color="quickSeconds===n?'deep-orange':'grey-5'" :label="n+' s'" no-caps :disable="working||voiceActive" @click="quickSeconds=n"/></div>
 <q-select dark dense outlined v-model="quickAnchor" :options="quickAnchors" emit-value map-options label="Ubicación del fragmento" :disable="working||voiceActive"/>
 <q-select dark dense outlined v-model="quickFormat" :options="productionFormats" emit-value map-options label="Formato de salida" :disable="working||voiceActive"/>
 <q-select dark dense outlined v-model="quickFit" :options="[{label:'Conservar imagen completa',value:'contain'},{label:'Llenar pantalla (puede recortar)',value:'cover'}]" emit-value map-options label="Encuadre" :disable="working||voiceActive"/>
 <div v-if="quickPlan" class="quick-summary"><strong>{{format(quickPlan.outputDuration)}} de salida</strong><span>Origen: {{format(quickPlan.start)}} – {{format(quickPlan.end)}}</span><small v-if="quickPlan.shorter">El video es más corto; se usará lo disponible.</small></div>
 <p v-if="captions.trim()" class="note">Los subtítulos existentes se conservarán. Revisa su sincronización y duración al cambiar de fragmento.</p>
 <q-btn color="deep-orange" unelevated no-caps icon="content_cut" label="Preparar clip editable" :disable="working||voiceActive||!quickPlan" @click="applyQuickClip"/>
 <q-btn flat color="deep-orange" no-caps label="Ir a plantillas" :disable="working||voiceActive" @click="activeTool='templates'"/>
 <p class="note">No detecta automáticamente las mejores escenas. Los recortes y el encuadre siguen siendo editables.</p>
 </section>        <div class="controls">
          <div><q-input dark outlined type="number" :model-value="start" label="Inicio (segundos)" :min="0" :max="duration" step=".1" :disable="working" @update:model-value="v=>setStart(Number(v))"/><q-btn flat color="deep-orange" label="Usar posición actual" no-caps :disable="working" @click="setStart(current)"/></div>
          <div><q-input dark outlined type="number" :model-value="end" label="Final (segundos)" :min="0" :max="duration" step=".1" :disable="working" @update:model-value="v=>setEnd(Number(v))"/><q-btn flat color="deep-orange" label="Usar posición actual" no-caps :disable="working" @click="setEnd(current)"/></div>
        </div>
<div class="options"><q-btn outline color="deep-orange" icon="play_arrow" label="Probar recorte" no-caps :disable="working||end-start<.5" @click="playSelection"/><q-btn flat label="Restablecer" no-caps :disable="working" @click="reset"/></div>        <section class="lab-panel">
          <div class="timeline-head"><h3>Montaje de fragmentos</h3><span>{{format(totalDuration)}} de salida</span></div>
          <p>Selecciona zonas del mismo video y añádelas en el orden deseado. Si no añades ninguna, se exportará el recorte actual.</p>
          <div class="options">
            <q-btn outline color="deep-orange" icon="add" label="Añadir selección" no-caps :disable="working||clips.length>=12||end-start<.5||queuedDuration+end-start>300" @click="addClip"/>
            <q-btn outline color="deep-orange" icon="call_split" label="Dividir en posición actual" no-caps :disable="working||current-start<.5||end-current<.5||clips.length>10||queuedDuration+end-start>300" @click="splitClip"/>
            <q-btn flat label="Vaciar secuencia" no-caps :disable="working||!clips.length" @click="clips=[]"/>
          </div>
          <div v-for="(clip,i) in clips" :key="i" class="clip-row">
            <strong>{{i+1}}. {{format(clip.start)}} – {{format(clip.end)}}</strong><span>{{format(clip.end-clip.start)}}</span>
            <q-btn flat round dense icon="arrow_upward" aria-label="Mover arriba" :disable="working||i===0" @click="moveClip(i,-1)"/>
            <q-btn flat round dense icon="arrow_downward" aria-label="Mover abajo" :disable="working||i===clips.length-1" @click="moveClip(i,1)"/>
            <q-btn flat round dense icon="delete_outline" aria-label="Quitar fragmento" :disable="working" @click="removeClip(i)"/>
          </div>
          <q-select dark outlined v-model="transition" :options="transitionOptions" emit-value map-options label="Transición" :disable="working"/>
        </section>
</div>
        <div v-if="duration>0" v-show="activeTool==='color'" class="tool-panel">        <section class="lab-panel">
          <h3>Formato y color</h3><div class="camera-panel orientation-panel"><h4>Orientación de imagen</h4><div class="orientation-actions"><q-btn outline color="deep-orange" icon="rotate_left" label="Girar" no-caps :disable="working" @click="rotateVideo(-90)"/><q-btn outline color="deep-orange" icon="rotate_right" label="Girar" no-caps :disable="working" @click="rotateVideo(90)"/><q-btn :outline="!orientation.mirrorX" color="deep-orange" icon="flip" label="Espejo H" no-caps :disable="working" @click="orientation.mirrorX=!orientation.mirrorX;showOriginal=false"/><q-btn :outline="!orientation.mirrorY" color="deep-orange" icon="swap_vert" label="Espejo V" no-caps :disable="working" @click="orientation.mirrorY=!orientation.mirrorY;showOriginal=false"/></div><p class="note">Giro: {{orientation.rotation}}°. Solo cambia el video principal; las capas mantienen su posición.</p><q-btn flat dense color="deep-orange" label="Restablecer orientación" no-caps :disable="working" @click="orientation=cleanOrientation()"/></div><p v-if="sceneKeys.length" class="note">La animación está activa. Edita los fotogramas desde Cámara animada.</p><div class="camera-panel"><h4>Encuadre y cámara</h4><div class="volume"><span>Zoom: {{Math.round(cameraZoom*100)}}%</span><q-slider dark v-model="cameraZoom" :min="1" :max="3" :step=".01" color="deep-orange" :disable="working"/></div><div class="volume"><span>Horizontal: {{Math.round(cameraX*100)}}%</span><q-slider dark v-model="cameraX" :min="-1" :max="1" :step=".01" color="deep-orange" :disable="working"/></div><div class="volume"><span>Vertical: {{Math.round(cameraY*100)}}%</span><q-slider dark v-model="cameraY" :min="-1" :max="1" :step=".01" color="deep-orange" :disable="working"/></div><q-btn flat dense color="deep-orange" label="Restablecer encuadre" no-caps :disable="working" @click="cameraZoom=1;cameraX=0;cameraY=0"/><p class="note">Amplía la imagen y desplaza el área visible sin mover textos ni stickers.</p></div>
          <div class="controls">
            <q-select dark outlined v-model="formatMode" :options="[{label:'Original',value:'original'},{label:'Horizontal 16:9',value:'wide'},{label:'Vertical 9:16 · Reels y Shorts',value:'vertical'},{label:'Cuadrado 1:1',value:'square'}]" emit-value map-options label="Formato" :disable="working"/>
            <q-select dark outlined v-model="fit" :options="[{label:'Encajar sin recortar',value:'contain'},{label:'Llenar · recorte centrado',value:'cover'}]" emit-value map-options label="Encuadre" :disable="working"/>
          </div>
          <div class="filter-heading"><h4>Filtros</h4><small>{{creativeFilters.length}} estilos incluidos</small></div><NexoraFilterLibrary :options="creativeFilters" scope="video" :selected="filter" :disabled="working" @select="v=>{filter=v;showOriginal=false}"><template #default="{options,choose}"><div class="filter-gallery" aria-label="Elegir filtro"><button v-for="preset in options" :key="preset.value" type="button" :aria-pressed="filter===preset.value" :class="{chosen:filter===preset.value}" :disabled="working" @click="choose(preset.value)"><span class="filter-sample" :data-look="preset.value" :style="preset.filter?{filter:preset.filter.trim()}:undefined" aria-hidden="true"/><span>{{preset.label}}</span></button></div></template></NexoraFilterLibrary><div class="volume"><span>Intensidad del filtro: {{filterIntensity}}%</span><q-slider dark v-model="filterIntensity" :min="0" :max="100" :step="1" color="deep-orange" aria-label="Intensidad del filtro" :disable="working||filter==='normal'" @update:model-value="showOriginal=false"/></div><q-expansion-item icon="color_lens" label="Color Lab · LUT 3D" class="camera-panel">
 <p class="note">Importa perfiles .cube 3D para el video principal. Se aplican al visor y al exportar; no modifican el original ni los textos. 360p–720p con CPU o GPU; Full HD y 4K requieren WebGL2 cuando el área supera HD.</p>
 <q-file dark outlined dense :model-value="null" accept=".cube" :max-file-size="videoLutTextLimit" label="Importar LUT .cube" :disable="working||lutBusy" @update:model-value="importVideoLut" @rejected="error='Selecciona un LUT .cube de hasta 8 MiB.'"/>
 <template v-if="videoLut"><p class="note">{{videoLut.lut.title||videoLut.name}} · {{videoLut.lut.size}}³</p><div class="volume"><span>Intensidad LUT: {{lutIntensity}}%</span><q-slider dark v-model="lutIntensity" :min="0" :max="100" :step="1" color="deep-orange" aria-label="Intensidad LUT de video" :disable="working||lutBusy"/></div><q-btn flat dense icon="close" label="Retirar LUT" no-caps :disable="working||lutBusy" @click="clearVideoLut"/><p class="note">Guarda el proyecto JSON o respaldo completo para conservar el LUT. No incluido en el historial de deshacer ni en recuperación automática. Para un clip de montaje usa Exportar y aplicar.</p></template>
 </q-expansion-item><NexoraVisualEffects v-model="visualEffects" :disabled="working" @update:model-value="showOriginal=false"/><p class="note">Muestras de estilo orientativas. El visor muestra el filtro aplicado a tu video.</p><p class="note">Los estilos analógicos combinan color con grano animado, viñeta, rayas o fugas de luz según la cámara. Previsualiza y exporta con el mismo compositor.</p>
          <div v-for="control in colorControls" :key="control.label" class="volume"><span>{{control.label}}: {{Math.round(control.value.value*100)}}%</span><q-slider dark :model-value="control.value.value" @update:model-value="v=>control.value.value=v" :min="control.min" :max="control.max" :step=".05" color="deep-orange" :disable="working"/></div>
          <div class="volume"><span>Matiz: {{hue}}°</span><q-slider dark v-model="hue" :min="-180" :max="180" :step="1" color="deep-orange" :disable="working"/></div><q-btn flat color="deep-orange" label="Restablecer color" no-caps :disable="working" @click="resetColor"/>
        </section>
</div>
        <div v-if="duration>0" v-show="activeTool==='motion'" class="tool-panel">
          <h3>Cámara y color animados</h3><p class="note">Anima el encuadre y la corrección de color a lo largo del montaje. Las capas de texto e imagen permanecen independientes.</p>
          <div class="volume"><span>Intensidad de movimiento: {{Math.round(cameraIntensity*100)}}%</span><q-slider dark v-model="cameraIntensity" :min=".4" :max="1.4" :step=".1" color="deep-orange" :disable="working"/></div><div class="preset-grid"><button v-for="(mode,i) in strongCameraModes" :key="mode.id" :disabled="working" @click="cameraPreset(mode.id)"><q-icon :name="['zoom_in','zoom_out','swap_horiz','bolt','graphic_eq','open_with'][i]" size="24px"/>{{mode.label}}</button></div><p class="note">Selecciona un movimiento para aplicar la intensidad. Reproduce el video para ver el cambio.</p>
          <section class="lab-panel"><h3>Fotogramas clave</h3><p class="note">Tiempo de salida: {{format(outputClock)}}. Añade un punto y cambia sus valores.</p><q-btn outline color="deep-orange" icon="add" label="Añadir fotograma aquí" no-caps :disable="working||sceneKeys.length>=24||outputClock>300||totalDuration<.5" @click="addSceneKey"/>
          <div class="key-list"><button v-for="key in sceneKeys" :key="key.time" :class="{chosen:sceneSelected===key.time}" :disabled="working||key.time>totalDuration+.001" @click="chooseScene(key.time)">◆ {{format(key.time)}}<small>{{Math.round(key.cameraZoom*100)}}%</small></button></div>
          <template v-if="selectedScene"><div v-for="f in sceneFields" :key="f.key" class="volume"><span>{{f.label}}: {{f.key==='hue'?Math.round(selectedScene[f.key])+'°':Math.round(selectedScene[f.key]*100)+'%'}}</span><q-slider dark :model-value="selectedScene[f.key]" :min="f.min" :max="f.max" :step="f.key==='hue'?1:.01" color="deep-orange" :disable="working" @update:model-value="v=>updateScene(f.key,v)"/></div><q-btn flat color="negative" icon="delete_outline" label="Quitar punto" no-caps :disable="working" @click="removeScene"/></template>
          <q-btn flat color="deep-orange" label="Quitar animación" no-caps :disable="working||!sceneKeys.length" @click="clearScene"/><p class="note">Cuando hay fotogramas, estos controlan los valores animados. Los ajustes fijos vuelven a actuar al quitar la animación.</p></section>
        </div>
        <div v-if="duration>0" v-show="activeTool==='templates'" class="tool-panel"><h3>Plantillas de producción</h3><section v-if="activeBrand" class="lab-panel brand-tools"><strong>Identidad activa · {{activeBrand.name}}</strong><q-toggle dark v-model="useBrandPalette" label="Usar colores de marca en plantillas" :disable="working"/><q-btn flat color="deep-orange" label="Copiar apertura y cierre al formulario" no-caps :disable="working||!productionChoice" @click="copyBrandTexts"/><p class="note">Aplica la plantilla para generar sus capas con los colores de marca.</p></section><div class="personal-presets"><div class="personal-heading"><strong>Mis plantillas</strong><span>{{personalPresets.length}} / {{personalProductionLimit}}</span></div><p class="note">Reutiliza tus textos y ajustes visuales. Se guardan únicamente en este navegador, sin archivos multimedia.</p><div v-for="p in personalPresets" :key="p.id" class="personal-row"><q-btn flat no-caps color="grey-3" icon="bookmark" :label="p.name" :disable="working||voiceActive" @click="choosePersonal(p)"/><q-btn flat round dense icon="delete_outline" :aria-label="'Eliminar plantilla '+p.name" :disable="working||voiceActive" @click="removePersonal(p)"/></div><p v-if="!personalPresets.length" class="note">Aplica un estilo, ajusta el video y guarda tu primera plantilla.</p></div><p class="note">Elige un estilo, personaliza los textos y aplica una edición inicial. Conserva el original, el recorte y el sonido existente. Todas las capas siguen editables.</p><q-input dark dense outlined clearable v-model="productionQuery" label="Buscar: gaming, vlog, historia…" :disable="working"><template #prepend><q-icon name="search"/></template></q-input><q-select dark dense outlined v-model="productionCategory" :options="productionCategoryOptions" emit-value map-options label="Categoría" :disable="working"/><p v-if="productionFavoriteWarning" class="note">No se pudieron guardar los favoritos de plantillas en este navegador; siguen disponibles durante esta sesión.</p><p class="note">{{filteredProduction.length}} plantillas disponibles</p><div class="production-grid"><div v-for="p in filteredProduction" :key="p.id" class="production-card"><button type="button" class="production-pick" :class="{chosen:!personalChoice&&productionChoice===p.id}" :disabled="working||voiceActive" @click="chooseProduction(p)"><q-icon :name="p.icon" size="24px"/><strong>{{p.name}}</strong><small>{{p.description}}</small><span class="format-tag">{{productionFormatLabel(p.format)}}</span></button><q-btn flat round dense :icon="productionFavorites.includes(p.id)?'star':'star_border'" :color="productionFavorites.includes(p.id)?'deep-orange':'grey-4'" :aria-label="(productionFavorites.includes(p.id)?'Quitar de favoritos ':'Guardar favorito ')+p.name" :aria-pressed="productionFavorites.includes(p.id)" :disable="working||voiceActive" @click="toggleProductionFavorite(p.id)"/></div></div><p v-if="!filteredProduction.length" class="note">{{productionCategory==='favorites'?'Todavía no tienes plantillas favoritas. Pulsa la estrella de una plantilla para guardarla aquí.':'No hay resultados. Prueba otra categoría o búsqueda.'}}</p><div v-if="productionChoice" class="production-fields"><strong>{{productionName}}</strong><q-select dark dense outlined v-model="productionCopy.format" :options="productionFormats" emit-value map-options label="Formato de salida" :disable="working"/><q-input dark dense outlined v-model="productionCopy.title" label="Título de entrada" maxlength="80" :disable="working"/><q-input dark dense outlined v-model="productionCopy.subtitle" label="Subtítulo (opcional)" maxlength="100" :disable="working"/><q-input dark dense outlined v-model="productionCopy.closing" label="Texto final (opcional)" maxlength="80" :disable="working"/><q-btn color="deep-orange" unelevated icon="auto_fix_high" label="Aplicar plantilla" no-caps :disable="working||voiceActive||totalDuration<.5||totalDuration>300" @click="applyProduction"/><div class="personal-save"><q-input dark dense outlined v-model="personalName" label="Nombre de mi plantilla" maxlength="60" :disable="working||voiceActive"/><q-btn outline color="deep-orange" icon="bookmark_add" label="Guardar ajustes actuales" no-caps :disable="working||voiceActive||!personalName.trim()||personalPresets.length>=personalProductionLimit" @click="savePersonal"/><p class="note">Guarda formato, color, encuadre, transición, zoom final y los textos de arriba. No guarda recortes, música, archivos ni capas adicionales.</p></div><p v-if="totalDuration>300" class="note">Recorta el video a un máximo de 5 minutos de salida antes de aplicar la plantilla.</p><p v-if="productionApplied" class="note">{{productionApplied}}</p></div><h3>Biblioteca creativa</h3><p class="note">Aspectos de color reutilizables. Se aplican al video y a sus fotogramas de color existentes.</p><div class="look-grid"><button v-for="look in lookPresets" :key="look.id" :disabled="working" @click="applyLook(look)"><span class="look-swatch" :class="'look-'+look.id"></span><strong>{{look.name}}</strong></button></div><h3>Presentaciones editables</h3><p class="note">Añade dos capas animadas al inicio (hasta 5 segundos), sin borrar las existentes.</p><div class="intro-grid"><button v-for="intro in introPresets" :key="intro.id" :disabled="working||layers.length>10||totalDuration<.5" @click="applyIntro(intro.id)"><span class="intro-thumb" :style="{color:intro.color}">{{intro.title}}<small>{{intro.subtitle}}</small></span><strong>{{intro.name}}</strong><span>+ Añadir plantilla</span></button></div></div>
        <div v-if="duration>0" v-show="activeTool==='text'" class="tool-panel">        <section class="lab-panel">
          <h3>Textos y marca</h3>
          <q-input dark outlined v-model="overlayTitle" maxlength="180" label="Título sobre el video" :disable="working"/>
          <q-select dark outlined v-model="titleAnimation" :options="[{label:'Sin animación',value:'none'},{label:'Aparición y salida suave',value:'fade'},{label:'Desplazamiento y fundido',value:'slide'}]" emit-value map-options label="Animación del título" :disable="working"/>
          <q-input dark outlined v-model="subtitle" maxlength="180" label="Subtítulo fijo (si no hay SRT)" :disable="working"/>
          <div class="options"><q-btn outline color="deep-orange" label="Mover título" no-caps :disable="working||!overlayTitle" @click="selectAnchor('title')"/><q-btn outline color="deep-orange" label="Mover subtítulos" no-caps :disable="working||(!subtitle&&!captions)" @click="selectAnchor('caption')"/></div>
          <p class="note">Activa un elemento y arrástralo por el monitor, o ajusta su posición con los controles.</p>
          <div v-for="field in anchorFields" :key="field.key" class="volume"><span>{{field.label}}: {{Math.round(field.value.value*100)}}%</span><q-slider dark :model-value="field.value.value" @update:model-value="v=>field.value.value=v" :min="field.min" :max="field.max" :step=".01" color="deep-orange" :disable="working"/></div>
          <q-file dark outlined :model-value="null" label="Importar subtítulos SRT (hasta 64 KiB)" accept=".srt" :max-file-size="65536" :disable="working" @update:model-value="loadCaptions" @rejected="error='Archivo SRT demasiado grande.'"/>
          <section class="lab-panel caption-assistant"><h3>Auto Captions · local</h3><p class="note">Transcribe el audio de un recorte en un navegador compatible, o pega tu propio texto. Los tiempos se distribuyen aproximadamente; revisa cada subtítulo antes de exportar.</p><q-select dark outlined dense v-model="captionLanguage" :options="captionLanguages" emit-value map-options label="Idioma del audio" :disable="working||captionBusy"/><div class="options"><q-btn flat dense color="deep-orange" label="Comprobar idioma local" no-caps :disable="working||captionBusy" @click="checkLocalCaption"/><q-btn v-if="captionPack==='downloadable'" outline dense color="deep-orange" label="Instalar idioma" no-caps :disable="working||captionBusy" @click="installLocalCaption"/></div><p v-if="captionStatus" class="note" role="status">{{captionStatus}}</p><q-btn color="deep-orange" outline no-caps icon="subtitles" label="Transcribir recorte" :disable="working||voiceActive||captionBusy||captionPack!=='available'||!!clips.length||totalDuration>300||totalDuration<.5" @click="transcribeCaption"/><q-linear-progress v-if="captionBusy" :value="captionProgress" color="deep-orange"/><q-btn v-if="captionBusy" flat dense label="Cancelar transcripción" no-caps @click="cancelCaption"/><p v-if="clips.length" class="note">Para transcribir, usa un recorte continuo; también puedes pegar una transcripción de toda la secuencia.</p><q-input dark outlined type="textarea" v-model="captionTranscript" label="Transcripción editable" maxlength="12000" :disable="working||captionBusy"/><q-btn unelevated color="deep-orange" no-caps label="Generar subtítulos editables" :disable="working||voiceActive||captionBusy||!captionTranscript.trim()||totalDuration<.5||totalDuration>300" @click="applyTranscript"/><p class="note">No usa el micrófono ni un servicio de reconocimiento remoto. Si tu navegador no admite reconocimiento local, utiliza el texto o importa SRT. Máximo 40 MiB de origen para reconocimiento.</p></section><q-input dark outlined v-model="captions" type="textarea" maxlength="65536" label="Subtítulos SRT · tiempo de salida" hint="00:00:01,000 --> 00:00:03,000, seguido del texto en la siguiente línea." :disable="working"/>
          <div class="options"><q-btn flat color="deep-orange" label="Añadir ejemplo SRT" no-caps :disable="working||!!captions" @click="captions=sampleSrt"/><q-btn flat color="deep-orange" label="Comprobar subtítulos" no-caps :disable="working" @click="checkCaptions"/></div>
          <p v-if="captionsChecked" class="caption-check">{{captionsChecked}}</p>
          <p class="note">Los tiempos se refieren al video final, después del montaje y la velocidad. Los subtítulos se incrustan en la imagen.</p>
          <q-file dark outlined v-model="logoFile" label="Logotipo PNG, JPG o WebP (hasta 1 MiB)" accept=".png,.jpg,.jpeg,.webp" :max-file-size="1048576" clearable :disable="working" @rejected="error='El logotipo debe ser una imagen de hasta 1 MiB.'"/>
          <div v-if="logoFile" class="volume"><span>Opacidad: {{Math.round(logoOpacity*100)}}%</span><q-slider dark v-model="logoOpacity" :min=".1" :max="1" :step=".05" color="deep-orange" :disable="working"/></div>
        </section>
</div>
        <div v-if="duration>0" v-show="activeTool==='layers'" class="tool-panel">
          <h3>Capas libres</h3><section v-if="activeBrand" class="lab-panel brand-tools"><strong>Recursos de {{activeBrand.name}}</strong><div class="options"><q-btn v-for="item in brandLayerOptions" :key="item.value" flat dense no-caps color="deep-orange" :label="item.label" :disable="working||voiceActive" @click="addBrandLayers(item.value)"/></div><q-btn v-if="activeBrand.logo" outline color="deep-orange" label="Aplicar logotipo al video" no-caps :disable="working||voiceActive" @click="applyBrandLogo"/><p class="note">Los textos quedan como capas editables; el logotipo se adjunta como marca de agua.</p></section><p class="note">Selecciona una capa y arrástrala sobre el video. Los tiempos corresponden al montaje final.</p>
          <div class="options"><q-btn outline color="deep-orange" icon="title" label="Texto libre" no-caps :disable="working||layers.length>=12" @click="addTextLayer('Tu texto')"/><q-btn outline color="deep-orange" icon="emoji_emotions" label="★" :disable="working||layers.length>=12" @click="addTextLayer('★')"/><q-btn outline color="deep-orange" label="♥" :disable="working||layers.length>=12" @click="addTextLayer('♥')"/></div>
          <q-file dark outlined :model-value="null" label="Sticker, PNG, JPG o WebP (1 MiB)" accept=".png,.jpg,.jpeg,.webp" :max-file-size="1048576" :disable="working||layers.length>=12||imageCount>=8" @update:model-value="addImageLayer" @rejected="error='Imagen no admitida o superior a 1 MiB.'"/>
          <q-expansion-item dense expand-separator icon="collections" :label="'Recursos gráficos · '+allGraphicAssets.length" default-opened class="resource-panel"><p class="note">Elige un color, añade un gráfico como capa o guarda su PNG transparente. Los gráficos originales admiten color; los stickers del pack conservan sus colores. Todos se procesan localmente.</p><div class="resource-colors"><label>Color <input type="color" v-model="resourceColor" :disabled="working||graphicBusy"/></label><button v-for="color in ['#ffffff','#ff681e','#ffd58a','#83d5f4','#b4ff90','#17181e']" :key="color" type="button" class="graphic-swatch" :style="{background:color}" :aria-label="'Color '+color" :aria-pressed="resourceColor.toLowerCase()===color" :disabled="working||graphicBusy" @click="resourceColor=color"/></div><div class="graphic-filters"><q-btn v-for="category in stickerCategories" :key="category.id" dense no-caps :outline="graphicCategory!==category.id" :color="graphicCategory===category.id?'deep-orange':'grey-4'" :label="category.label" :aria-pressed="graphicCategory===category.id" @click="graphicCategory=category.id"/></div><q-input dark outlined dense clearable v-model="graphicQuery" placeholder="Buscar gráficos" aria-label="Buscar gráficos"><template #prepend><q-icon name="search"/></template></q-input><p v-if="stickerWarning" class="note">Favoritos disponibles solo en esta sesión.</p><p v-if="!visibleGraphics.length" class="note">No encontramos gráficos con esa búsqueda.</p><div class="resource-grid graphic-gallery"><div v-for="resource in visibleGraphics" :key="resource.id" class="graphic-card"><button type="button" class="graphic-add" :disabled="working||graphicBusy||layers.length>=12||imageCount>=8" :aria-label="'Añadir '+resource.label" @click="addResource(resource.id)"><span class="graphic-preview"><img v-if="graphicPreviews[resource.id]" :src="graphicPreviews[resource.id]" alt=""/><q-icon v-else :name="resource.icon" size="28px"/></span><span>{{resource.label}}</span><small v-if="resource.fixedColor">Pack · color fijo</small></button><q-btn flat dense round icon="download" color="grey-4" :aria-label="'Descargar '+resource.label+' en PNG'" :disable="working||graphicBusy" @click="downloadResource(resource.id)"/><q-btn flat dense round size="sm" :icon="stickerFavorites.includes(resource.id)?'star':'star_border'" :color="stickerFavorites.includes(resource.id)?'deep-orange':'grey-4'" :aria-label="(stickerFavorites.includes(resource.id)?'Quitar de favoritos ':'Guardar favorito ')+resource.id" :aria-pressed="stickerFavorites.includes(resource.id)" :disable="working||graphicBusy" @click="toggleStickerFavorite(resource.id)"/></div></div><p v-if="layers.length>=12||imageCount>=8" class="note">Límite de capas alcanzado. Puedes descargar los recursos sin añadirlos al proyecto.</p><p v-if="graphicNotice" role="status" class="note">{{graphicNotice}}</p></q-expansion-item>
          <q-toggle dark v-model="snapEnabled" label="Ajustar a guías" :disable="working"/>
          <div class="layer-list"><button v-for="(layer,i) in [...layers].reverse()" :key="layer.id" :disabled="working" :class="{chosen:selectedLayerId===layer.id}" @click="selectLayer(layer.id)"><q-icon :name="layer.type==='image'?'image':'title'"/><span>{{layer.name}}</span><small>{{layers.length-i}}</small></button></div>
          <template v-if="selectedLayer">
            <q-input dark outlined v-model="selectedLayer.name" maxlength="80" label="Nombre de capa" :disable="working"/>
            <template v-if="selectedLayer.type==='text'"><q-input dark outlined type="textarea" v-model="selectedLayer.text" maxlength="180" label="Texto" :disable="working"/><q-select dark outlined v-model="selectedLayer.font" :options="['sans-serif','serif','monospace']" label="Fuente" :disable="working"/><div class="text-design-grid"><button v-for="design in textDesigns" :key="design.value" type="button" :class="{chosen:(selectedLayer.design||'classic')===design.value}" :aria-pressed="(selectedLayer.design||'classic')===design.value" :disabled="working" @click="selectedLayer.design=design.value"><span :data-design="design.value">Aa</span>{{design.label}}</button></div><label class="color-pick">Color <input type="color" v-model="selectedLayer.color" :disabled="working"/></label><q-toggle dark v-model="selectedLayer.bold" label="Negrita" :disable="working"/><q-toggle dark v-model="selectedLayer.background" label="Fondo oscuro" :disable="working"/><q-toggle dark v-model="selectedLayer.outline" label="Contorno" :disable="working"/></template>
            <div class="motion-panel"><h4>Animación</h4>
            <q-select dark outlined v-model="selectedLayer.enter" :options="motionOptions" emit-value map-options label="Entrada" :disable="working"/>
            <q-select dark outlined v-model="selectedLayer.exit" :options="motionOptions" emit-value map-options label="Salida" :disable="working"/>
            <div class="volume"><span>Duración: {{(selectedLayer.animationSeconds||.5).toFixed(1)}} s</span><q-slider dark :model-value="selectedLayer.animationSeconds||.5" @update:model-value="v=>selectedLayer.animationSeconds=v" :min=".1" :max="3" :step=".1" color="deep-orange" :disable="working"/></div>
            <h4>Fotogramas clave</h4><p class="note">Mueve el cursor al tiempo deseado, añade un fotograma y cambia sus propiedades. El movimiento entre puntos se calcula automáticamente.</p>
            <q-btn outline color="deep-orange" icon="add" label="Añadir fotograma aquí" no-caps :disable="working||!canAddKey" @click="addKeyframe"/>
            <p class="note">Tiempo del montaje: {{format(outputClock)}}</p>
            <div class="key-list" v-if="selectedLayer.keyframes?.length"><button v-for="(key,i) in selectedLayer.keyframes" :key="key.time" :class="{chosen:activeKeyTime===key.time}" :disabled="working" @click="selectKeyframe(key.time)">◆ {{format(key.time)}} <small>{{i+1}}</small></button></div>
            <q-btn v-if="activeKeyTime!==null" flat color="negative" icon="delete_outline" label="Quitar fotograma" no-caps :disable="working" @click="removeKeyframe"/>
            <p v-if="selectedLayer.keyframes?.length" class="note">Selecciona un fotograma para editarlo. Arrastrar sobre el monitor crea o modifica uno en el tiempo actual.</p>
          </div>
          <div v-for="field in layerFields" :key="field.key" class="volume"><span>{{field.label}}: {{Math.round(transformTarget[field.key]*field.display)}}{{field.unit}}</span><q-slider dark :model-value="transformTarget[field.key]" @update:model-value="v=>setTransform(field.key,v)" :min="field.min" :max="field.max" :step="field.step" color="deep-orange" :disable="working||!canEditTransform"/></div>
            <div class="controls"><q-input dark outlined type="number" :model-value="selectedLayer.start" label="Inicio (s)" :min="0" :max="300" step=".1" :disable="working" @update:model-value="v=>setLayerTime('start',v)"/><q-input dark outlined type="number" :model-value="selectedLayer.end" label="Final (s)" :min="0" :max="300" step=".1" :disable="working" @update:model-value="v=>setLayerTime('end',v)"/></div>
            <q-btn flat color="deep-orange" icon="visibility" label="Ver capa en su tiempo" no-caps :disable="working||selectedLayer.start>=totalDuration" @click="seekLayer(selectedLayer)"/><p v-if="selectedLayer.end>totalDuration+.02" class="note">La capa se recorta automáticamente al final del montaje.</p>
            <div class="options"><q-btn flat dense color="deep-orange" icon="arrow_upward" label="Adelante" no-caps :disable="working" @click="moveLayer(1)"/><q-btn flat dense color="deep-orange" icon="arrow_downward" label="Atrás" no-caps :disable="working" @click="moveLayer(-1)"/><q-btn flat dense color="deep-orange" icon="content_copy" label="Duplicar" no-caps :disable="working||layers.length>=12||(selectedLayer.type==='image'&&imageCount>=8)" @click="duplicateLayer"/><q-btn flat dense color="negative" icon="delete_outline" label="Quitar capa" no-caps :disable="working" @click="removeLayer"/></div>
          </template>
        </div>
        <div v-if="duration>0" v-show="activeTool==='effects'" class="tool-panel">
          <h3>Composición de video</h3><q-btn-toggle dense unelevated no-caps color="grey-9" toggle-color="deep-orange" v-model="movingEffect" :options="[{label:'Mover video 2',value:'pip'},{label:'Mover desenfoque',value:'blur'}]" :disable="working"/><p class="note">Elige el elemento y arrástralo en el monitor.</p>
          <section class="lab-panel"><h3>Video sobre video (PiP)</h3>
            <q-file dark outlined :model-value="secondaryFile" label="Segundo video MP4 / WebM" accept=".mp4,.webm" :max-file-size="localVideoLimit" clearable :disable="working" @update:model-value="loadSecondary" @rejected="error='Segundo video no admitido o mayor de 2 GiB.'"/>
            <p v-if="secondaryName&&!secondaryReady" class="note">Archivo requerido o cargando: {{secondaryName}}.</p>
            <p v-if="secondaryReady" class="note">Duración: {{format(secondaryDuration)}}. Pista visual sin audio, a velocidad normal.</p>
            <q-toggle dark v-model="effects.pip.enabled" label="Mostrar segundo video" :disable="working"/>
            <template v-if="effects.pip.enabled">
              <div v-for="field in pipFields" :key="field.key" class="volume"><span>{{field.label}}: {{Math.round(effects.pip[field.key]*100)}}%</span><q-slider dark v-model="effects.pip[field.key]" :min="field.min" :max="field.max" :step="field.step" color="deep-orange" :disable="working"/></div>
              <q-select dark outlined v-model="effects.pip.mask" :options="maskOptions" emit-value map-options label="Máscara" :disable="working"/>
              <q-select dark outlined v-model="effects.pip.key" :options="keyOptions" emit-value map-options label="Chroma Key" :disable="working"/>
              <template v-if="effects.pip.key!=='none'">
                <div class="volume"><span>Umbral: {{Math.round(effects.pip.threshold*100)}}%</span><q-slider dark v-model="effects.pip.threshold" :min="0" :max="1" :step=".01" color="deep-orange" :disable="working"/></div>
                <div class="volume"><span>Suavidad: {{Math.round(effects.pip.softness*100)}}%</span><q-slider dark v-model="effects.pip.softness" :min=".02" :max=".5" :step=".01" color="deep-orange" :disable="working"/></div>
                <p class="note">Elimina el fondo verde o azul del segundo video para revelar el principal. El procesamiento del recorte de color usa hasta 640 px para reducir carga.</p>
              </template>
              <div class="controls"><q-input dark outlined type="number" label="Inicio (s)" :model-value="effects.pip.start" :disable="working" @update:model-value="v=>effectTime('pip','start',v)"/><q-input dark outlined type="number" label="Final (s)" :model-value="effects.pip.end" :disable="working" @update:model-value="v=>effectTime('pip','end',v)"/></div>
              <q-btn flat color="deep-orange" icon="visibility" label="Ir al inicio de la pista" no-caps :disable="working||effects.pip.start>=totalDuration" @click="seekOutput(effects.pip.start+.03)"/>
              <p class="note">Se reproduce desde el comienzo del segundo archivo y desaparece al terminar su duración o al alcanzar el final definido.</p>
            </template>
          </section>
          <section class="lab-panel"><h3>Desenfoque localizado</h3><q-toggle dark v-model="effects.blur.enabled" label="Activar zona de desenfoque" :disable="working"/>
            <template v-if="effects.blur.enabled">
              <q-select dark outlined v-model="effects.blur.mask" :options="maskOptions" emit-value map-options label="Forma de la zona" :disable="working"/>
              <div v-for="field in blurFields" :key="field.key" class="volume"><span>{{field.label}}: {{Math.round(effects.blur[field.key]*100)}}%</span><q-slider dark v-model="effects.blur[field.key]" :min="field.min" :max="field.max" :step="field.step" color="deep-orange" :disable="working"/></div>
              <div class="volume"><span>Intensidad: {{effects.blur.strength}}</span><q-slider dark v-model="effects.blur.strength" :min="2" :max="40" :step="1" color="deep-orange" :disable="working"/></div>
              <div class="controls"><q-input dark outlined type="number" label="Inicio (s)" :model-value="effects.blur.start" :disable="working" @update:model-value="v=>effectTime('blur','start',v)"/><q-input dark outlined type="number" label="Final (s)" :model-value="effects.blur.end" :disable="working" @update:model-value="v=>effectTime('blur','end',v)"/></div>
              <p class="note">Zona fija sobre el video principal, sin seguimiento automático. Revisa el resultado si necesitas ocultar información sensible.</p>
            </template>
          </section>
          <q-btn flat color="deep-orange" label="Restablecer composición" no-caps :disable="working" @click="resetEffects"/>
        </div>
        <div v-if="duration>0" v-show="activeTool==='audio'" class="tool-panel"><h3>Audio original</h3><div class="preview-audio-controls"><q-toggle dark color="deep-orange" v-model="previewMixEnabled" label="Escuchar mezcla mientras editas" :disable="working"/><p class="note">Escucha la música, la narración y los efectos durante la reproducción del fragmento. La mezcla definitiva se comprueba al exportar.</p><p v-if="previewMixNotice" role="status" class="note">{{previewMixNotice}}</p></div><section class="camera-panel"><h4>Ecualizador de 3 bandas</h4><div class="eq-presets"><q-btn v-for="p in eqPresets" :key="p.label" outline dense color="deep-orange" :label="p.label" no-caps :disable="working||silent" @click="equalizer=cleanEqualizer(p.value)"/></div><div class="eq-grid"><div v-for="band in eqBands" :key="band.key" class="eq-band"><strong>{{equalizer[band.key]}} dB</strong><q-slider vertical reverse dark v-model="equalizer[band.key]" :min="-12" :max="12" :step="1" color="deep-orange" :disable="working||silent"/><span>{{band.label}}</span><small>{{band.frequency}} Hz</small></div></div><p class="note">Se aplica al audio original al exportar. La pista adicional permanece independiente. Pulsa reproducir para escuchar los ajustes en directo. La pista adicional también puede escucharse en la vista previa.</p></section><q-toggle dark v-model="silent" label="Silenciar audio original" :disable="working"/>        <div v-if="!silent" class="volume"><span>Volumen de salida: {{Math.round(volume*100)}}%</span><q-slider dark v-model="volume" :min="0" :max="1" :step=".05" color="deep-orange" :disable="working"/></div>
        <section class="lab-panel">
          <h3>Música de fondo</h3>
          <q-file dark outlined v-model="musicFile" label="Música de fondo (hasta 20 MiB)" accept=".mp3,.wav,.m4a,.ogg,.webm,.aac" :max-file-size="20971520" clearable :disable="working||voiceActive" @rejected="error='Archivo de audio no admitido o demasiado grande.'"/>
          <div v-if="musicFile" class="volume"><span>Volumen de música: {{Math.round(musicVolume*100)}}%</span><q-slider dark v-model="musicVolume" :min="0" :max="1" :step=".05" color="deep-orange" :disable="working"/></div>
          <p class="note">Usa música propia o con licencia. Puedes activar o desactivar la repetición. El control Silenciar audio original silencia el sonido original, no la música.</p>
        </section>
<NexoraSoundLibrary ref="soundLibraryRef" :disabled="working||voiceActive||captionBusy||narrationPlaying||montageOpen||activeTool!=='audio'" @audition="stopSelection();voicePlayer?.pause()" @use="useSoundAsset"/><section class="lab-panel timed-sounds"><div class="sound-cue-head"><h3>Efectos en la línea de tiempo</h3><small>{{soundCues.length}} / {{soundCueLimit}}</small></div><p class="note">Coloca el cursor en el momento deseado y pulsa + en un efecto de la biblioteca. Escúchalo al reproducir y mézclalo al exportar sin sustituir la pista adicional.</p><p v-if="!soundCues.length" class="note">Aún no hay efectos colocados.</p><p v-if="soundCueOutOfRange" class="note" role="alert">Algunos efectos quedaron fuera del montaje. Cambia su posición o retíralos antes de exportar.</p><div v-for="cue in soundCues" :key="cue.id" class="sound-cue" :class="{chosen:selectedSoundCue===cue.id}"><div class="sound-cue-head"><strong>{{soundInfo(cue.asset)?.label}}</strong><q-btn flat dense round icon="my_location" aria-label="Ir al efecto" :disable="working||voiceActive||cue.start>=totalDuration" @click="jumpSoundCue(cue)"/><q-btn flat dense round color="negative" icon="delete_outline" aria-label="Quitar efecto" :disable="working||voiceActive" @click="removeSoundCue(cue.id)"/></div><q-input dark dense outlined type="number" :model-value="cue.start" label="Comienza en (s de salida)" min="0" :max="cueMaxStart" step=".01" :disable="working||voiceActive" @update:model-value="v=>updateSoundCue(cue.id,'start',v)"/><div class="volume"><span>Volumen {{Math.round(cue.volume*100)}}%</span><q-slider dark color="deep-orange" :model-value="cue.volume" :min="0" :max="1" :step=".05" :disable="working||voiceActive" @update:model-value="v=>updateSoundCue(cue.id,'volume',v)"/></div><q-btn flat dense color="deep-orange" no-caps label="Mover al cursor" :disable="working||voiceActive" @click="updateSoundCue(cue.id,'start',outputClock)"/></div><p v-if="soundCueNotice" role="status" class="note">{{soundCueNotice}}</p></section><section class="lab-panel narration-panel"><h3>Voice Studio · guion y voz</h3><p class="note">Escucha tu narración con una voz local del dispositivo. La lectura es una vista previa, no un archivo de audio exportable.</p><q-input dark outlined type="textarea" v-model="narrationText" maxlength="6000" label="Guion de narración" :disable="working||narrationPlaying"/><div class="options"><q-btn flat dense color="deep-orange" label="Usar transcripción" no-caps :disable="working||narrationPlaying||!captionTranscript.trim()" @click="copyNarrationTranscript"/><q-btn flat dense color="deep-orange" icon="download" label="Guardar guion TXT" no-caps :disable="!narrationInfo" @click="downloadNarration"/></div><q-select dark dense outlined v-model="narrationVoice" :options="narrationVoices" emit-value map-options label="Voz local" :disable="working||narrationPlaying||!narrationVoices.length"/><p v-if="!narrationVoices.length" class="note">No hay voces locales disponibles. Instala una voz en tu sistema o utiliza un archivo de narración.</p><div class="volume"><span>Velocidad: {{narrationRate.toFixed(1)}}×</span><q-slider dark color="deep-orange" v-model="narrationRate" :min=".5" :max="2" :step=".1" :disable="working||narrationPlaying"/></div><div class="volume"><span>Tono: {{narrationPitch.toFixed(1)}}</span><q-slider dark color="deep-orange" v-model="narrationPitch" :min="0" :max="2" :step=".1" :disable="working||narrationPlaying"/></div><div class="volume"><span>Volumen: {{Math.round(narrationVolume*100)}}%</span><q-slider dark color="deep-orange" v-model="narrationVolume" :min="0" :max="1" :step=".05" :disable="working||narrationPlaying"/></div><p v-if="narrationInfo" class="note">{{narrationInfo.words}} palabras · duración estimada {{format(narrationInfo.estimatedSeconds)}}</p><div class="options"><q-btn outline color="deep-orange" no-caps icon="record_voice_over" label="Escuchar guion" :disable="working||voiceActive||captionBusy||narrationPlaying||!narrationInfo||!narrationVoice" @click="listenNarration"/><q-btn v-if="narrationPlaying" flat color="deep-orange" label="Detener" no-caps @click="stopNarration"/></div><p v-if="narrationStatus" role="status" class="note">{{narrationStatus}}</p><q-btn flat color="deep-orange" no-caps label="Crear subtítulos desde el guion" :disable="working||voiceActive||captionBusy||!narrationInfo||totalDuration<.5||totalDuration>300" @click="narrationToCaptions"/><p class="note">Para incluir una narración en el video final, graba tu propia voz o adjunta un archivo de audio en las herramientas existentes. No se captura el sonido del sistema ni se envía el guion a servicios remotos.</p></section><section class="lab-panel audio-tools"><h3>Narración independiente</h3><q-file dark dense outlined v-model="voiceFile" label="Importar voz (hasta 20 MiB)" accept=".mp3,.wav,.m4a,.ogg,.webm,.aac" :max-file-size="20971520" clearable :disable="working||voiceActive" @rejected="error='Archivo de voz no admitido o demasiado grande.'"/><div v-if="voiceFile" class="voice-mix-controls"><div class="volume"><span>Volumen de voz: {{Math.round(voiceVolume*100)}}%</span><q-slider dark color="deep-orange" v-model="voiceVolume" :min="0" :max="1" :step=".05" :disable="working||voiceActive"/></div><q-input dark dense outlined type="number" :model-value="voiceOffset" label="Inicio de voz (s de salida)" min="0" :max="cueMaxStart" step=".01" :disable="working||voiceActive" @update:model-value="setVoiceOffset"/><q-btn flat dense color="deep-orange" no-caps label="Colocar voz en el cursor" :disable="working||voiceActive" @click="setVoiceOffset(outputClock)"/></div><div class="options"><q-btn outline color="deep-orange" icon="mic" label="Grabar voz" no-caps :disable="working||voiceActive" @click="startVoice"/><q-btn v-if="voiceActive" color="negative" icon="stop" label="Detener" no-caps @click="stopVoice"/><q-btn v-if="voiceActive" flat label="Cancelar" no-caps @click="cancelVoice"/></div><p v-if="voiceActive" role="status">Micrófono · {{format(voiceSeconds)}} / 5:00</p><audio v-if="voiceUrl" ref="voicePlayer" :src="voiceUrl" controls preload="metadata" @loadedmetadata="readVoiceDuration" @play="stopSelection" style="width:100%"/><p v-if="voiceFile&&voiceDuration" class="note">Duración de voz: {{format(voiceDuration)}} <span v-if="voiceDuration+voiceOffset>totalDuration">· Se recortará al final del video.</span></p><q-btn v-if="voiceFile" flat color="deep-orange" dense icon="download" label="Guardar archivo de voz" no-caps :disable="working||voiceActive" @click="downloadVoiceFile"/><q-toggle v-if="musicFile" dark v-model="musicLoop" label="Repetir música de fondo" :disable="working||voiceActive"/><p class="note">La narración tiene su propio volumen y posición, no se repite y no sustituye la música. Los archivos permanecen en tu navegador mientras editas.</p><div class="options"><q-btn flat color="deep-orange" icon="graphic_eq" label="Onda original" no-caps :disable="working||waveBusy||voiceActive" @click="analyzeAudio('source')"/><q-btn flat color="deep-orange" label="Onda adicional" no-caps :disable="working||waveBusy||!musicFile||voiceActive" @click="analyzeAudio('music')"/></div><p v-if="waveStatus" class="note">{{waveStatus}}</p><svg v-if="waveform.length" class="audio-wave" viewBox="0 0 240 64" role="img" aria-label="Forma de onda del audio"><line x1="0" y1="32" x2="240" y2="32" stroke="#686873"/><line v-for="(peak,i) in waveform" :key="i" :x1="i*240/waveform.length+1" :x2="i*240/waveform.length+1" :y1="32-Math.max(.8,peak*30)" :y2="32+Math.max(.8,peak*30)" stroke="#ff985c" stroke-width="1.5"/></svg></section><p class="note">Puedes escuchar una mezcla aproximada en el visor; comprueba la sincronización y el nivel final al exportar.</p></div>
        <div v-if="duration>0" v-show="activeTool==='project'" class="tool-panel">        <section class="lab-panel">
          <h3>Velocidad y proyecto</h3>
          <q-select dark outlined v-model="speed" :options="speedOptions" emit-value map-options label="Velocidad de todo el montaje" :disable="working"/>
          <p>Duración estimada de salida: {{format(totalDuration)}}. La velocidad también afecta al audio original.</p>
          <div class="options"><q-btn outline color="deep-orange" icon="save" label="Guardar proyecto JSON" no-caps :disable="working" @click="saveProject"/><q-file dark outlined :model-value="null" label="Abrir proyecto JSON" accept=".json" :max-file-size="projectFileLimit" :disable="working" @update:model-value="openProject" @rejected="error='Proyecto inválido o demasiado grande.'"/></div>
          <section class="lab-panel"><h3>Respaldo en tu equipo</h3><p class="note">Conserva el original, los archivos adjuntos disponibles, el proyecto y la última exportación en una carpeta. No se sube nada a la nube.</p><q-btn unelevated color="deep-orange" icon="folder_copy" label="Crear respaldo completo" no-caps :disable="working||voiceActive||!source||!duration||!!editingClipId" @click="openBackup"/><q-btn outline color="deep-orange" icon="folder_open" label="Restaurar carpeta de respaldo" no-caps :disable="working||voiceActive||!longSupported" @click="restoreBackupFolder"/><p v-if="restoreFolderStatus" role="status" class="note">{{restoreFolderStatus}}</p></section><section class="lab-panel recovery-panel"><h3>Recuperación local</h3><q-toggle dark v-model="recoveryAuto" label="Guardar automáticamente esta edición" :disable="working||voiceActive||!recoveryStorageKey||!!editingClipId||!!videoLut"/><p class="note">Opcional. Guarda ajustes e imágenes de capas; no guarda el video, audio ni logotipo original. Hasta cinco sesiones o versiones por cuenta, con un límite compartido de 1,2 millones de caracteres. No se sincroniza.</p><q-input dark dense outlined v-model="recoveryLabel" maxlength="80" label="Nombre de versión (opcional)" :disable="working"/><q-btn outline color="deep-orange" no-caps icon="save" label="Guardar versión local" :disable="working||voiceActive||!recoveryStorageKey||!!editingClipId||!!videoLut" @click="saveRecoveryVersion"/><p v-if="recoveryStatus" role="status" class="note">{{recoveryStatus}}</p><div class="recovery-row" v-for="entry in recoveryEntries" :key="entry.id"><div><strong>{{entry.label|| (entry.kind==='auto'?'Sesión automática':'Versión guardada')}}</strong><small>{{entry.project.source.name}} · {{new Date(entry.savedAt).toLocaleString()}}</small><small>{{matchesRecovery(entry)?'Original disponible':'Selecciona el original correspondiente'}}</small></div><q-btn flat round dense color="deep-orange" icon="restore" aria-label="Restaurar versión" :disable="working||voiceActive||!matchesRecovery(entry)||!!editingClipId" @click="restoreRecovery(entry)"/><q-btn flat round dense icon="download" aria-label="Descargar versión JSON" :disable="working" @click="downloadRecovery(entry)"/><q-btn flat round dense color="negative" icon="delete_outline" aria-label="Eliminar versión" :disable="working" @click="deleteRecovery(entry)"/></div><p v-if="editingClipId" class="note">El montaje múltiple se guarda con su propio proyecto JSON. La recuperación local corresponde al editor de un solo original.</p></section><p class="note">El proyecto conserva los ajustes y las imágenes de capas, no el video ni el audio. Guarda las grabaciones de voz por separado antes de cerrar. Para abrirlo, selecciona primero el mismo video. Vuelve a adjuntar la música, la narración y el logotipo si los utilizaste.</p>
        </section>
<section class="lab-panel"><h3>Exportación</h3><q-select dark outlined v-model="height" :options="videoQualityOptions" emit-value map-options label="Resolución de salida" :disable="working"/><p class="note">360p, 480p, HD y Full HD hasta cinco minutos. En formato Original no se amplía la resolución de la fuente. 4K experimental: hasta 30 segundos, requiere un equipo capaz de codificar el formato. La exportación selecciona MP4 o WebM según el navegador. La exportación recodifica el video en tiempo real; mantén la pestaña visible. El original permanece intacto.</p><p v-if="!supported">Usa Chrome, Edge o Brave de escritorio actualizado.</p></section></div>
        <p v-if="!duration&&activeTool!=='media'" class="note">Carga primero un video desde Archivos.</p>
      </aside><div class="workspace-grip" role="separator" aria-label="Ajustar ancho de herramientas" aria-orientation="vertical" :aria-valuemin="240" :aria-valuemax="480" :aria-valuenow="inspectorWidth" tabindex="0" @pointerdown="startPanelResize" @pointermove="movePanelResize" @pointerup="endPanelResize" @pointercancel="endPanelResize" @keydown.left.prevent="adjustInspector(-20)" @keydown.right.prevent="adjustInspector(20)" @dblclick="resetWorkspace"><span/></div>
      <section class="monitor">
        <div class="monitor-head"><strong>Vista previa</strong><q-select dense outlined dark emit-value map-options v-model="previewQuality" :options="previewModes" aria-label="Calidad de vista previa" class="preview-quality" :disable="working"/><q-btn-toggle dense unelevated no-caps color="grey-9" toggle-color="deep-orange" v-model="showOriginal" :options="[{label:'Original',value:true},{label:'Editado',value:false}]"/></div>
        <div class="monitor-stage">
          <video v-if="url" ref="preview" :src="url" class="source-video" playsinline preload="auto" @loadedmetadata="metadata" @loadeddata="renderMonitor" @seeked="renderMonitor" @timeupdate="updateTime" @play="playing=true" @pause="playing=false" @ended="playing=false" @error="error='No se pudo abrir el video. Prueba otro archivo.'"/>
          <canvas v-show="duration>0" ref="monitorCanvas" :class="{draggable:!showOriginal&&!working&&(activeTool==='layers'||activeTool==='effects'||!!anchorMode)}" aria-label="Vista previa del video editado" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerEnd" @pointercancel="pointerEnd" @lostpointercapture="pointerEnd"/>
          <div v-if="!duration" class="empty-monitor"><q-icon name="movie_creation" size="48px"/><h3>Haz algo que valga la pena ver.</h3><p>Importa tu video, prueba un estilo y empieza a contar tu historia.</p><q-btn unelevated color="deep-orange" label="Importar video" icon="add" no-caps :disable="working" @click="openVideoPicker"/></div>
        </div>
        <div v-if="duration" class="monitor-controls"><q-btn flat round :icon="playing?'pause':'play_arrow'" :aria-label="playing?'Pausar':'Reproducir'" :disable="working" @click="togglePlayback"/><span>{{format(current)}} / {{format(duration)}}</span><q-slider dark :model-value="current" :min="0" :max="duration" :step=".01" color="deep-orange" :disable="working" @update:model-value="seekSource"/><q-btn flat round icon="photo_camera" aria-label="Guardar fotograma PNG" title="Guardar fotograma PNG" :disable="working||voiceActive" @click="captureEditedFrame"/><q-btn flat round icon="fullscreen" aria-label="Ampliar monitor" @click="fullscreenMonitor"/></div>
        <div class="monitor-footer"><span>{{showOriginal?'Original sin efectos':'Vista previa visual en directo'}}</span><span v-if="duration">{{formatMode==='original'?'Original':formatMode==='wide'?'16:9':formatMode==='vertical'?'9:16':'1:1'}} · {{height}}p</span></div>
        <p v-if="duration" class="note monitor-note">El visor permite revisar el fragmento actual. La mezcla en directo es aproximada; revisa el montaje completo exportado.</p>
      </section>
    </div>
    <section v-if="duration>0" class="timeline-dock adjustable-dock" :style="{'--dock-height':dockHeight+'px'}"><div class="dock-grip" role="separator" aria-label="Ajustar altura de línea de tiempo" aria-orientation="horizontal" :aria-valuemin="130" :aria-valuemax="360" :aria-valuenow="dockHeight" tabindex="0" @pointerdown="startDockResize" @pointermove="movePanelResize" @pointerup="endPanelResize" @pointercancel="endPanelResize" @keydown.up.prevent="adjustDock(20)" @keydown.down.prevent="adjustDock(-20)" @dblclick="resetWorkspace"><span/></div>
      <div class="dock-top"><strong>Línea de tiempo</strong><span class="timeline-readout">{{format(current)}} <small>/ {{format(duration)}}</small></span><div class="timeline-zoom"><q-btn flat round dense icon="remove" aria-label="Reducir línea de tiempo" :disable="timelineZoom<=1" @click="timelineZoom=Math.max(1,timelineZoom-.5)"/><span>{{Math.round(timelineZoom*100)}}%</span><q-btn flat round dense icon="add" aria-label="Ampliar línea de tiempo" :disable="timelineZoom>=4" @click="timelineZoom=Math.min(4,timelineZoom+.5)"/></div><div class="options"><q-btn flat dense color="deep-orange" icon="content_cut" label="Recorte" no-caps @click="activeTool='trim';if(mobileView==='preview')mobileView='tools'"/><q-btn flat dense icon="add" label="Añadir selección" no-caps :disable="working||clips.length>=12||end-start<.5||queuedDuration+end-start>300" @click="addClip"/><q-btn flat dense icon="call_split" label="Dividir" no-caps :disable="working||current-start<.5||end-current<.5||clips.length>10||queuedDuration+end-start>300" @click="splitClip"/></div></div>
      <div class="dock-scroll"><div :style="{width:(timelineZoom*100)+'%'}">        <div class="timeline-head"><strong>Fragmento seleccionado</strong><span>{{format(end-start)}} de {{format(duration)}}</span></div>
        <div class="timeline touch-scrub" role="slider" tabindex="0" aria-label="Posición del video original" :aria-valuemin="0" :aria-valuemax="duration" :aria-valuenow="current" :aria-valuetext="format(current)" :aria-disabled="working||voiceActive" @click="seekTimeline" @pointerdown="startTimelineScrub" @pointermove="moveTimelineScrub" @pointerup="endTimelineScrub" @pointercancel="endTimelineScrub" @lostpointercapture="endTimelineScrub" @keydown.left.prevent.stop="stepTimeline(-1,$event)" @keydown.right.prevent.stop="stepTimeline(1,$event)"><div class="selected" :style="{left:(start/duration*100)+'%',width:((end-start)/duration*100)+'%'}"/><div class="cursor" :style="{left:(current/duration*100)+'%'}"/></div>
        <q-range dark color="deep-orange" :model-value="{min:start,max:end}" :min="0" :max="duration" :step=".1" :disable="working" @update:model-value="changeRange"/>
          <div class="track-board" v-if="totalDuration>0">
            <div class="timeline-head"><strong>Vista de pistas</strong><span>{{format(totalDuration)}}</span></div>
            <div class="track"><span>Video</span><div class="track-lane video-lane"><button v-for="(block,i) in trackClips" :key="i" type="button" class="track-video" :class="{'clip-dragging':draggedClip===i,'clip-drop-target':dropClip===i&&draggedClip!==i,'clip-active':selectedFragmentIndex===i}" :style="{flex:block.length}" :title="'Fragmento '+(i+1)+' · '+format(block.length)+(clips.length>1?' · Arrastra para mover o usa Alt + flechas':'')" :aria-label="'Fragmento '+(i+1)+', '+format(block.length)+(clips.length>1?', Alt más flechas para reordenar':'')" :draggable="!working&&!voiceActive&&clips.length>1" :disabled="working" @click="selectTimelineFragment(i)" @dragstart="startClipDrag($event,i)" @dragover="overClipDrag($event,i)" @dragleave="leaveClipDrag(i)" @drop="dropClipDrag($event,i)" @dragend="clearClipDrag" @keydown.alt.left.prevent="reorderTimelineClip(i,i-1)" @keydown.alt.right.prevent="reorderTimelineClip(i,i+1)"><span class="clip-filmstrip" aria-hidden="true"><img v-for="time in framePlan[i]||[]" :key="time" v-show="frameImages[time]" :src="frameImages[time]||undefined" alt=""/></span><span class="clip-meta"><span class="clip-number">{{i+1}}</span><span class="clip-length">{{format(block.length)}}</span></span></button></div></div>
            <div class="track"><span>Audio original</span><div class="track-lane"><div v-if="!silent" class="track-audio wave-track" :style="{width:'100%'}"><svg v-if="originalTimelineWave.length" viewBox="0 0 240 20" preserveAspectRatio="none" aria-label="Onda de audio original"><line v-for="(peak,i) in originalTimelineWave" :key="i" :x1="i*2+1" :x2="i*2+1" :y1="10-Math.max(.3,peak*9)" :y2="10+Math.max(.3,peak*9)" stroke="#8de1c8" stroke-width="1"/></svg><span v-else>Audio · {{Math.round(volume*100)}}%</span></div></div></div>
            <div class="track"><span>Música</span><div class="track-lane"><div v-if="musicFile" class="track-music wave-track" :style="{width:'100%'}"><svg v-if="extraTimelineWave.length" viewBox="0 0 240 20" preserveAspectRatio="none" aria-label="Onda de pista adicional"><line v-for="(peak,i) in extraTimelineWave" :key="i" :x1="i*2+1" :x2="i*2+1" :y1="10-Math.max(.3,peak*9)" :y2="10+Math.max(.3,peak*9)" stroke="#b7cbff" stroke-width="1"/></svg><span v-else>{{musicLoop?'Música':'Audio adicional'}} · {{Math.round(musicVolume*100)}}%</span></div></div></div>
            <div class="track"><span>Narración</span><div class="track-lane"><button v-if="voiceFile&&voiceOffset<totalDuration" type="button" class="track-overlay voice-track" :style="{left:(voiceOffset/totalDuration*100)+'%',width:(Math.min(voiceDuration||totalDuration-voiceOffset,totalDuration-voiceOffset)/totalDuration*100)+'%'}" :disabled="working" @click="activeTool='audio';seekOutput(voiceOffset)">Voz · {{Math.round(voiceVolume*100)}}%</button></div></div>
            <div v-for="(cue,i) in soundCues" :key="cue.id" class="track"><span :title="soundInfo(cue.asset)?.label">Efecto {{i+1}}</span><div class="track-lane"><button v-if="cue.start<totalDuration" type="button" class="track-overlay sound-cue-block" :class="{selected:selectedSoundCue===cue.id}" :style="{left:(cue.start/totalDuration*100)+'%',width:(Math.min(soundInfo(cue.asset)?.duration||0,totalDuration-cue.start)/totalDuration*100)+'%'}" :title="soundInfo(cue.asset)?.label+' · '+format(cue.start)" :disabled="working" @click="jumpSoundCue(cue)">{{soundInfo(cue.asset)?.label}}</button></div></div>
            <div v-if="sceneKeys.length" class="track"><span>Cámara / color</span><div class="track-lane"><div class="track-scene"></div><button v-for="key in sceneKeys.filter(k=>k.time<=totalDuration)" :key="key.time" class="scene-marker" :style="{left:(key.time/totalDuration*100)+'%'}" :disabled="working" :title="'Fotograma '+format(key.time)" @click="activeTool='motion';chooseScene(key.time)">◆</button></div></div><div class="track"><span>Textos</span><div class="track-lane"><div v-if="overlayTitle||logoFile" class="track-text" :style="{width:'100%'}">{{overlayTitle?'Título':''}}{{overlayTitle&&logoFile?' + ':''}}{{logoFile?'Marca':''}}</div></div></div>
            <div v-for="(layer,i) in layers" :key="layer.id" class="track"><span :title="layer.name">Capa {{i+1}}</span><div class="track-lane"><button v-if="layer.start<totalDuration" class="track-overlay" :class="{selected:selectedLayerId===layer.id}" :style="{left:(layer.start/totalDuration*100)+'%',width:((Math.min(layer.end,totalDuration)-layer.start)/totalDuration*100)+'%'}" :title="layer.name" :disabled="working" @click="selectLayer(layer.id);seekLayer(layer)">{{layer.name}}</button><span v-for="key in (layer.keyframes||[]).filter(k=>k.time<=totalDuration)" :key="key.time" class="track-key" :style="{left:(key.time/totalDuration*100)+'%'}" :title="'Fotograma '+format(key.time)">◆</span></div></div>
            <div v-if="effects.pip.enabled" class="track"><span>Video 2</span><div class="track-lane"><button v-if="effects.pip.start<totalDuration" class="track-overlay" :style="{left:(effects.pip.start/totalDuration*100)+'%',width:(Math.max(0,Math.min(effects.pip.end,effects.pip.start+(secondaryDuration||300),totalDuration)-effects.pip.start)/totalDuration*100)+'%',background:'#496693'}" :disabled="working" @click="activeTool='effects';seekOutput(effects.pip.start+.03)">{{secondaryName||'Video superpuesto'}}</button></div></div>
            <div v-if="effects.blur.enabled" class="track"><span>Desenfoque</span><div class="track-lane"><button v-if="effects.blur.start<totalDuration" class="track-overlay" :style="{left:(effects.blur.start/totalDuration*100)+'%',width:(Math.max(0,Math.min(effects.blur.end,totalDuration)-effects.blur.start)/totalDuration*100)+'%',background:'#575a68'}" :disabled="working" @click="activeTool='effects';seekOutput(effects.blur.start+.03)">Zona</button></div></div>
            <div class="track"><span>Subtítulos</span><div class="track-lane caption-lane"><div v-for="(cue,i) in trackCues" :key="i" class="track-caption" :style="{left:(cue.start/totalDuration*100)+'%',width:((cue.end-cue.start)/totalDuration*100)+'%'}" :title="cue.text">{{i+1}}</div><div v-if="!captions&&subtitle" class="track-caption" style="width:100%">Fijo</div></div></div>
            <p v-if="thumbnailStatus" class="timeline-tip" role="status">{{thumbnailStatus}}</p><p v-if="clips.length>1" class="timeline-tip"><q-icon name="drag_indicator"/> Arrastra los fragmentos de video para cambiar el orden. También puedes usar Alt + flechas o los botones del panel Recortar. Los textos y efectos conservan sus tiempos de salida; revísalos después.</p><p v-if="clipMoveNotice" class="timeline-tip" role="status">{{clipMoveNotice}}</p><p class="note">Edita los ajustes de las demás pistas en sus controles correspondientes.</p>
          </div>
</div>
      </div>
    </section>
    <div v-if="working||result" class="export-tray">      <div v-if="working" class="progress"><q-linear-progress :value="progress" color="deep-orange" :indeterminate="stage==='Descargando original'"/><div class="progress-label"><span>{{stage}} · {{Math.round(progress*100)}}%</span><q-btn flat color="deep-orange" label="Cancelar" no-caps @click="cancel"/></div></div>
      <div v-if="result" class="result"><div class="timeline-head"><h3>{{resultStale?'Última exportación · versión anterior':'Resultado de la edición'}}</h3><q-btn flat round dense icon="close" aria-label="Cerrar resultado" @click="closeResult"/></div><video :src="resultUrl" controls playsinline preload="metadata"/><p>{{result.type}} · {{(result.size/1048576).toFixed(2)}} MiB. Revisa la reproducción y el audio antes de guardar.</p><div class="options"><q-btn outline color="deep-orange" icon="download" label="Descargar video editado" no-caps :disable="working" @click="download"/><q-btn flat color="grey-4" icon="save" label="Guardar proyecto JSON" no-caps :disable="working||!duration" @click="saveProject"/><q-btn flat color="deep-orange" icon="folder_copy" label="Respaldar archivos y proyecto" no-caps :disable="working||voiceActive||!duration||!!editingClipId" @click="openBackup"/><q-btn v-if="editingClipId" unelevated color="deep-orange" icon="check" label="Aplicar y volver al montaje" no-caps :disable="working||resultStale" @click="applyClipResult"/><q-btn unelevated color="deep-orange" icon="save" label="Usar como nuevo borrador" no-caps :disable="working||resultStale||result.size>maxBytes" @click="useResult"/></div><p class="note"><strong>Importante:</strong> descarga el video editado y verifica que se guardó correctamente antes de cerrar. El proyecto JSON conserva ajustes, no los videos ni el audio. <span v-if="downloadRequested">Descarga solicitada; revisa tu carpeta de descargas.</span><span v-if="resultStale"> Esta copia corresponde a una edición anterior; exporta de nuevo para aplicar los cambios.</span><span v-if="result.size>maxBytes"> Esta copia supera el límite del servidor ({{(maxBytes/1048576).toFixed(1)}} MiB). Descárgala localmente.</span><span v-else> Guardar borrador requiere confirmar la subida en el formulario.</span></p></div>
</div>
    <q-dialog v-model="brandOpen" persistent><NexoraBrandKit v-if="brandOpen" :active-id="activeBrand?.id" @activate="activateBrand" @remove="removeBrand" @close="brandOpen=false"/></q-dialog>
    <q-dialog v-model="thumbnailOpen" @hide="thumbnailFrame=null"><NexoraThumbnailStudio v-if="thumbnailOpen" :frame="thumbnailFrame" :brand-kit="activeBrand" @close="thumbnailOpen=false"/></q-dialog>
    <q-dialog v-model="backupOpen" persistent><q-card dark class="long-export-dialog"><q-card-section><div class="timeline-head"><div><small class="eyebrow">NEXORA / RESPALDO LOCAL</small><h3>Conserva tu trabajo</h3></div><q-btn flat round icon="close" aria-label="Cerrar respaldo" :disable="backupRunning" @click="backupOpen=false"/></div><p>Se copiarán los archivos disponibles del editor de un solo original. No se incluyen los montajes múltiples ni las partes guardadas por separado. Se necesita espacio libre en el disco de destino.</p><div v-if="backupPlan" class="long-saved"><strong>{{(backupPlan.bytes/1048576).toFixed(1)}} MiB de archivos multimedia</strong><small v-for="entry in backupPlan.entries" :key="entry.role">{{entry.role}} · {{entry.name}}</small><small>proyecto.json · LEEME.txt</small></div><p v-if="backupPlan?.missing.length" class="note">Faltan adjuntos: {{backupPlan.missing.join(', ')}}. Vuelve a adjuntarlos antes de respaldar.</p><p v-if="resultStale" class="note">La exportación corresponde a una versión anterior. No se generará un video nuevo al respaldar.</p><p v-if="!result" class="note">Aún no hay video exportado. Exporta y descarga la versión final por separado.</p><p v-if="!longSupported" class="note">Seleccionar carpetas requiere un navegador compatible como Chrome o Edge de escritorio. Puedes guardar el JSON y descargar los medios por separado.</p><q-linear-progress v-if="backupRunning" :value="progress" color="deep-orange"/><p v-if="backupStatus" role="status">{{backupStatus}}</p><div v-if="backupSaved.length" class="long-saved"><strong>{{backupFolder}}</strong><small v-for="name in backupSaved" :key="name"><q-icon name="check_circle" color="positive"/> {{name}}</small></div></q-card-section><q-card-actions align="right"><q-btn v-if="backupRunning" flat color="negative" label="Cancelar" no-caps @click="cancel"/><q-btn v-else flat label="Cerrar" no-caps @click="backupOpen=false"/><q-btn unelevated color="deep-orange" icon="folder_open" label="Elegir carpeta y respaldar" no-caps :disable="working||voiceActive||!backupPlan||!longSupported" @click="runBackup"/></q-card-actions></q-card></q-dialog>
    <q-dialog v-model="longExportOpen" persistent><q-card dark class="long-export-dialog"><q-card-section><div class="timeline-head"><div><small class="eyebrow">NEXORA / EXPORTACIÓN LOCAL</small><h3>Exportar video largo</h3></div><q-btn flat round icon="close" aria-label="Cerrar exportación por partes" :disable="longRunning" @click="longExportOpen=false"/></div><p>Guarda hasta {{longExportLimit/60}} minutos de salida directamente en una carpeta de tu equipo, sin subir archivos. Elige un solo video o archivos independientes.</p><q-banner dense class="long-export-banner">La exportación básica utiliza el recorte y los ajustes de imagen y audio original. El modo creativo añade títulos, capas, logotipo, subtítulos, animación de cámara, música y narración. Ambos trabajan con un solo original; el modo creativo no admite secuencias, segundo video ni efectos de sonido temporizados.</q-banner><p v-if="!longSupported" class="note">Necesitas un navegador de escritorio compatible con seleccionar carpetas, como Chrome o Edge, en una conexión segura.</p><q-btn-toggle v-model="longMode" :options="[{label:'Un archivo básico',value:'single'},{label:'Creativo (experimental)',value:'creative'},{label:'Por partes',value:'parts'}]" no-caps unelevated toggle-color="deep-orange" :disable="longRunning"/><p v-if="longMode!=='parts'" class="note">Escritura progresiva en disco. El formato MP4 o WebM depende del navegador. Las capas y fotogramas clave conservan sus límites actuales de 5 minutos; no se alargan automáticamente. Si el disco no puede mantener el ritmo, utiliza la opción por partes.</p><q-select v-if="longMode==='parts'" dark outlined dense v-model="longPartSeconds" :options="longPartChoices.map(n=>({label:(n/60)+' min como máximo',value:n}))" emit-value map-options label="Tamaño máximo de cada parte" :disable="longRunning"/><div v-if="longPlan" class="long-summary"><strong>{{longMode!=='parts'?1:longPlan.parts.length}} archivos</strong><span>{{format(longPlan.total)}} de salida · Origen {{format(start)}} – {{format(end)}}</span></div><p v-else class="note">Selecciona un intervalo de salida entre 0,5 segundos y 30 minutos.</p><p class="note">Mantén la pestaña visible y el equipo encendido. En modo por partes, cada archivo es independiente y no se une automáticamente. Verifica que tienes espacio libre suficiente.</p><q-linear-progress v-if="longRunning" :value="progress" color="deep-orange"/><p v-if="longStatus" role="status">{{longStatus}}</p><div v-if="longSaved.length" class="long-saved"><strong>Carpeta: {{longFolder}}</strong><small v-for="name in longSaved" :key="name"><q-icon name="check_circle" color="positive"/> {{name}} · tamaño comprobado</small><small v-for="entry in longVerified" :key="entry.name" :class="{'text-orange-4':entry.inspection.status!=='metadata-ok'}">{{entry.name}} · {{entry.inspection.status==='metadata-ok'?'Primer fotograma y duración comprobados':entry.inspection.status==='duration-mismatch'?'Duración diferente: revisar':entry.inspection.status==='duration-unknown'?'Primer fotograma disponible; duración no confirmada':'Reproducción no verificada'}}</small><small v-if="longReceipt"><q-icon name="description"/> {{longReceipt}} · registro de exportación</small><p class="note">La comprobación inicial no verifica todos los fotogramas ni el sonido. Reproduce el resultado completo antes de borrar tus originales.</p></div></q-card-section><q-card-actions align="right"><q-btn v-if="longRunning" flat color="negative" label="Cancelar" no-caps @click="cancel"/><q-btn v-else flat label="Cerrar" no-caps @click="longExportOpen=false"/><q-btn unelevated color="deep-orange" icon="folder_open" label="Elegir carpeta y exportar" no-caps :disable="working||voiceActive||!longSupported||!longPlan||!supported" @click="runLongExport"/></q-card-actions></q-card></q-dialog>
    <SensacionesMontage v-if="montageInitialized" v-show="montageOpen" ref="montageRef" :active="montageOpen" :initial-file="montageInitialFile" :max-bytes="maxBytes" @session="updateMontageCount" @close="montageOpen=false" @edit="editMontage" @edit-clip="editSelectedClip" @result="saveMontageResult"/>
  </q-card>
</template>
<script setup>
import {ref,shallowRef,computed,onMounted,onBeforeUnmount,watch,nextTick} from 'vue'
import {prepareVideoLut,readVideoLutProject,videoLutTextLimit} from '../services/nexoraCubeLut'
import {releaseGpuCubeLut} from '../services/nexoraGpuCubeLut'
import {timelineFrames,captureTimelineFrames,editTimelineFragment} from '../services/nexoraTimeline'
import SensacionesMontage from './SensacionesMontage.vue'
import NexoraFilterLibrary from './NexoraFilterLibrary.vue'
import NexoraVisualEffects from './NexoraVisualEffects.vue'
import {recoveryKey,recoveryLimit,readRecoveryEntries,storeRecoveryEntry,sameRecoverySource} from '../services/nexoraRecovery'
import {useProductionFavorites,browseProductionPresets} from '../services/nexoraProductionFavorites'
import {workspaceTool,workspaceTools} from '../services/nexoraWorkspace'
import NexoraThumbnailStudio from './NexoraThumbnailStudio.vue'
import NexoraBrandKit from './NexoraBrandKit.vue'
import {brandTextLayers,brandLogoFile} from '../services/nexoraBrandKit'
import NexoraSoundLibrary from './NexoraSoundLibrary.vue'
import {localNarrationVoices,narrationSettings,narrationScript,previewNarration} from '../services/nexoraNarration'
import {captionAvailability,installCaptionLanguage,recognizeLocalCaption} from '../services/nexoraLocalCaptions'
import {readWaveform,recordVoice,sequenceWaveform,additionalWaveform,createPreviewEqualizer,readSilenceEnvelope,silencePlan} from '../services/sensacionesAudio'
import {drawComposition,outputSize,hitLayer,drawLayerSelection,layerActive,syncSecondary} from '../services/sensacionesComposition'
import {mediaUrl} from '../services/sensacionesMedia'
import {soundAssets,mixSoundCues} from '../services/nexoraAssets'
import {allGraphicAssets,graphicCategories,graphicPreview,graphicExportCanvas} from '../services/nexoraGraphics'
import {useStickerFavorites,browseStickers} from '../services/nexoraStickerFavorites'
import {createPreviewTrack,previewOutputTime} from '../services/nexoraAudioPreview'
import {previewModes,previewDimensions,createPreviewLoop} from '../services/nexoraPreviewQuality'
import {canTrim,renderTrim,trimMime,renderLongToDisk} from '../services/sensacionesTrim'
import {localBackupPlan,saveLocalBackup,readLocalBackup} from '../services/nexoraLocalBackup'
import {longExportLimit,longPartChoices,longExportPlan,writeLongPart,verifyLongFile,inspectLongVideo,writeLongReceipt,validateLongCreative} from '../services/nexoraLongExport'
import {textDesigns,strongCameraModes,strongCameraKeys,localVideoLimit,localExportLimit,speedValues,parseSrt,projectSettings,cleanLayers,projectFileLimit,layerTransform,animatedLayer,snapPosition,cleanEffects,sceneFields,scenePose,cleanSceneKeys,sceneAt,lookPresets,introPresets,introLayers,transitionOptions,creativeFilters,transitionAt,editorHistoryPush,cleanOrientation,orientationDimensions,cleanEqualizer,eqBands,eqPresets,cleanClipLook,productionCategories,findProductionPresets,productionTemplate,personalProductionLimit,cleanPersonalProduction,cleanPersonalProductions,personalProductionTemplate,quickClipPlan,quickClipLengths,timedTranscript,serializeSrt,moveMontage,cleanSoundCues,soundCueLimit,videoQualityOptions} from '../services/sensacionesProject'
const props=defineProps({item:Object,initialFile:Object,initialTool:{type:String,default:'media'},userId:[String,Number],maxBytes:{type:Number,default:262144000}})
const emit=defineEmits(['close','result'])
const supported=canTrim(),montageOpen=ref(false),montageInitialized=ref(false),montageRef=ref(null),montageCount=ref(0),montageInitialFile=ref(null),editingClipId=ref(null)
let pendingClipRange=null,pendingWorkspaceTool=workspaceTool(props.initialTool)
function openMontage(){if(working.value||voiceActive.value)return;stopNarration();stopSelection();secondaryNode?.pause();if(!montageInitialized.value){montageInitialFile.value=source.value;montageInitialized.value=true}montageOpen.value=true}
function updateMontageCount(n){montageCount.value=n;if(editingClipId.value&&!montageRef.value?.hasClip(editingClipId.value))editingClipId.value=null}
function editMontage(file){if(!file||working.value)return;if(source.value&&!window.confirm('¿Usar el montaje generado como nuevo video de origen? Se reemplazarán el origen, los recortes y los efectos de sonido actuales; los demás ajustes se conservarán. La secuencia seguirá disponible.'))return;montageOpen.value=false;selectLocal(file)}
async function editSelectedClip(clip){
  if(!clip?.file||working.value)return
  if(editingClipId.value===clip.id&&source.value===clip.file&&duration.value){montageOpen.value=false;activeTool.value='color';return}
  if(source.value&&!window.confirm('¿Editar este clip? Se cargarán su recorte, capas, cámara animada, velocidad, volumen y correcciones visuales guardadas. Se restablecerán las herramientas avanzadas que no se guardan por clip (SRT, música, narración, efectos de sonido, logotipo, ecualizador y composición). Tu montaje y originales no se modificarán.'))return
  montageOpen.value=false;working.value=true;stage.value='Preparando capas del clip';progress.value=0
  const restored=new Map();let adopted=false
  try{const look=cleanClipLook(clip.look||{});for(const layer of look.layers)if(layer.type==='image')restored.set(layer.id,await decodeLayer(layer.data));if(disposed)return
    selectLocal(clip.file);editingClipId.value=clip.id;pendingClipRange={start:clip.start,end:clip.end};restoreClipLook(look);speed.value=clip.speed||1;volume.value=clip.volume??1;silent.value=false;captions.value='';musicFile.value=null;musicVolume.value=.25;musicLoop.value=true;voiceFile.value=null;voiceVolume.value=.8;voiceOffset.value=0;logoFile.value=null;logoOpacity.value=.8;equalizer.value=cleanEqualizer();releaseSecondary();secondaryName.value='';effects.value=cleanEffects();transition.value='cut'
    clearLayers();for(const [id,bitmap] of restored)layerImages.set(id,bitmap);layers.value=look.layers;adopted=true
    if(duration.value>0&&source.value===clip.file){applyPendingRange();activeTool.value='color'}
  }catch(e){if(!disposed){error.value=e.message||'No se pudieron abrir las capas del clip.';montageOpen.value=false}}finally{if(!adopted)for(const bitmap of restored.values())bitmap.close();working.value=false}
}
function restoreClipLook(raw){
 const look=cleanClipLook(raw||{})
 for(const key of ['cameraZoom','cameraX','cameraY','brightness','contrast','saturation','hue','orientation','fit','filter','filterIntensity','visualEffects'])projectRefs[key].value=look[key]
 sceneKeys.value=look.sceneKeys;sceneSelected.value=null;overlayTitle.value=look.title;subtitle.value=look.subtitle;titleAnimation.value=look.titleAnimation;for(const key of ['titleX','titleY','titleSize','captionX','captionY','captionSize'])projectRefs[key].value=look[key];showOriginal.value=false
}
function applyVisualSettings(){
 if(!editingClipId.value||working.value||voiceActive.value||!duration.value)return
 if(videoLut.value){error.value='Para conservar el LUT en un clip del montaje, utiliza Exportar y aplicar.';return}
 if(!window.confirm('¿Guardar el recorte, títulos, capas, stickers, cámara animada, velocidad, volumen y corrección visual? Los fragmentos adicionales, SRT, ecualizador, música, narración, efectos de sonido y composición avanzada requieren Exportar y aplicar.'))return
 const look=cleanClipLook({...baseScene(),orientation:orientation.value,fit:fit.value,filter:filter.value,filterIntensity:filterIntensity.value,visualEffects:visualEffects.value,title:overlayTitle.value,subtitle:subtitle.value,titleAnimation:titleAnimation.value,titleX:titleX.value,titleY:titleY.value,titleSize:titleSize.value,captionX:captionX.value,captionY:captionY.value,captionSize:captionSize.value,layers:layers.value,sceneKeys:sceneKeys.value})
 try{if(!montageRef.value?.applyClipLook(editingClipId.value,look,{start:start.value,end:end.value},{speed:speed.value,volume:silent.value?0:volume.value}))throw new Error('El clip ya no está disponible.')}catch(e){error.value=e.message;return}
 stopSelection();secondaryNode?.pause();editingClipId.value=null;montageOpen.value=true
}
function applyPendingRange(){if(!pendingClipRange||!duration.value)return;const range=pendingClipRange;pendingClipRange=null;start.value=Math.max(0,Math.min(duration.value-.5,range.start));end.value=Math.min(duration.value,Math.max(start.value+.5,range.end));nextTick(()=>seekSource(start.value))}
async function applyClipResult(){if(!result.value||resultStale.value||!editingClipId.value||working.value)return;const id=editingClipId.value,file=result.value;if(!window.confirm('¿Sustituir este clip en la secuencia por la copia editada? Puedes deshacer el cambio desde Montaje.'))return;working.value=true;stage.value='Aplicando clip';progress.value=0;try{await montageRef.value.replaceClip(id,file);editingClipId.value=null;clearResult();montageOpen.value=true}catch(e){error.value=e.message||'No se pudo aplicar el clip.'}finally{working.value=false}}
function saveMontageResult(file){if(!file||working.value)return;if(file.size>props.maxBytes){error.value='Este montaje supera el límite de publicación. Descarga la copia local.';return}emit('result',file)}
const videoFilePicker=ref(null),localFile=ref(null),source=ref(null),url=ref(''),preview=ref(null),duration=ref(0),start=ref(0),end=ref(0),current=ref(0),height=ref(720),silent=ref(false),volume=ref(1)
const restoreFolderStatus=ref('')
const backupOpen=ref(false),backupRunning=ref(false),backupFolder=ref(''),backupSaved=ref([]),backupStatus=ref('')
const longMode=ref('parts')
const longExportOpen=ref(false),longPartSeconds=ref(180),longSaved=ref([]),longFolder=ref(''),longStatus=ref(''),longRunning=ref(false),longVerified=ref([]),longReceipt=ref('')
const longSupported=typeof window!=='undefined'&&typeof window.showDirectoryPicker==='function'
const working=ref(false),progress=ref(0),stage=ref(''),error=ref(''),result=ref(null),resultUrl=ref(''),resultStale=ref(false),downloadRequested=ref(false)
const workspaceEntryHint=computed(()=>pendingWorkspaceTool!=='media'&&!duration.value?'Selecciona un video original para abrir '+(workspaceTools.find(t=>t.id===pendingWorkspaceTool)?.label||'la herramienta')+(pendingWorkspaceTool==='project'?'. Después adjunta el proyecto JSON.':'.'):'')
const previewQuality=ref((navigator.deviceMemory||8)<=4?'light':'balanced')
const inspector=ref(null),activeTool=ref('media'),showOriginal=ref(false),monitorCanvas=ref(null),playing=ref(false),hue=ref(0)
const mobileActionsOpen=ref(false)
const mobileView=ref('balanced'),mobileViews=[{id:'balanced',label:'Montaje',icon:'view_agenda'},{id:'preview',label:'Ver',icon:'play_circle'},{id:'tools',label:'Ajustes',icon:'tune'}]
const toolGroups=[
 {label:'EMPEZAR',items:[{id:'media',label:'Medios',icon:'folder_open'},{id:'templates',label:'Plantillas',icon:'dashboard_customize'},{id:'trim',label:'Recortar',icon:'content_cut'}]},
 {label:'DAR ESTILO',items:[{id:'color',label:'Filtros y color',icon:'palette'},{id:'effects',label:'Efectos',icon:'auto_fix_high'},{id:'motion',label:'Movimiento',icon:'motion_photos_on'},{id:'text',label:'Texto',icon:'title'},{id:'layers',label:'Capas',icon:'layers'}]},
 {label:'TERMINAR',items:[{id:'audio',label:'Audio y sonidos',icon:'graphic_eq'},{id:'project',label:'Proyecto',icon:'settings'}]}
]
const clips=ref([]),transition=ref('cut'),formatMode=ref('original'),fit=ref('contain'),filter=ref('normal'),filterIntensity=ref(100),visualEffects=ref([]),brightness=ref(1),contrast=ref(1),saturation=ref(1)
const videoLut=shallowRef(null),lutIntensity=ref(100),lutBusy=ref(false)
const videoColorLab=computed(()=>videoLut.value?{lut:videoLut.value.lut,intensity:lutIntensity.value/100}:null)
function clearVideoLut(){videoLut.value=null;lutIntensity.value=100}
function adoptVideoLut(profile){clearVideoLut();if(profile){pauseRecovery();videoLut.value=profile;lutIntensity.value=profile.intensity;showOriginal.value=false}}
async function importVideoLut(file){
 if(!file||!source.value||working.value||lutBusy.value)return
 const originalSource=source.value;lutBusy.value=true;error.value='';stopSelection()
 try{if(!file.size||file.size>videoLutTextLimit)throw Error('Selecciona un LUT .cube de hasta 8 MiB.')
 const profile=prepareVideoLut({name:file.name,text:await file.text(),intensity:100})
 if(disposed||source.value!==originalSource||working.value)return
 adoptVideoLut(profile)
 }catch(e){if(!disposed)error.value=e.message||'No se pudo importar el LUT.'}finally{lutBusy.value=false}
}
const cameraZoom=ref(1),cameraX=ref(0),cameraY=ref(0),orientation=ref(cleanOrientation()),equalizer=ref(cleanEqualizer())
function rotateVideo(delta){orientation.value={...orientation.value,rotation:(orientation.value.rotation+delta+360)%360};showOriginal.value=false}
const sceneKeys=ref([]),sceneSelected=ref(null)
const selectedScene=computed(()=>sceneKeys.value.find(k=>k.time===sceneSelected.value))
function baseScene(){return {cameraZoom:cameraZoom.value,cameraX:cameraX.value,cameraY:cameraY.value,brightness:brightness.value,contrast:contrast.value,saturation:saturation.value,hue:hue.value}}
function addSceneKey(){
  if(working.value||!duration.value||outputClock.value>300||outputClock.value>totalDuration.value+.01)return
  stopSelection();showOriginal.value=false
  const time=Math.round(Math.min(300,totalDuration.value,Math.max(0,outputClock.value))*1000)/1000
  const existing=sceneKeys.value.find(k=>k.time===time)
  if(existing){sceneSelected.value=time;return}
  if(sceneKeys.value.length>=24)return
  const pose=sceneAt(sceneKeys.value,time,baseScene())
  const next=[...sceneKeys.value,{time,...pose}]
  if(next.length===1&&time>0)next.push({time:0,...baseScene()})
  sceneKeys.value=cleanSceneKeys(next,baseScene());sceneSelected.value=time
}
function chooseScene(time){if(working.value)return;stopSelection();sceneSelected.value=time;showOriginal.value=false;seekOutput(time)}
function updateScene(key,value){
  if(working.value||!selectedScene.value)return
  selectedScene.value[key]=value;showOriginal.value=false;seekOutput(selectedScene.value.time);nextTick(renderMonitor)
}
function removeScene(){if(working.value||sceneSelected.value===null)return;sceneKeys.value=sceneKeys.value.filter(k=>k.time!==sceneSelected.value);sceneSelected.value=null}
function clearScene(){if(working.value)return;sceneKeys.value=[];sceneSelected.value=null}
const cameraIntensity=ref(1)
function cameraPreset(kind){
 if(working.value||totalDuration.value<.5||totalDuration.value>300)return
 if(sceneKeys.value.length&&!window.confirm('¿Reemplazar la animación de cámara y color actual?'))return
 flushEditHistory();stopSelection();sceneKeys.value=strongCameraKeys(kind,totalDuration.value,baseScene(),cameraIntensity.value);chooseScene(0);flushEditHistory()
}
function applyLook(preset){
  if(working.value)return
  const color={brightness:preset.brightness,contrast:preset.contrast,saturation:preset.saturation,hue:preset.hue}
  brightness.value=color.brightness;contrast.value=color.contrast;saturation.value=color.saturation;hue.value=color.hue;filter.value=preset.filter;filterIntensity.value=100
  sceneKeys.value=sceneKeys.value.map(k=>({...k,...color}));showOriginal.value=false
}
const productionChoice=ref(''),productionCopy=ref({title:'',subtitle:'',closing:'',format:'original'}),productionApplied=ref(''),productionName=ref('')
const productionQuery=ref(''),productionCategory=ref('all')
const {favorites:productionFavorites,storageWarning:productionFavoriteWarning,toggle:toggleProductionFavorite}=useProductionFavorites()
const productionCategoryOptions=[{value:'favorites',label:'Favoritos'},...productionCategories]
const filteredProduction=computed(()=>browseProductionPresets(productionCategory.value,productionQuery.value,productionFavorites.value))
const productionFormats=[{label:'Original',value:'original'},{label:'Horizontal 16:9',value:'wide'},{label:'Vertical 9:16',value:'vertical'},{label:'Cuadrado 1:1',value:'square'}]
const productionFormatLabel=value=>productionFormats.find(f=>f.value===value)?.label||'Original'
const personalKey='nexora:production-presets:v1'
const personalPresets=ref([]),personalChoice=ref(''),personalName=ref('')
onMounted(()=>{try{personalPresets.value=cleanPersonalProductions(JSON.parse(localStorage.getItem(personalKey)||'[]'))}catch{personalPresets.value=[]}})
function chooseProduction(p){personalChoice.value='';productionChoice.value=p.id;productionName.value=p.name;productionCopy.value={title:p.title,subtitle:p.subtitle,closing:p.closing,format:p.format};productionApplied.value=''}
function choosePersonal(p){personalChoice.value=p.id;productionChoice.value=p.baseId;productionName.value=p.name;productionCopy.value={...p.copy};productionApplied.value=''}
function persistPersonal(next){try{localStorage.setItem(personalKey,JSON.stringify(next));personalPresets.value=next;return true}catch{error.value='No se pudo guardar la plantilla en este navegador.';return false}}
function savePersonal(){
 if(working.value||voiceActive.value||!productionChoice.value||personalPresets.value.length>=personalProductionLimit)return
 try{
  const p=cleanPersonalProduction({id:layerId(),name:personalName.value,baseId:productionChoice.value,copy:{...productionCopy.value,format:formatMode.value},visual:{brightness:brightness.value,contrast:contrast.value,saturation:saturation.value,hue:hue.value,filter:filter.value,filterIntensity:filterIntensity.value,visualEffects:visualEffects.value,fit:fit.value,transition:transition.value,zoom:sceneKeys.value.at(-1)?.cameraZoom??cameraZoom.value}})
  if(persistPersonal([...personalPresets.value,p])){personalName.value='';productionApplied.value='Plantilla personal guardada en este navegador.';error.value=''}
 }catch(e){error.value=e.message||'No se pudo guardar la plantilla.'}
}
function removePersonal(p){if(working.value||voiceActive.value||!window.confirm('¿Eliminar esta plantilla guardada? El video y sus ajustes actuales no cambiarán.'))return;if(persistPersonal(personalPresets.value.filter(x=>x.id!==p.id))&&personalChoice.value===p.id){personalChoice.value='';productionChoice.value='';productionName.value='';productionApplied.value=''}}

function applyProduction(){
 if(working.value||voiceActive.value||historyApplying||!productionChoice.value)return
 try{
   const personal=personalPresets.value.find(p=>p.id===personalChoice.value)
   const makeId=()=> 'preset-'+layerId()
   const recipe=personal?personalProductionTemplate(personal,totalDuration.value,makeId,productionCopy.value):productionTemplate(productionChoice.value,totalDuration.value,makeId,productionCopy.value)
   if(activeBrand.value&&useBrandPalette.value)recipe.layers=cleanLayers(recipe.layers.map(l=>l.type==='text'?{...l,color:l.name.includes('subtítulo')?activeBrand.value.ink:activeBrand.value.primary}:l))
   const existing=layers.value.filter(l=>!l.id.startsWith('preset-'))
   if(existing.length+recipe.layers.length>12)throw new Error('Libera espacio para las capas de la plantilla (máximo 12).')
   if(!window.confirm('¿Aplicar formato, color, efectos incluidos, cámara animada y transición de esta plantilla? Se reemplazarán las capas de producción anteriores. Tus demás capas, recortes, música y archivo original se conservan.'))return
   flushEditHistory();stopSelection()
   for(const [key,value] of Object.entries(recipe.settings))projectRefs[key].value=value
   layers.value=[...existing,...recipe.layers];sceneSelected.value=null;selectedLayerId.value=null;activeKeyTime.value=null
   showOriginal.value=false;clearResult();flushEditHistory();seekOutput(Math.min(.2,totalDuration.value*.2))
   productionApplied.value='Plantilla aplicada. Puedes editar las capas, el color, la cámara y el audio o deshacer el cambio.';error.value='';nextTick(renderMonitor)
 }catch(e){error.value=e.message||'No se pudo aplicar la plantilla.'}
}
function applyIntro(id){
  if(working.value||layers.value.length>10)return
  const added=introLayers(id,totalDuration.value,layerId);if(!added.length)return
  layers.value=[...layers.value,...added];selectLayer(added[0].id);seekOutput(.1)
}
const overlayTitle=ref(''),subtitle=ref(''),logoFile=ref(null),logoOpacity=ref(.8),musicFile=ref(null),musicVolume=ref(.25),musicLoop=ref(true)
const voiceFile=ref(null),voiceVolume=ref(.8),voiceOffset=ref(0),voiceDuration=ref(0),voicePlayer=ref(null)
const soundCues=ref([]),soundCueNotice=ref(''),selectedSoundCue=ref(null)
const previewMixEnabled=ref(true),previewMixNotice=ref(''),soundLibraryRef=ref(null)
const soundInfo=id=>soundAssets.find(a=>a.id===id)
const cueMaxStart=computed(()=>Math.max(0,Math.min(299.99,Math.floor((totalDuration.value-.01)*100)/100)))
const soundCueOutOfRange=computed(()=>soundCues.value.some(c=>c.start>=totalDuration.value))
const narrationText=ref(''),narrationVoice=ref(''),narrationRate=ref(1),narrationPitch=ref(1),narrationVolume=ref(1),narrationPlaying=ref(false),narrationStatus=ref(''),narrationVoices=ref([])
let narrationSession=null
const narrationInfo=computed(()=>{try{return narrationScript(narrationText.value,narrationRate.value)}catch{return null}})
function refreshNarrationVoices(){const voices=localNarrationVoices(window.speechSynthesis);narrationVoices.value=voices.map(v=>({label:v.name+' · '+v.lang,value:v.voiceURI}));if(!voices.some(v=>v.voiceURI===narrationVoice.value))narrationVoice.value=(voices.find(v=>v.lang.startsWith('es'))||voices[0])?.voiceURI||''}
onMounted(()=>{refreshNarrationVoices();window.speechSynthesis?.addEventListener?.('voiceschanged',refreshNarrationVoices)})
function stopNarration(){narrationSession?.stop();narrationSession=null;narrationPlaying.value=false}
function listenNarration(){
 if(working.value||voiceActive.value||captionBusy.value||narrationPlaying.value)return
 stopSelection();secondaryNode?.pause()
 try{narrationPlaying.value=true;narrationStatus.value='Escuchando voz local…';narrationSession=previewNarration({text:narrationText.value,voiceURI:narrationVoice.value,settings:narrationSettings({rate:narrationRate.value,pitch:narrationPitch.value,volume:narrationVolume.value}),synth:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,onEnd:()=>{narrationPlaying.value=false;narrationSession=null;narrationStatus.value='Lectura terminada.'},onError:e=>{narrationPlaying.value=false;narrationSession=null;narrationStatus.value=e.message}})}catch(e){narrationPlaying.value=false;narrationStatus.value=e.message}
}
function copyNarrationTranscript(){if(narrationPlaying.value||!captionTranscript.value.trim())return;if(narrationText.value.trim()&&!window.confirm('¿Reemplazar el guion actual?'))return;narrationText.value=captionTranscript.value.slice(0,6000);narrationStatus.value=captionTranscript.value.length>6000?'Se copiaron los primeros 6000 caracteres.':'Transcripción copiada al guion.'}
function downloadNarration(){if(!narrationInfo.value)return;const blob=new Blob([narrationInfo.value.text],{type:'text/plain;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='nexora-guion.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function updateSoundCue(id,key,value){
 if(working.value||voiceActive.value||value==null||value==='')return
 const n=Number(value);if(!Number.isFinite(n))return
 try{soundCues.value=cleanSoundCues(soundCues.value.map(c=>c.id===id?{...c,[key]:key==='start'?Math.max(0,Math.min(cueMaxStart.value,n)):n}:c));soundCueNotice.value=''}catch(e){soundCueNotice.value=e.message}
}
function removeSoundCue(id){if(working.value||voiceActive.value)return;flushEditHistory();soundCues.value=soundCues.value.filter(c=>c.id!==id);if(selectedSoundCue.value===id)selectedSoundCue.value=null;flushEditHistory();soundCueNotice.value='Efecto retirado.'}
function jumpSoundCue(cue){if(working.value||voiceActive.value)return;activeTool.value='audio';selectedSoundCue.value=cue.id;if(cue.start<totalDuration.value)seekOutput(cue.start)}
function narrationToCaptions(){if(working.value||voiceActive.value||captionBusy.value||!narrationInfo.value)return;if(captionTranscript.value.trim()&&!window.confirm('¿Copiar el guion a la transcripción de subtítulos?'))return;stopNarration();captionTranscript.value=narrationInfo.value.text;activeTool.value='text';captionStatus.value='Guion listo. Genera y revisa los subtítulos.'}
const originalWave=ref(null),extraWave=ref(null),waveform=ref([]),waveStatus=ref(''),waveBusy=ref(false),voiceActive=ref(false),voiceSeconds=ref(0),voiceUrl=ref('')
let waveRevision=0,voiceSession=null,voiceController=null
function setVoiceOffset(value){if(working.value||voiceActive.value||value==null||value==='')return;const n=Number(value);if(Number.isFinite(n))voiceOffset.value=Math.round(Math.max(0,Math.min(cueMaxStart.value,n))*100)/100}
function clearVoicePreview(){voicePlayer.value?.pause();if(voiceUrl.value)URL.revokeObjectURL(voiceUrl.value);voiceUrl.value='';voiceDuration.value=0}
function readVoiceDuration(){const d=voicePlayer.value?.duration;voiceDuration.value=Number.isFinite(d)&&d>0?d:0}
function downloadVoiceFile(){if(!voiceFile.value||!voiceUrl.value)return;const a=document.createElement('a');a.href=voiceUrl.value;a.download=voiceFile.value.name||'nexora-voz.webm';a.click()}
async function analyzeAudio(which){
  const file=which==='music'?musicFile.value:source.value;if(!file)return
  const rev=++waveRevision;waveBusy.value=true;waveform.value=[];waveStatus.value='Analizando audio local…'
  try{const result=await readWaveform(file);if(disposed||rev!==waveRevision)return;waveform.value=result.peaks;if(which==='music')extraWave.value=result;else originalWave.value=result;waveStatus.value=(which==='music'?'Pista adicional':'Audio original')+' · '+format(result.duration)}catch(e){if(!disposed&&rev===waveRevision)waveStatus.value='No se pudo leer la onda de este formato o tamaño. El video sigue editable.'}finally{if(rev===waveRevision)waveBusy.value=false}
}
function useSoundAsset(file,kind='effect',assetId){
 if(working.value||voiceActive.value||captionBusy.value||!file)return
 if(kind==='effect'){
  if(soundCues.value.length>=soundCueLimit||totalDuration.value<.5||totalDuration.value>300){soundCueNotice.value='Selecciona una duración válida y conserva un máximo de 16 efectos.';return}
  try{
   flushEditHistory();stopSelection()
   const cue={id:layerId(),asset:assetId,start:Math.max(0,Math.min(cueMaxStart.value,Math.round(outputClock.value*100)/100)),volume:.55}
   soundCues.value=cleanSoundCues([...soundCues.value,cue]);selectedSoundCue.value=cue.id;flushEditHistory();clearResult();soundCueNotice.value='Efecto añadido a '+format(cue.start)+'. Tu música se conserva.'
  }catch(e){soundCueNotice.value=e.message}
  return
 }
 if(musicFile.value&&!window.confirm('¿Reemplazar la pista adicional actual por este recurso? Puedes descargarlo en WAV sin reemplazarla.'))return;stopNarration();stopSelection();musicFile.value=file;musicLoop.value=kind==='music';musicVolume.value=kind==='music'?.25:.55;clearResult();error.value=''}
async function startVoice(){
  stopNarration()
  if(working.value||voiceActive.value)return
  if(voiceFile.value&&!window.confirm('¿Reemplazar la narración actual? Tu música se conservará.'))return
  stopSelection();voicePlayer.value?.pause();secondaryNode?.pause();voiceActive.value=true;voiceSeconds.value=0;voiceController=new AbortController();error.value=''
  try{voiceSession=await recordVoice({signal:voiceController.signal,onTick:t=>voiceSeconds.value=t});const file=await voiceSession.done;if(disposed)return;voiceFile.value=file;voiceVolume.value=.8;voiceOffset.value=0}catch(e){if(!disposed)error.value=e.message||'No se pudo grabar. Comprueba el permiso del micrófono.'}finally{voiceActive.value=false;voiceSession=null;voiceController=null}
}
function stopVoice(){if(voiceSession)voiceSession.stop();else voiceController?.abort()}
function cancelVoice(){voiceController?.abort()}
watch(source,()=>{cancelVoice();++waveRevision;originalWave.value=null;waveform.value=[];waveStatus.value='';waveBusy.value=false})
watch(musicFile,()=>{++waveRevision;extraWave.value=null;waveform.value=[];waveStatus.value='';waveBusy.value=false})
watch(voiceFile,file=>{clearVoicePreview();if(file)voiceUrl.value=URL.createObjectURL(file)})
const movingEffect=ref('pip'),effects=ref(cleanEffects()),secondaryFile=ref(null),secondaryReady=ref(false),secondaryDuration=ref(0),secondaryName=ref('')
let secondaryNode=null,secondaryUrl='',secondaryRevision=0
const maskOptions=[{label:'Rectangular',value:'rectangle'},{label:'Circular / ovalada',value:'circle'}]
const keyOptions=[{label:'Sin recorte de color',value:'none'},{label:'Eliminar verde',value:'green'},{label:'Eliminar azul',value:'blue'}]
const pipFields=[{key:'x',label:'Posición horizontal',min:0,max:1,step:.01},{key:'y',label:'Posición vertical',min:0,max:1,step:.01},{key:'size',label:'Tamaño',min:.1,max:1,step:.01},{key:'opacity',label:'Opacidad',min:0,max:1,step:.01}]
const blurFields=[{key:'x',label:'Posición horizontal',min:0,max:1,step:.01},{key:'y',label:'Posición vertical',min:0,max:1,step:.01},{key:'width',label:'Ancho',min:.05,max:1,step:.01},{key:'height',label:'Alto',min:.05,max:1,step:.01}]
function releaseSecondary(){
  ++secondaryRevision
  if(secondaryNode){secondaryNode.pause();secondaryNode.removeAttribute('src');secondaryNode.load();secondaryNode=null}
  if(secondaryUrl)URL.revokeObjectURL(secondaryUrl)
  secondaryUrl='';secondaryReady.value=false;secondaryDuration.value=0;secondaryFile.value=null
}
function loadSecondary(file,{restore=false}={}){
  if(working.value)return
  if(!file){releaseSecondary();effects.value.pip.enabled=false;secondaryName.value='';clearResult();renderMonitor();return}
  if(file.size>localVideoLimit||!['video/mp4','video/webm'].includes(file.type)){error.value='Selecciona un video MP4 o WebM de hasta 2 GiB.';return}
  if(secondaryName.value&&secondaryName.value!==file.name&&!window.confirm('¿Sustituir el segundo video? Se conservarán los ajustes de la pista.'))return
  releaseSecondary()
  const rev=secondaryRevision,v=document.createElement('video');secondaryNode=v
  secondaryUrl=URL.createObjectURL(file);secondaryFile.value=file;secondaryName.value=file.name
  v.preload='auto';v.muted=true;v.playsInline=true
  v.addEventListener('loadeddata',()=>{
    if(disposed||rev!==secondaryRevision)return
    if(!Number.isFinite(v.duration)||!v.videoWidth){error.value='No se pudo abrir el segundo video.';return}
    secondaryReady.value=true;secondaryDuration.value=v.duration;if(!restore)effects.value.pip.enabled=true
    if(!restore&&effects.value.pip.end===300)effects.value.pip.end=Math.min(300,Math.max(effects.value.pip.start+.01,Math.min(totalDuration.value,effects.value.pip.start+v.duration)))
    renderMonitor()
  })
  v.addEventListener('seeked',()=>{if(!disposed&&rev===secondaryRevision)renderMonitor()})
  v.addEventListener('error',()=>{if(!disposed&&rev===secondaryRevision){secondaryReady.value=false;error.value='El navegador no pudo decodificar el segundo video.'}})
  v.src=secondaryUrl
}
function effectTime(type,key,value){
  if(value===''||value===null)return
  const n=Number(value),e=effects.value[type];if(!Number.isFinite(n))return
  e[key]=key==='start'?Math.max(0,Math.min(e.end-.01,n)):Math.min(300,Math.max(e.start+.01,n))
}
function resetEffects(){releaseSecondary();secondaryName.value='';effects.value=cleanEffects()}
const layers=ref([]),selectedLayerId=ref(null),anchorMode=ref(null)
const activeKeyTime=ref(null),outputClock=ref(0),snapEnabled=ref(true),guides=ref({x:null,y:null})
const layerImages=new Map()
const selectedLayer=computed(()=>layers.value.find(l=>l.id===selectedLayerId.value))
const motionOptions=[{label:'Sin animación',value:'none'},{label:'Fundido',value:'fade'},{label:'Deslizar',value:'slide'},{label:'Zoom',value:'zoom'},{label:'Rebote',value:'pop'},{label:'Subir',value:'rise'},{label:'Giro',value:'swing'},{label:'Rebote cómic',value:'comic-pop'},{label:'Deslizamiento tipográfico',value:'type-slide'}]
const resourceColor=ref('#ff681e')
const graphicCategory=ref('all'),graphicQuery=ref(''),graphicNotice=ref(''),graphicBusy=ref(false)
const {favorites:stickerFavorites,storageWarning:stickerWarning,toggle:toggleStickerFavorite}=useStickerFavorites()
const stickerCategories=[{id:'favorites',label:'Favoritos'},...graphicCategories]
const visibleGraphics=computed(()=>browseStickers(graphicCategory.value,graphicQuery.value,stickerFavorites.value))
const graphicPreviews=computed(()=>Object.fromEntries(visibleGraphics.value.map(a=>{
 try{return [a.id,graphicPreview(a.id,resourceColor.value)]}catch{return [a.id,'']}
})))
const transformTarget=computed(()=>{const l=selectedLayer.value;if(!l)return {};return l.keyframes?.find(k=>k.time===activeKeyTime.value)||layerTransform(l,outputClock.value)})
const canEditTransform=computed(()=>!!selectedLayer.value&&(!selectedLayer.value.keyframes?.length||activeKeyTime.value!==null))
const canAddKey=computed(()=>{const l=selectedLayer.value;return !!l&&outputClock.value>=l.start&&outputClock.value<l.end&&outputClock.value<300&&((l.keyframes?.length||0)<24||l.keyframes?.some(k=>k.time===keyTime(outputClock.value)))})
function keyTime(t){return Math.round(Math.max(0,Math.min(300,t))*1000)/1000}
function seekOutput(t){
  const sequence=clips.value.length?clips.value:[{start:start.value,end:end.value}]
  let remaining=Math.max(0,Math.min(totalDuration.value,t))*speed.value
  for(let i=0;i<sequence.length;i++){const clip=sequence[i],len=clip.end-clip.start
    if(remaining<len||i===sequence.length-1){stopSelection();seekSource(clip.start+Math.min(len,remaining));clipHint=i;return}
    remaining-=len
  }
}
function ensureKey(l,t){
  if(!l.keyframes)l.keyframes=[]
  const time=keyTime(t),existing=l.keyframes.find(k=>k.time===time)
  if(existing){activeKeyTime.value=time;return existing}
  if(l.keyframes.length>=24){error.value='Máximo 24 fotogramas clave por capa.';return null}
  const pose=layerTransform(l,time)
  if(!l.keyframes.length&&time>keyTime(l.start)+.001)l.keyframes.push({time:keyTime(l.start),...pose})
  if(l.keyframes.length>=24)return null
  l.keyframes.push({time,...pose});l.keyframes.sort((a,b)=>a.time-b.time);activeKeyTime.value=time
  return l.keyframes.find(k=>k.time===time)
}
function addKeyframe(){if(!working.value&&canAddKey.value)ensureKey(selectedLayer.value,outputClock.value)}
function selectKeyframe(time){if(working.value)return;activeKeyTime.value=time;seekOutput(time)}
function removeKeyframe(){
  const l=selectedLayer.value;if(working.value||!l||activeKeyTime.value===null)return
  const pose=layerTransform(l,activeKeyTime.value)
  l.keyframes=l.keyframes.filter(k=>k.time!==activeKeyTime.value);if(!l.keyframes.length)Object.assign(l,pose)
  activeKeyTime.value=null
}
function setTransform(key,value){
  const l=selectedLayer.value;if(working.value||!l||!Number.isFinite(value))return
  const target=l.keyframes?.length?l.keyframes.find(k=>k.time===activeKeyTime.value):l
  if(target){target[key]=value;if(target!==l)seekOutput(target.time)}
}
async function graphicFile(id){
 const canvas=await graphicExportCanvas(id,resourceColor.value)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw new Error('No se pudo generar el recurso.')
 return new File([blob],id+'.png',{type:'image/png'})
}
async function addResource(id){
 if(working.value||graphicBusy.value||layers.value.length>=12||imageCount.value>=8)return
 graphicBusy.value=true
 try{const file=await graphicFile(id);if(disposed)return;await addImageLayer(file)}catch(e){graphicNotice.value=e.message||'No se pudo añadir el gráfico.'}finally{graphicBusy.value=false}
}
async function downloadResource(id){
 if(working.value||graphicBusy.value)return
 graphicBusy.value=true;graphicNotice.value=''
 try{const file=await graphicFile(id);if(disposed)return;const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download='nexora-'+file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){graphicNotice.value=e.message||'No se pudo guardar el PNG.'}finally{graphicBusy.value=false}
}
const imageCount=computed(()=>layers.value.filter(l=>l.type==='image').length)
const titleX=ref(.5),titleY=ref(.16),titleSize=ref(.05),captionX=ref(.5),captionY=ref(.84),captionSize=ref(.04)
const anchorFields=[{label:'Título X',value:titleX,min:0,max:1},{label:'Título Y',value:titleY,min:0,max:1},{label:'Tamaño título',value:titleSize,min:.02,max:.3},{label:'Subtítulos X',value:captionX,min:0,max:1},{label:'Subtítulos Y',value:captionY,min:0,max:1},{label:'Tamaño subtítulos',value:captionSize,min:.02,max:.3}]
const layerFields=[{key:'x',label:'Posición X',min:0,max:1,step:.01,display:100,unit:'%'},{key:'y',label:'Posición Y',min:0,max:1,step:.01,display:100,unit:'%'},{key:'size',label:'Tamaño',min:.02,max:1,step:.01,display:100,unit:'%'},{key:'rotation',label:'Rotación',min:-180,max:180,step:1,display:1,unit:'°'},{key:'opacity',label:'Opacidad',min:0,max:1,step:.01,display:100,unit:'%'}]
const layerId=()=>crypto.randomUUID()
function selectLayer(id){if(selectedLayerId.value!==id)activeKeyTime.value=null;selectedLayerId.value=id;anchorMode.value=null;activeTool.value='layers';showOriginal.value=false;renderMonitor()}
function seekLayer(layer){if(!layer||layer.start>=totalDuration.value)return;seekOutput(Math.min(layer.start+.05,(layer.start+Math.min(layer.end,totalDuration.value))/2))}
function selectAnchor(mode){anchorMode.value=mode;selectedLayerId.value=null;showOriginal.value=false;renderMonitor()}
function baseLayer(type,name){return {id:layerId(),type,name,x:.5,y:.5,size:type==='image'?.25:.08,rotation:0,opacity:1,start:0,end:Math.max(.01,Math.min(300,totalDuration.value)),enter:'none',exit:'none',animationSeconds:.5,keyframes:[]}}
function addTextLayer(text){if(working.value||layers.value.length>=12)return;const layer={...baseLayer('text','Texto libre'),text,color:'#ffffff',font:'sans-serif',background:false,bold:true,outline:true};layers.value.push(layer);selectLayer(layer.id)}
function imageData(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('No se pudo leer la imagen.'));reader.readAsDataURL(file)})}
async function decodeLayer(data){
  const [header,payload]=data.split(','),type=header.slice(5,-7)
  const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
  const bitmap=await createImageBitmap(new Blob([bytes],{type}))
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>4000000){bitmap.close();throw new Error('Imagen de capa demasiado grande: máximo 4 megapíxeles.')}
  return bitmap
}
async function addImageLayer(file){
  if(!file||working.value||layers.value.length>=12||imageCount.value>=8)return
  working.value=true;stage.value='Preparando imagen';progress.value=0
  let bitmap
  try{
    if(file.size>1048576||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Selecciona PNG, JPG o WebP de hasta 1 MiB.')
    const layer=cleanLayers([{...baseLayer('image',file.name.slice(0,80)),data:await imageData(file)}])[0]
    bitmap=await decodeLayer(layer.data)
    if(disposed){bitmap.close();return}
    layerImages.set(layer.id,bitmap);layers.value.push(layer);selectLayer(layer.id);error.value=''
  }catch(e){error.value=e.message||'No se pudo abrir la imagen.'}
  finally{working.value=false}
}
function moveLayer(delta){if(working.value)return;const i=layers.value.findIndex(l=>l.id===selectedLayerId.value),j=i+delta;if(i<0||j<0||j>=layers.value.length)return;const next=[...layers.value];[next[i],next[j]]=[next[j],next[i]];layers.value=next}
function removeLayer(){if(working.value||!selectedLayer.value)return;const id=selectedLayerId.value,bitmap=layerImages.get(id);layers.value=layers.value.filter(l=>l.id!==id);layerImages.delete(id);if(bitmap&&![...layerImages.values()].includes(bitmap))bitmap.close();selectedLayerId.value=null;activeKeyTime.value=null}
function duplicateLayer(){if(working.value||!selectedLayer.value||layers.value.length>=12||(selectedLayer.value.type==='image'&&imageCount.value>=8))return;const layer={...selectedLayer.value,keyframes:(selectedLayer.value.keyframes||[]).map(k=>({...k,x:Math.min(1,k.x+.04),y:Math.min(1,k.y+.04)})),id:layerId(),name:(selectedLayer.value.name+' copia').slice(0,80),x:Math.min(1,selectedLayer.value.x+.04),y:Math.min(1,selectedLayer.value.y+.04)};if(layer.type==='image')layerImages.set(layer.id,layerImages.get(selectedLayerId.value));layers.value.push(layer);selectLayer(layer.id)}
function setLayerTime(key,value){if(value===''||value===null||!selectedLayer.value)return;const n=Number(value);if(!Number.isFinite(n))return;const l=selectedLayer.value;l[key]=key==='start'?Math.max(0,Math.min(l.end-.01,n)):Math.min(300,Math.max(l.start+.01,n))}
function clearLayers(){for(const bitmap of new Set(layerImages.values()))bitmap?.close();layerImages.clear();layers.value=[];selectedLayerId.value=null;activeKeyTime.value=null;anchorMode.value=null}
function layerOptions(){return {colorLab:videoColorLab.value,orientation:orientation.value,equalizer:equalizer.value,sceneKeys:sceneKeys.value,titleX:titleX.value,titleY:titleY.value,titleSize:titleSize.value,captionX:captionX.value,captionY:captionY.value,captionSize:captionSize.value,layers:layers.value,layerImages,effects:effects.value,secondaryVideo:secondaryReady.value?secondaryNode:null}}
const colorControls=[{label:'Brillo',value:brightness,min:.5,max:1.5},{label:'Contraste',value:contrast,min:.5,max:1.5},{label:'Saturación',value:saturation,min:0,max:2}]
const queuedDuration=computed(()=>clips.value.reduce((sum,clip)=>sum+clip.end-clip.start,0))
const speed=ref(1),titleAnimation=ref('none'),captions=ref('')
const speedOptions=speedValues.map(value=>({label:value+'×',value}))
const sampleSrt='1\n00:00:00,000 --> 00:00:01,000\nMi primer subtítulo'
const silenceWave=ref(null),silenceBusy=ref(false),silenceStatus=ref(''),silenceThreshold=ref(-40),silenceMinimum=ref(.8)
let silenceRevision=0
watch(source,()=>{++silenceRevision;silenceWave.value=null;silenceBusy.value=false;silenceStatus.value=''})
async function analyzeSilences(){
 if(working.value||voiceActive.value||silenceBusy.value||waveBusy.value||!source.value)return
 const rev=++silenceRevision,file=source.value,d=duration.value;silenceBusy.value=true;silenceWave.value=null;silenceStatus.value='Analizando audio local…'
 try{const wave=await readSilenceEnvelope(file,d);if(disposed||rev!==silenceRevision||source.value!==file)return;silenceWave.value=wave;silenceStatus.value='Análisis disponible. Ajusta el umbral y revisa las pausas.'}catch(e){if(!disposed&&rev===silenceRevision)silenceStatus.value=e.message||'No se pudo decodificar el audio de este video.'}finally{if(rev===silenceRevision)silenceBusy.value=false}
}
const silenceProposal=computed(()=>{try{return silencePlan(silenceWave.value,{start:start.value,end:end.value,threshold:silenceThreshold.value,minSilence:silenceMinimum.value})}catch{return null}})
const canApplySilences=computed(()=>{const p=silenceProposal.value;if(!p?.audible||!p.cuts.length||p.tooMany||clips.value.length||captions.value.trim())return false;const n=p.segments.reduce((sum,c)=>sum+c.end-c.start,0);return n<=300&&n/speed.value<=300&&n/speed.value>=.5})
function applySilences(){
 if(working.value||voiceActive.value||historyApplying||!canApplySilences.value)return
 if(!window.confirm('¿Aplicar estas pausas como fragmentos editables? Las capas, música y efectos conservan sus tiempos de salida y pueden requerir ajustes. El original no cambia. Puedes deshacer.'))return
 flushEditHistory();stopSelection();clips.value=silenceProposal.value.segments.map(c=>({...c}));clearResult();error.value='';flushEditHistory();seekSource(clips.value[0].start);nextTick(renderMonitor);silenceStatus.value='Recortes preparados. Revisa el montaje de fragmentos.'
}
const quickSeconds=ref(30),quickAnchor=ref('current'),quickFormat=ref('vertical'),quickFit=ref('contain')
const quickAnchors=[{label:'Desde el cursor (ajusta al final si es necesario)',value:'current'},{label:'Inicio',value:'start'},{label:'Centro',value:'middle'},{label:'Final',value:'end'}]
const quickPlan=computed(()=>{try{return quickClipPlan({duration:duration.value,current:current.value,speed:speed.value,seconds:quickSeconds.value,anchor:quickAnchor.value,format:quickFormat.value,fit:quickFit.value})}catch{return null}})
function applyQuickClip(){
 if(working.value||voiceActive.value||historyApplying||!quickPlan.value)return
 const plan=quickPlan.value
 try{
   if(parseSrt(captions.value).some(c=>c.end>plan.outputDuration+.02))throw new Error('Hay subtítulos fuera del nuevo clip. Ajusta los subtítulos en Textos y marca antes de aplicar el recorte.')
   if(!window.confirm('¿Preparar este fragmento? Se sustituirá la secuencia de recortes actual y se cambiará el formato. Los textos, capas, animaciones y audio conservan sus tiempos de salida: revisa su sincronización. Puedes deshacer el cambio. El original no se modifica.'))return
   flushEditHistory();stopSelection();clips.value=[];start.value=plan.start;end.value=plan.end;formatMode.value=plan.format;fit.value=plan.fit;showOriginal.value=false;clearResult();error.value='';flushEditHistory();seekSource(plan.start);nextTick(renderMonitor)
 }catch(e){error.value=e.message||'No se pudo preparar el clip.'}
}
const totalDuration=computed(()=>(clips.value.length?queuedDuration.value:end.value-start.value)/speed.value)
async function loadCaptions(file){if(!file)return;try{const raw=await file.text();parseSrt(raw);captions.value=raw;error.value=''}catch(e){error.value=e.message}}
const captionLanguage=ref('es-ES'),captionLanguages=[{label:'Español',value:'es-ES'},{label:'Español (México)',value:'es-MX'},{label:'Inglés',value:'en-US'},{label:'Portugués',value:'pt-BR'}]
const captionPack=ref(''),captionStatus=ref(''),captionTranscript=ref(''),captionBusy=ref(false),captionProgress=ref(0)
let captionRevision=0,captionController=null
watch([source,activeTool,montageOpen,working,voiceActive,captionBusy],stopNarration)
function cancelCaption(){++captionRevision;captionController?.abort();captionController=null;captionBusy.value=false;captionStatus.value='Operación cancelada.'}
watch([source,captionLanguage],()=>{cancelCaption();captionPack.value='';captionStatus.value='';captionTranscript.value=''})
watch([start,end,clips,speed],()=>{if(captionBusy.value&&captionController)cancelCaption()},{deep:true})
async function checkLocalCaption(){
 if(working.value||captionBusy.value)return
 const rev=++captionRevision;captionBusy.value=true;captionProgress.value=0
 try{const state=await captionAvailability(captionLanguage.value);if(disposed||rev!==captionRevision)return;captionPack.value=state;captionStatus.value=state==='available'?'Idioma local disponible.':state==='downloadable'?'Puedes instalar el paquete de idioma.':state==='downloading'?'El idioma se está descargando. Comprueba de nuevo.':'Reconocimiento local no disponible. Puedes pegar una transcripción.'}catch(e){if(rev===captionRevision)captionStatus.value=e.message||'No se pudo comprobar el idioma.'}finally{if(rev===captionRevision)captionBusy.value=false}
}
async function installLocalCaption(){
 if(working.value||captionBusy.value||captionPack.value!=='downloadable')return
 const rev=++captionRevision;captionBusy.value=true;captionProgress.value=0
 try{const ok=await installCaptionLanguage(captionLanguage.value);if(disposed||rev!==captionRevision)return;captionPack.value=ok?'available':'downloadable';captionStatus.value=ok?'Idioma instalado.':'No se pudo instalar el idioma.'}catch(e){if(rev===captionRevision)captionStatus.value=e.message||'Instalación no disponible.'}finally{if(rev===captionRevision)captionBusy.value=false}
}
async function transcribeCaption(){
 if(working.value||voiceActive.value||captionBusy.value||captionPack.value!=='available'||clips.value.length||!source.value)return
 if(captionTranscript.value.trim()&&!window.confirm('¿Reemplazar la transcripción actual? Los subtítulos SRT no cambiarán todavía.'))return
 stopSelection();const rev=++captionRevision;captionController=new AbortController();captionBusy.value=true;captionProgress.value=0;captionStatus.value='Reconociendo audio local. Mantén el editor abierto.'
 try{const text=await recognizeLocalCaption({file:source.value,start:start.value,end:end.value,lang:captionLanguage.value,signal:captionController.signal,onProgress:v=>{if(rev===captionRevision)captionProgress.value=v}});if(disposed||rev!==captionRevision)return;captionTranscript.value=text;captionStatus.value='Transcripción disponible. Revisa el texto y genera los subtítulos.'}catch(e){if(!disposed&&rev===captionRevision)captionStatus.value=e.message||'No se pudo transcribir.'}finally{if(rev===captionRevision){captionBusy.value=false;captionController=null}}
}
function applyTranscript(){
 if(working.value||voiceActive.value||captionBusy.value||historyApplying)return
 try{const srt=serializeSrt(timedTranscript(captionTranscript.value,totalDuration.value));if(captions.value.trim()&&!window.confirm('¿Sustituir los subtítulos actuales? Puedes deshacer este cambio.'))return;flushEditHistory();captions.value=srt;clearResult();flushEditHistory();error.value='';captionStatus.value='Subtítulos generados con tiempos aproximados. Ajusta el SRT y comprueba el resultado.';nextTick(renderMonitor)}catch(e){error.value=e.message}
}
const captionsChecked=ref('')
function checkCaptions(){const cues=parseCues();captionsChecked.value=cues?cues.length+' subtítulos válidos.':'';if(cues)error.value=''}
function parseCues(){try{const cues=parseSrt(captions.value);if(cues.some(c=>c.end>totalDuration.value+.02))throw new Error('Hay subtítulos fuera de la duración final.');return cues}catch(e){error.value=e.message;return null}}
const draggedClip=ref(null),dropClip=ref(null),clipMoveNotice=ref('')
const selectedFragmentIndex=ref(null),fragmentNotice=ref(''),fragmentStart=ref(null),fragmentEnd=ref(null)
const selectedFragment=computed(()=>clips.value[selectedFragmentIndex.value]||null)
watch(selectedFragment,c=>{fragmentStart.value=c?.start??null;fragmentEnd.value=c?.end??null},{flush:'sync'})
watch(clips,()=>{selectedFragmentIndex.value=null;fragmentNotice.value=''},{flush:'sync'})
const trackClips=computed(()=>(clips.value.length?clips.value:[{start:start.value,end:end.value}]).map(c=>({length:(c.end-c.start)/speed.value})))
const framePlan=computed(()=>timelineFrames(clips.value.length?clips.value:[{start:start.value,end:end.value}],duration.value))
const frameImages=ref({}),thumbnailStatus=ref('')
let frameController=null,frameTimer=null
function cancelFrames(){clearTimeout(frameTimer);frameController?.abort();frameController=null}
watch(source,()=>{cancelFrames();frameImages.value={};thumbnailStatus.value=''})
watch([source,framePlan,working],()=>{
 cancelFrames();thumbnailStatus.value=''
 if(!source.value||working.value||!duration.value)return
 const file=source.value,times=[...new Set(framePlan.value.flat())]
 const retained=Object.fromEntries(times.filter(t=>frameImages.value[t]).map(t=>[t,frameImages.value[t]]))
 frameImages.value=retained
 const missing=times.filter(t=>!retained[t])
 if(!missing.length)return
 frameTimer=setTimeout(async()=>{
  const controller=new AbortController();frameController=controller
  thumbnailStatus.value='Preparando miniaturas locales…'
  try{await captureTimelineFrames(file,missing,{signal:controller.signal,onFrame:(time,data)=>{
   if(!controller.signal.aborted&&source.value===file)frameImages.value={...frameImages.value,[time]:data}
  }});if(!controller.signal.aborted)thumbnailStatus.value=''}
  catch{if(!controller.signal.aborted)thumbnailStatus.value='Miniaturas no disponibles para este video. Puedes seguir editando.'}
  finally{if(frameController===controller)frameController=null}
 },350)
},{flush:'post'})
const trackCues=computed(()=>{try{return parseSrt(captions.value).filter(c=>c.end<=totalDuration.value+.02)}catch{return []}})
watch([captions,totalDuration],()=>{captionsChecked.value=''})
const originalTimelineWave=computed(()=>sequenceWaveform(originalWave.value,clips.value.length?clips.value:[{start:start.value,end:end.value}]))
const extraTimelineWave=computed(()=>additionalWaveform(extraWave.value,totalDuration.value,musicLoop.value))
const inspectorWidth=ref(320),dockHeight=ref(240);let panelDrag=null
function adjustInspector(delta){inspectorWidth.value=Math.max(240,Math.min(480,inspectorWidth.value+delta))}
function adjustDock(delta){dockHeight.value=Math.max(130,Math.min(360,dockHeight.value+delta))}
function startPanelResize(e){if(e.button!==0)return;panelDrag={kind:'inspector',id:e.pointerId,start:e.clientX,initial:inspectorWidth.value};e.currentTarget.setPointerCapture(e.pointerId)}
function startDockResize(e){if(e.button!==0)return;panelDrag={kind:'dock',id:e.pointerId,start:e.clientY,initial:dockHeight.value};e.currentTarget.setPointerCapture(e.pointerId)}
function movePanelResize(e){if(!panelDrag||panelDrag.id!==e.pointerId)return;if(panelDrag.kind==='inspector')inspectorWidth.value=Math.max(240,Math.min(480,panelDrag.initial+e.clientX-panelDrag.start));else dockHeight.value=Math.max(130,Math.min(360,panelDrag.initial+panelDrag.start-e.clientY))}
function endPanelResize(e){if(panelDrag?.id===e.pointerId)panelDrag=null;saveWorkspace()}
function resetWorkspace(){inspectorWidth.value=320;dockHeight.value=240;saveWorkspace()}
function saveWorkspace(){try{localStorage.setItem('sensaciones:workspace:v1',JSON.stringify({width:inspectorWidth.value,height:dockHeight.value}))}catch{}}
onMounted(()=>{try{const p=JSON.parse(localStorage.getItem('sensaciones:workspace:v1')||'null');if(Number.isFinite(p?.width))inspectorWidth.value=Math.max(240,Math.min(480,p.width));if(Number.isFinite(p?.height))dockHeight.value=Math.max(130,Math.min(360,p.height))}catch{}})
watch([inspectorWidth,dockHeight],saveWorkspace)
const projectRefs={soundCues,orientation,equalizer,sceneKeys,speed,captions,height,silent,volume,transition,formatMode,fit,filter,filterIntensity,visualEffects,brightness,contrast,saturation,hue,cameraZoom,cameraX,cameraY,overlayTitle,subtitle,titleAnimation,logoOpacity,musicVolume,musicLoop,voiceVolume,voiceOffset,titleX,titleY,titleSize,captionX,captionY,captionSize}
const timelineZoom=ref(1),undoStack=ref([]),redoStack=ref([]),historyBaseline=ref('')
let historyTimer=null,historyApplying=false
const imageSignature=computed(()=>JSON.stringify(layers.value.filter(l=>l.type==='image').map(l=>[l.id,l.data]).sort((a,b)=>a[0].localeCompare(b[0]))))
const historySnapshot=computed(()=>JSON.stringify({start:start.value,end:end.value,clips:clips.value,layers:layers.value.map(({data,...layer})=>layer),effects:effects.value,settings:Object.fromEntries(Object.entries(projectRefs).map(([k,v])=>[k,v.value]))}))
const undoReady=computed(()=>undoStack.value.length>0||!!historyBaseline.value&&historySnapshot.value!==historyBaseline.value)
function resetEditHistory(){clearTimeout(historyTimer);undoStack.value=[];redoStack.value=[];historyBaseline.value=historySnapshot.value}
function flushEditHistory(){clearTimeout(historyTimer);if(historyApplying||!duration.value)return;const now=historySnapshot.value;if(historyBaseline.value&&now!==historyBaseline.value){undoStack.value=editorHistoryPush(undoStack.value,historyBaseline.value);redoStack.value=[]}historyBaseline.value=now}
function applyEditSnapshot(snapshot){
  historyApplying=true;stopSelection();clearTimeout(historyTimer)
  const state=JSON.parse(snapshot),images=new Map(layers.value.filter(l=>l.type==='image').map(l=>[l.id,l.data]))
  start.value=state.start;end.value=state.end;clips.value=state.clips;effects.value=state.effects
  layers.value=state.layers.map(l=>l.type==='image'?{...l,data:images.get(l.id)}:l)
  for(const [k,v] of Object.entries(projectRefs))v.value=state.settings[k]
  if(!layers.value.some(l=>l.id===selectedLayerId.value))selectedLayerId.value=null
  activeKeyTime.value=null;sceneSelected.value=null;historyBaseline.value=historySnapshot.value;clearResult()
  nextTick(()=>{historyApplying=false;renderMonitor()})
}
function undoEdit(){if(working.value||voiceActive.value||montageOpen.value||historyApplying)return;flushEditHistory();if(!undoStack.value.length)return;redoStack.value=editorHistoryPush(redoStack.value,historySnapshot.value);const snapshot=undoStack.value.at(-1);undoStack.value=undoStack.value.slice(0,-1);applyEditSnapshot(snapshot)}
function redoEdit(){if(working.value||voiceActive.value||montageOpen.value||historyApplying)return;flushEditHistory();if(!redoStack.value.length)return;undoStack.value=editorHistoryPush(undoStack.value,historySnapshot.value);const snapshot=redoStack.value.at(-1);redoStack.value=redoStack.value.slice(0,-1);applyEditSnapshot(snapshot)}
watch(historySnapshot,()=>{if(historyApplying||!duration.value)return;clearTimeout(historyTimer);historyTimer=setTimeout(flushEditHistory,350)})
watch([source,duration,musicFile,voiceFile,logoFile,secondaryFile,imageSignature],resetEditHistory,{flush:'post'})
const editorRoot=ref(null)
function focusEditor(){editorRoot.value?.$el?.focus()}
function editKeyboard(e){
 if(montageOpen.value||working.value||voiceActive.value||e.defaultPrevented||e.target?.closest('input,textarea,select,button,a,[contenteditable],[role="slider"],[role="separator"],[role="dialog"]'))return
 if(e.ctrlKey||e.metaKey){if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redoEdit():undoEdit()}else if(e.key.toLowerCase()==='y'){e.preventDefault();redoEdit()}return}
 if(e.altKey||!duration.value||e.target!==editorRoot.value?.$el)return
 if(e.key===' '){e.preventDefault();if(!e.repeat)togglePlayback()}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seekSource(current.value+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?5:1))}
}
onMounted(resetEditHistory)
function buildRecoveryProject(){
    const settings={selection:{start:start.value,end:end.value},clips:clips.value,layers:layers.value,effects:effects.value,...Object.fromEntries(Object.entries(projectRefs).map(([k,v])=>[k,v.value]))}
    const project={format:videoLut.value?'sensaciones-video-lab-v2':'sensaciones-video-lab-v1',...(videoLut.value?{colorLab:{name:videoLut.value.name,text:videoLut.value.text,intensity:lutIntensity.value}}:{}),source:{name:source.value.name,size:source.value.size,duration:duration.value},settings,attachments:{music:musicFile.value?.name||null,voice:voiceFile.value?.name||null,logo:logoFile.value?.name||null,secondary:secondaryName.value||null}}
    projectSettings(project)
    if(new Blob([JSON.stringify(project,null,2)]).size>projectFileLimit)throw Error('Proyecto demasiado grande. Reduce capas o utiliza un LUT más pequeño.')
    return project
}
function backupSnapshot(){
 const project=buildRecoveryProject()
 const files={original:source.value,musica:musicFile.value,narracion:voiceFile.value,logotipo:logoFile.value,'segundo-video':secondaryFile.value,exportacion:result.value}
 return {project,plan:localBackupPlan(project,files,resultStale.value)}
}
const backupPlan=computed(()=>{if(!backupOpen.value||!source.value||!duration.value)return null;try{return backupSnapshot().plan}catch{return null}})
function openBackup(){
 if(working.value||voiceActive.value||editingClipId.value)return
 try{backupSnapshot();stopSelection();backupOpen.value=true}catch(e){error.value=e.message||'No se pudo preparar el respaldo.'}
}
async function runBackup(){
 if(working.value||voiceActive.value||!longSupported||!backupPlan.value)return
 let snapshot
 try{snapshot=backupSnapshot()}catch(e){backupStatus.value=e.message;return}
 if(snapshot.plan.missing.length&&!window.confirm('Faltan archivos adjuntos. El respaldo no los incluirá. ¿Continuar?'))return
 stopNarration();stopSelection();voicePlayer.value?.pause();secondaryNode?.pause();working.value=true;backupRunning.value=true;progress.value=0;stage.value='Respaldando archivos';controller=new AbortController();const signal=controller.signal;backupStatus.value='Selecciona una carpeta de destino.'
 try{
  const parent=await window.showDirectoryPicker({mode:'readwrite'})
  if(signal.aborted||disposed)throw new Error('Respaldo cancelado.')
  const name='nexora-respaldo-'+crypto.randomUUID();const folder=await parent.getDirectoryHandle(name,{create:true})
  backupFolder.value=name;backupSaved.value=[]
  await saveLocalBackup(folder,snapshot.project,snapshot.plan,{signal,onSaved:file=>{backupSaved.value=[...backupSaved.value,file];progress.value=backupSaved.value.length/(snapshot.plan.entries.length+2)}})
  backupStatus.value='Respaldo guardado. Comprueba los archivos y conserva otra copia si es importante.'
 }catch(e){backupStatus.value=(e.name==='AbortError'?'Selección de carpeta cancelada.':e.message||'No se pudo terminar el respaldo.')+' Si se creó una carpeta, verifica los archivos copiados; el respaldo puede estar incompleto.'}
 finally{working.value=false;backupRunning.value=false;controller=null}
}
function probeBackupVideo(file,signal){
 return new Promise((resolve,reject)=>{
  const video=document.createElement('video'),objectUrl=URL.createObjectURL(file);let timer,settled=false
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);video.onloadedmetadata=null;video.onerror=null;video.removeAttribute('src');video.load();URL.revokeObjectURL(objectUrl);error?reject(error):resolve(value)}
  const abort=()=>finish(new Error('Restauración cancelada.'))
  video.preload='metadata';video.onloadedmetadata=()=>Number.isFinite(video.duration)&&video.duration>0&&video.videoWidth?finish(null,video.duration):finish(new Error('Original de respaldo no compatible.'))
  video.onerror=()=>finish(new Error('No se pudo leer el video original.'))
  timer=setTimeout(()=>finish(new Error('El navegador no pudo preparar el original.')),20000)
  if(signal?.aborted){abort();return}
  signal?.addEventListener('abort',abort,{once:true});video.src=objectUrl
 })
}
function waitRestoredOriginal(file,signal){
 return new Promise((resolve,reject)=>{
  let stop=null,timer,settled=false
  const finish=(e)=>{if(settled)return;settled=true;stop?.();clearTimeout(timer);signal?.removeEventListener('abort',abort);e?reject(e):resolve()}
  const abort=()=>finish(new Error('Restauración cancelada.'))
  const check=()=>{if(source.value===file&&duration.value>0)finish()}
  stop=watch([source,duration],check,{flush:'post'});timer=setTimeout(()=>finish(new Error('No se pudo cargar el original en el editor. Los archivos del respaldo siguen intactos.')),20000)
  if(signal?.aborted){abort();return}
  signal?.addEventListener('abort',abort,{once:true});check()
 })
}
async function restoreBackupFolder(){
 if(working.value||voiceActive.value||!longSupported)return
 stopNarration();stopSelection();working.value=true;stage.value='Leyendo carpeta de respaldo';progress.value=0;controller=new AbortController();const signal=controller.signal
 restoreFolderStatus.value='Selecciona la carpeta nexora-respaldo que contiene proyecto.json.'
 let restored=new Map(),adopted=false
 try{
  const folder=await window.showDirectoryPicker({mode:'read'}),bundle=await readLocalBackup(folder,projectSettings,{signal})
  const {project,settings:s,files,missing}=bundle,restoredLut=readVideoLutProject(project)
  const actual=await probeBackupVideo(files.original,signal)
  if(Math.abs(actual-project.source.duration)>.1)throw new Error('La duración del original no coincide con el respaldo.')
  for(const layer of s.layers)if(layer.type==='image')restored.set(layer.id,await decodeLayer(layer.data))
  if(signal.aborted||disposed)throw new Error('Restauración cancelada.')
  if(!window.confirm('¿Restaurar esta carpeta y sustituir los ajustes actuales? Conserva una copia de tu trabajo actual antes de continuar.'+(missing.length?' Faltan adjuntos: '+missing.join(', ')+'.':''))){restoreFolderStatus.value='Restauración cancelada. No se sustituyó el proyecto.';return}
  if(recoveryAuto.value){working.value=false;try{writeRecovery('auto')}finally{working.value=true}}
  pauseRecovery();selectLocal(files.original);await waitRestoredOriginal(files.original,signal)
  if(signal.aborted||disposed)throw new Error('Restauración cancelada.')
  clearLayers();for(const [id,bitmap] of restored)layerImages.set(id,bitmap);layers.value=s.layers;adopted=true
  stopSelection();start.value=Math.min(duration.value,s.selection.start);end.value=Math.min(duration.value,s.selection.end);clips.value=s.clips.map(c=>({start:c.start,end:Math.min(duration.value,c.end)}))
  for(const [k,v] of Object.entries(projectRefs))v.value=s[k];sceneSelected.value=null;adoptVideoLut(restoredLut)
  musicFile.value=files.musica||null;voiceFile.value=files.narracion||null;logoFile.value=files.logotipo||null;releaseSecondary();effects.value=s.effects;secondaryName.value=typeof project.attachments?.secondary==='string'?project.attachments.secondary.slice(0,255):''
  if(files['segundo-video']){working.value=false;try{loadSecondary(files['segundo-video'],{restore:true})}finally{working.value=true}}
  clearResult();if(preview.value)preview.value.currentTime=start.value
  activeTool.value='project';progress.value=1;error.value='';restoreFolderStatus.value=missing.length?'Proyecto recuperado con adjuntos pendientes: '+missing.join(', ')+'.':'Proyecto recuperado. Revisa el video, el audio y los adjuntos antes de exportar.'
 }catch(e){restoreFolderStatus.value=e.name==='AbortError'?'Selección de carpeta cancelada.':e.message||'No se pudo recuperar el respaldo.';error.value=restoreFolderStatus.value}
 finally{if(!adopted)for(const bitmap of restored.values())bitmap.close();working.value=false;controller=null}
}
function downloadProjectJson(project,name='sensaciones-proyecto.json'){
 const objectUrl=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'})),a=document.createElement('a')
 a.href=objectUrl;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(objectUrl),1000)
}
function saveProject(){
  try{downloadProjectJson(buildRecoveryProject());error.value=''
  }catch(e){error.value=e.message||'No se pudo guardar el proyecto.'}
}
async function openProject(file){
  if(!file||working.value||voiceActive.value)return
  working.value=true;stage.value='Abriendo proyecto';progress.value=0
  const restored=new Map();let adopted=false
  try{
    if(file.size>projectFileLimit)throw new Error('Proyecto demasiado grande.')
    const raw=JSON.parse(await file.text()),s=projectSettings(raw),restoredLut=readVideoLutProject(raw)
    if(!source.value||raw.source.name!==source.value.name||raw.source.size!==source.value.size||Math.abs(raw.source.duration-duration.value)>.1)throw new Error('Selecciona el mismo archivo original antes de abrir este proyecto.')
    if(!window.confirm('¿Restaurar los ajustes del proyecto? Se sustituirán los ajustes actuales y deberás volver a seleccionar el audio, el logotipo y el segundo video.'))return
    pauseRecovery()
    for(const layer of s.layers)if(layer.type==='image')restored.set(layer.id,await decodeLayer(layer.data))
    if(disposed)return
    clearLayers();for(const [id,bitmap] of restored)layerImages.set(id,bitmap);layers.value=s.layers;adopted=true
    stopSelection();start.value=Math.min(duration.value,s.selection.start);end.value=Math.min(duration.value,s.selection.end);clips.value=s.clips.map(c=>({start:c.start,end:Math.min(duration.value,c.end)}))
    for(const [k,v] of Object.entries(projectRefs))v.value=s[k];sceneSelected.value=null;adoptVideoLut(restoredLut)
    musicFile.value=null;voiceFile.value=null;logoFile.value=null;releaseSecondary();effects.value=s.effects;secondaryName.value=typeof raw.attachments?.secondary==='string'?raw.attachments.secondary.slice(0,255):'';clearResult()
    if(preview.value)preview.value.currentTime=start.value
    error.value='';if(raw.attachments?.music||raw.attachments?.voice||raw.attachments?.logo||raw.attachments?.secondary||s.effects.pip.enabled)error.value='Proyecto restaurado. Vuelve a adjuntar los archivos de música, narración, logotipo y segundo video que utilizaste.'
    return true
  }catch(e){error.value=e.message||'No se pudo abrir el proyecto.'}
  finally{if(!adopted)for(const bitmap of restored.values())bitmap.close();working.value=false}
}
const recoveryStorageKey=computed(()=>recoveryKey(props.userId)),recoveryEntries=ref([]),recoveryAuto=ref(false),recoveryStatus=ref(''),recoveryLabel=ref('')
let recoveryTimer=null,recoveryLast=''
function loadRecovery(){recoveryEntries.value=[];if(!recoveryStorageKey.value)return;try{recoveryEntries.value=readRecoveryEntries(localStorage.getItem(recoveryStorageKey.value),projectSettings)}catch(e){recoveryStatus.value=e.message||'No se pudo leer el historial local.'}}
function pauseRecovery(){clearTimeout(recoveryTimer);recoveryTimer=null;recoveryAuto.value=false;recoveryLast=''}
function matchesRecovery(entry){return !!source.value&&sameRecoverySource(entry.project.source,{name:source.value.name,size:source.value.size,duration:duration.value})}
function writeRecovery(kind){
 if(videoLut.value){recoveryStatus.value='Guarda el proyecto JSON para conservar el LUT.';return}
 if(!recoveryStorageKey.value||!source.value||!duration.value||working.value||voiceActive.value||historyApplying||editingClipId.value||montageOpen.value)return
 try{
  const project=buildRecoveryProject(),signature=JSON.stringify(project)
  if(kind==='auto'&&signature===recoveryLast)return
  const entries=readRecoveryEntries(localStorage.getItem(recoveryStorageKey.value),projectSettings)
  const previous=kind==='auto'?entries.find(v=>v.kind==='auto'&&sameRecoverySource(v.project.source,project.source)):null
  const result=storeRecoveryEntry(entries,{id:previous?.id||crypto.randomUUID(),kind,savedAt:Date.now(),label:kind==='version'?recoveryLabel.value:'',project},projectSettings)
  localStorage.setItem(recoveryStorageKey.value,result.text);recoveryEntries.value=result.entries
  if(kind==='auto')recoveryLast=signature
  recoveryStatus.value='Guardado local · '+new Date().toLocaleTimeString()
  if(kind==='version')recoveryLabel.value=''
 }catch(e){recoveryStatus.value=e.message||'No se pudo guardar localmente. Descarga el JSON.';if(kind==='auto')pauseRecovery()}
}
function saveRecoveryVersion(){writeRecovery('version')}
function scheduleRecovery(){
 clearTimeout(recoveryTimer);recoveryTimer=null
 if(videoLut.value||!recoveryAuto.value||!source.value||!duration.value||working.value||voiceActive.value||historyApplying||editingClipId.value||montageOpen.value)return
 recoveryTimer=setTimeout(()=>{recoveryTimer=null;writeRecovery('auto')},1200)
}
async function restoreRecovery(entry){
 if(!matchesRecovery(entry)||working.value||voiceActive.value||editingClipId.value)return
 if(recoveryAuto.value)writeRecovery('auto')
 pauseRecovery()
 const file=new File([JSON.stringify(entry.project)],'nexora-recovery.json',{type:'application/json'})
 const restored=await openProject(file)
 if(restored)recoveryStatus.value='Versión restaurada. Revisa los ajustes y vuelve a adjuntar los archivos externos. Activa el guardado automático si deseas continuar.'
 else recoveryStatus.value='La restauración no se completó. Revisa el aviso del editor.'
}
function downloadRecovery(entry){downloadProjectJson(entry.project,'nexora-version-'+entry.id+'.json')}
function deleteRecovery(entry){
 if(working.value||!recoveryStorageKey.value||!window.confirm('¿Eliminar esta versión local? No se borrarán tus originales ni publicaciones.'))return
 try{const current=readRecoveryEntries(localStorage.getItem(recoveryStorageKey.value),projectSettings),next=current.filter(v=>v.id!==entry.id);localStorage.setItem(recoveryStorageKey.value,JSON.stringify(next));recoveryEntries.value=next;if(entry.kind==='auto'&&matchesRecovery(entry))pauseRecovery();recoveryStatus.value='Versión eliminada.'}catch(e){recoveryStatus.value=e.message}
}
watch(recoveryStorageKey,()=>{pauseRecovery();recoveryStatus.value='';loadRecovery()},{immediate:true})
watch([recoveryAuto,historySnapshot,imageSignature,musicFile,voiceFile,logoFile,secondaryFile,working,voiceActive,montageOpen,editingClipId],scheduleRecovery,{flush:'post'})
function addClip(){if(clips.value.length<12&&end.value-start.value>=.5&&queuedDuration.value+end.value-start.value<=300)clips.value=[...clips.value,{start:start.value,end:end.value}]}
function splitClip(){if(clips.value.length<=10&&current.value-start.value>=.5&&end.value-current.value>=.5&&queuedDuration.value+end.value-start.value<=300)clips.value=[...clips.value,{start:start.value,end:current.value},{start:current.value,end:end.value}]}
function moveClip(i,delta){const next=[...clips.value];if(i+delta<0||i+delta>=next.length)return;[next[i],next[i+delta]]=[next[i+delta],next[i]];clips.value=next}
function removeClip(i){clips.value=clips.value.filter((_,j)=>j!==i)}
function resetColor(){clearVideoLut();brightness.value=1;contrast.value=1;saturation.value=1;hue.value=0;filter.value='normal';filterIntensity.value=100;visualEffects.value=[]}
let controller=null,selectionPlaying=false
function clearResult(){if(result.value)resultStale.value=true}
function discardResult(){if(resultUrl.value)URL.revokeObjectURL(resultUrl.value);resultUrl.value='';result.value=null;resultStale.value=false;downloadRequested.value=false}
function confirmDiscardResult(){if(!result.value)return true;return window.confirm(downloadRequested.value?'¿Confirmas que tu descarga terminó correctamente y deseas retirar esta copia del editor?':'El video exportado aún no se ha descargado. ¿Deseas retirarlo sin conservar una copia?')}
function closeResult(){if(confirmDiscardResult())discardResult()}
function requestClose(){if(working.value||voiceActive.value)return;if((source.value||result.value||montageRef.value?.hasLocalWork())&&!window.confirm('Antes de salir, descarga el video editado y guarda el proyecto JSON. Los archivos originales y las exportaciones no se guardan automáticamente. ¿Confirmas que conservaste lo necesario y deseas cerrar?'))return;emit('close')}
function warnBeforeLeave(e){if(!source.value&&!result.value&&!montageRef.value?.hasLocalWork())return;e.preventDefault();e.returnValue=''}
onMounted(()=>window.addEventListener('beforeunload',warnBeforeLeave))
function setSource(file){if(recoveryAuto.value)writeRecovery('auto');pauseRecovery();clearVideoLut();sceneKeys.value=[];sceneSelected.value=null;editingClipId.value=null;pendingClipRange=null;selectionPlaying=false;preview.value?.pause();if(url.value)URL.revokeObjectURL(url.value);clearResult();source.value=file;soundCues.value=[];selectedSoundCue.value=null;soundCueNotice.value='';clips.value=[];duration.value=0;start.value=0;end.value=0;current.value=0;playing.value=false;url.value=file?URL.createObjectURL(file):''}
function openVideoPicker(){
 if(working.value)return
 activeTool.value='media';mobileActionsOpen.value=false
 if(mobileView.value==='preview')mobileView.value='tools'
 // Keep the picker invocation synchronous with the trusted click (mobile browsers).
 const picker=videoFilePicker.value
 if(typeof picker?.pickFiles==='function')picker.pickFiles()
 else{mobileView.value='tools';error.value='Selecciona el archivo desde el panel Medios.'}
}
function selectLocal(file){if(file&&(!Number.isFinite(file.size)||file.size<=0||file.size>localVideoLimit||!['video/mp4','video/webm'].includes(file.type))){error.value='Selecciona un MP4 o WebM de hasta 2 GiB.';return}editingClipId.value=null;pendingClipRange=null;error.value='';localFile.value=file;setSource(file)}
function metadata(){const d=preview.value?.duration;if(!Number.isFinite(d)||d<=0){error.value='No se pudo determinar la duración del video. Prueba el archivo original.';return}duration.value=d;start.value=0;end.value=d;current.value=0;activeTool.value=pendingClipRange?'color':pendingWorkspaceTool!=='media'?pendingWorkspaceTool:'templates';pendingWorkspaceTool='media';applyPendingRange();nextTick(()=>{syncAudio();renderMonitor()})}
function format(n){const s=Math.round(Math.max(0,n)*10)/10;return Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0')}
function stopSelection(){selectionPlaying=false;preview.value?.pause();pauseMixPreview()}
function setStart(n){if(!Number.isFinite(n))return;stopSelection();start.value=Math.min(Math.max(0,n),Math.max(0,end.value-.5));if(preview.value)preview.value.currentTime=start.value;clearResult()}
function setEnd(n){if(!Number.isFinite(n))return;stopSelection();end.value=Math.min(duration.value,Math.max(start.value+.5,n));if(preview.value)preview.value.currentTime=end.value;clearResult()}
function changeRange(r){stopSelection();if(r.max-r.min<.5)return;const movedStart=Math.abs(r.min-start.value)>.001;start.value=r.min;end.value=r.max;if(preview.value)preview.value.currentTime=movedStart?r.min:r.max;clearResult()}
function reset(){stopSelection();start.value=0;end.value=duration.value;if(preview.value)preview.value.currentTime=0;clearResult()}
function updateTime(){if(!preview.value)return;current.value=preview.value.currentTime;if(selectionPlaying&&current.value>=end.value){stopSelection();preview.value.currentTime=end.value}}
async function playSelection(){if(!preview.value)return;preview.value.currentTime=start.value;preview.value.playbackRate=speed.value;selectionPlaying=true;soundLibraryRef.value?.stop();voicePlayer.value?.pause();retryMixPreview();prepareMixPreview();try{const v=preview.value,eq=enablePreviewEq();await eq;if(preview.value!==v)return;await v.play()}catch{selectionPlaying=false;error.value='No se pudo reproducir la selección.'}}
const longPlan=computed(()=>{try{return longExportPlan(start.value,end.value,duration.value,speed.value,longPartSeconds.value)}catch{return null}})
function openLongExport(){if(working.value||voiceActive.value)return;if(videoLut.value){error.value='La exportación larga con LUT aún no está habilitada. Usa la exportación normal o retira el LUT.';return}if(height.value===2160){error.value='Para una exportación larga, selecciona 360p, 480p, HD o Full HD.';return;}stopSelection();longExportOpen.value=true}
async function runLongExport(){
 if(videoLut.value){longStatus.value='La exportación larga con LUT aún no está habilitada.';return}
 if(height.value===2160){longStatus.value='Selecciona 360p, 480p, HD o Full HD para exportación larga.';return}
 if(working.value||voiceActive.value||!longSupported||!longPlan.value||!source.value)return
 const single=longMode.value!=='parts',creative=longMode.value==='creative'
 if(creative&&clips.value.length){longStatus.value='Retira o guarda la secuencia antes de exportar un solo original en modo creativo.';return}
 if(creative&&(effects.value.pip.enabled||soundCues.value.length)){longStatus.value='El modo creativo largo no admite segundo video ni efectos de sonido temporizados. Guarda tu proyecto y desactívalos, o utiliza la exportación normal.';return}
 if(!window.confirm(creative?'Exportar el recorte con títulos, capas, música y narración en un único archivo experimental. ¿Continuar?':'Se exportará el recorte básico del archivo original '+(single?'en un único archivo (experimental)':'en partes independientes')+'. Los elementos avanzados del proyecto no se incluirán. ¿Continuar?'))return
 const plan=longPlan.value,file=source.value,settings={speed:speed.value,maxHeight:height.value,silent:silent.value,volume:volume.value,options:{format:formatMode.value,fit:fit.value,filter:filter.value,filterIntensity:filterIntensity.value,visualEffects:visualEffects.value,brightness:brightness.value,contrast:contrast.value,saturation:saturation.value,hue:hue.value,orientation:orientation.value,equalizer:equalizer.value}}
 if(creative){
  const cues=parseCues();if(!cues){longStatus.value=error.value;return}
  try{const {layerImages:unusedImages,...visual}=layerOptions();void unusedImages;Object.assign(settings,{longCreative:true,options:{...settings.options,...visual,secondaryVideo:null,effects:cleanEffects(effects.value),layers:cleanLayers(layers.value),cues,titleAnimation:titleAnimation.value,cameraZoom:cameraZoom.value,cameraX:cameraX.value,cameraY:cameraY.value,title:overlayTitle.value,subtitle:subtitle.value,logoOpacity:logoOpacity.value,transition:transition.value},logoFile:logoFile.value,musicFile:musicFile.value,musicVolume:musicVolume.value,musicLoop:musicLoop.value,voiceFile:voiceFile.value,voiceVolume:voiceVolume.value,voiceOffset:voiceOffset.value});validateLongCreative({...settings,total:plan.total})}catch(e){longStatus.value=e.message;return}
 }
 stopNarration();stopSelection();secondaryNode?.pause();working.value=true;longRunning.value=true;progress.value=0;stage.value=single?'Exportación directa al disco':'Exportación por partes';controller=new AbortController();const signal=controller.signal;longStatus.value='Selecciona una carpeta de destino.'
 try{
  const parent=await window.showDirectoryPicker({mode:'readwrite'});if(signal.aborted||disposed)throw new Error('Exportación cancelada.')
  const folderName='nexora-'+crypto.randomUUID();const folder=await parent.getDirectoryHandle(folderName,{create:true});longFolder.value=folderName;longSaved.value=[];longVerified.value=[];longReceipt.value=''
  async function verifySaved(handle,name,bytes,expectedSeconds){
   longStatus.value='Comprobando archivo guardado: '+name
   const saved=await verifyLongFile(handle,bytes);longSaved.value=[...longSaved.value,name]
   const inspection=await inspectLongVideo(saved,expectedSeconds,{signal});longVerified.value=[...longVerified.value,{name,bytes,expectedSeconds,inspection}]
  }
  if(single){
   const mime=trimMime();if(!mime)throw Error('No hay un formato de exportación compatible.')
   const name='nexora-video.'+(mime.startsWith('video/mp4')?'mp4':'webm'),handle=await folder.getFileHandle(name,{create:true}),writer=await handle.createWritable()
   longStatus.value='Grabando un único archivo directamente en disco…'
   const written=await renderLongToDisk(writer,{source:file,start:plan.parts[0].start,end:plan.parts.at(-1).end,...settings,signal,onProgress:p=>progress.value=p*.95})
   await verifySaved(handle,name,written.bytes,plan.total);progress.value=.98
  }else for(const part of plan.parts){
   if(signal.aborted||disposed)throw new Error('Exportación cancelada.')
   longStatus.value='Exportando parte '+part.index+' de '+plan.parts.length+'…'
   const output=await renderTrim({source:file,start:part.start,end:part.end,...settings,maxBytes:localExportLimit,signal,onProgress:p=>progress.value=(part.index-1+p*.95)/plan.parts.length})
   const name=await writeLongPart(folder,output,part.index,signal);await verifySaved(await folder.getFileHandle(name),name,output.size,part.outputDuration);progress.value=part.index/plan.parts.length*.98
  }
  longReceipt.value=await writeLongReceipt(folder,longVerified.value,{mode:single?'single':'parts',total:plan.total,signal});progress.value=1
  longStatus.value=longVerified.value.every(e=>e.inspection.status==='metadata-ok')?'Archivos guardados y comprobación inicial correcta. Revisa el video y audio completos.':'Archivos guardados. Hay comprobaciones pendientes; revisa las advertencias y reproduce los videos.'
 }catch(e){longStatus.value=(e.name==='AbortError'?'Selección de carpeta cancelada.':e.message||'No se pudo terminar la exportación.')+(single?' El archivo puede existir aunque la comprobación no haya terminado. No elimines el original.':' Las partes que figuran como guardadas se conservan.')}
 finally{working.value=false;longRunning.value=false;controller=null}
}
function cancel(){controller?.abort()}
async function loadRemote(){
  if(working.value)return
  working.value=true;progress.value=0;stage.value='Descargando original';error.value='';controller=new AbortController()
  let reader
  try{
    const path=mediaUrl(props.item?.url)
    if(!path)throw new Error('Archivo no disponible.')
    const response=await fetch(path,{credentials:'same-origin',signal:controller.signal,cache:'no-store'})
    if(!response.ok)throw new Error('No se pudo leer el archivo de la biblioteca.')
    const type=(response.headers.get('Content-Type')||'').split(';')[0]
    if(!['video/mp4','video/webm','application/octet-stream'].includes(type))throw new Error('El archivo recibido no es un video compatible.')
    const total=Number(response.headers.get('Content-Length'))||0
    if(total>262144000||!response.body)throw new Error('El archivo excede el límite del editor.')
    reader=response.body.getReader();let bytes=0;const chunks=[]
    while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>262144000)throw new Error('El archivo excede 250 MiB.');chunks.push(value);if(total)progress.value=Math.min(1,bytes/total)}
    if(!bytes)throw new Error('El archivo está vacío.')
    const mime=type==='video/webm'?'video/webm':type==='video/mp4'?'video/mp4':(props.item?.mime==='video/webm'?'video/webm':'video/mp4')
    const file=new File(chunks,'original.'+(mime==='video/webm'?'webm':'mp4'),{type:mime})
    localFile.value=null;setSource(file)
  }catch(e){error.value=controller.signal.aborted?'Descarga cancelada.':(e instanceof TypeError?'El navegador no pudo leer R2 (CORS). Selecciona el archivo original de tu equipo.':e.message)}
  finally{if(reader)await reader.cancel().catch(()=>{});working.value=false;controller=null}
}
async function generate(){
  stopNarration()
  if(voiceActive.value){error.value='Detén la grabación antes de exportar.';return}
  if(effects.value.pip.enabled&&!secondaryReady.value){error.value='Selecciona un segundo video válido antes de exportar.';activeTool.value='effects';return}
  secondaryNode?.pause()
  if(working.value||!source.value)return
  if(voiceFile.value&&voiceOffset.value>=totalDuration.value){error.value='La narración queda fuera de la duración final. Ajusta su posición.';activeTool.value='audio';return}
  if(soundCueOutOfRange.value){error.value='Mueve o retira los efectos fuera de la duración del montaje.';activeTool.value='audio';return}
  const cues=parseCues();if(!cues)return
  if(!confirmDiscardResult())return
  stopSelection();clearResult();error.value='';working.value=true;progress.value=0;stage.value='Exportando edición';controller=new AbortController()
  try{const output=await renderTrim({source:source.value,start:start.value,end:end.value,segments:clips.value.length?clips.value:undefined,speed:speed.value,options:{...layerOptions(),effects:cleanEffects(effects.value),secondaryVideo:null,layers:cleanLayers(layers.value),cues,titleAnimation:titleAnimation.value,format:formatMode.value,fit:fit.value,filter:filter.value,filterIntensity:filterIntensity.value,visualEffects:visualEffects.value,brightness:brightness.value,contrast:contrast.value,saturation:saturation.value,hue:hue.value,cameraZoom:cameraZoom.value,cameraX:cameraX.value,cameraY:cameraY.value,title:overlayTitle.value,subtitle:subtitle.value,logoOpacity:logoOpacity.value,transition:transition.value},secondaryFile:effects.value.pip.enabled?secondaryFile.value:null,logoFile:logoFile.value,musicFile:musicFile.value,musicVolume:musicVolume.value,musicLoop:musicLoop.value,voiceFile:voiceFile.value,voiceVolume:voiceVolume.value,voiceOffset:voiceOffset.value,soundCues:cleanSoundCues(soundCues.value),maxHeight:height.value,silent:silent.value,volume:volume.value,maxBytes:localExportLimit,signal:controller.signal,onProgress:v=>progress.value=v});discardResult();result.value=output;resultUrl.value=URL.createObjectURL(output)}
  catch(e){error.value=e.message||'No se pudo exportar el video.'}
  finally{working.value=false;controller=null}
}
function download(){if(!result.value)return;const a=document.createElement('a');a.href=resultUrl.value;a.download=result.value.name;a.click();downloadRequested.value=true}
function useResult(){if(result.value&&!resultStale.value&&result.value.size<=props.maxBytes&&window.confirm('El borrador todavía no está guardado en el servidor. Descarga primero una copia y confirma que la tienes antes de continuar. ¿Deseas continuar al formulario?'))emit('result',result.value)}
onMounted(()=>{if(props.initialFile)selectLocal(props.initialFile);const entry=workspaceTool(props.initialTool);if(['montage','thumbnail','brand'].includes(entry)){pendingWorkspaceTool='media';nextTick(()=>{if(entry==='montage')openMontage();else if(entry==='thumbnail')openThumbnail();else openBrandKit()})}})
watch([voiceFile,voiceVolume,voiceOffset,soundCues,speed,titleAnimation,captions,height,silent,volume,clips,transition,formatMode,fit,filter,filterIntensity,visualEffects,brightness,contrast,saturation,hue,overlayTitle,subtitle,logoFile,logoOpacity,musicFile,musicVolume,musicLoop,cameraZoom,cameraX,cameraY],clearResult)
let monitorTime=0,clipHint=null,drag=null,monitorLogo=null,logoRevision=0,disposed=false
let previewEq=null,eqUnavailableVideo=null
let cuePreview=null,musicPreview=null,voicePreview=null,cuePreviewFailed=false,musicPreviewFailed=false,voicePreviewFailed=false
function disposeCuePreview(){cuePreview?.dispose();cuePreview=null;cuePreviewFailed=false}
function disposeMusicPreview(){musicPreview?.dispose();musicPreview=null;musicPreviewFailed=false}
function disposeVoiceMix(){voicePreview?.dispose();voicePreview=null;voicePreviewFailed=false}
function pauseMixPreview(){cuePreview?.pause();musicPreview?.pause();voicePreview?.pause()}
function retryMixPreview(){cuePreviewFailed=false;musicPreviewFailed=false;voicePreviewFailed=false;cuePreview?.retry();musicPreview?.retry();voicePreview?.retry();previewMixNotice.value=''}
function prepareMixPreview(){
 if(!previewMixEnabled.value||showOriginal.value||working.value||voiceActive.value||narrationPlaying.value||montageOpen.value)return
 if(!cuePreview&&!cuePreviewFailed&&soundCues.value.length&&!soundCueOutOfRange.value&&totalDuration.value>=.5&&totalDuration.value<=300){
  try{cuePreview=createPreviewTrack(new Blob([mixSoundCues(soundCues.value,totalDuration.value)],{type:'audio/wav'}),()=>{previewMixNotice.value='No se pudieron escuchar los efectos. Vuelve a reproducir o verifica la exportación.'})}catch{cuePreviewFailed=true;previewMixNotice.value='No se pudo preparar la vista previa de efectos.'}
 }
 if(!musicPreview&&!musicPreviewFailed&&musicFile.value){try{musicPreview=createPreviewTrack(musicFile.value,()=>{previewMixNotice.value='No se pudo escuchar la música. Vuelve a reproducir o verifica la exportación.'})}catch{musicPreviewFailed=true;previewMixNotice.value='No se pudo preparar la música.'}}
 if(!voicePreview&&!voicePreviewFailed&&voiceFile.value){try{voicePreview=createPreviewTrack(voiceFile.value,()=>{previewMixNotice.value='No se pudo escuchar la narración. Vuelve a reproducir o verifica la exportación.'})}catch{voicePreviewFailed=true;previewMixNotice.value='No se pudo preparar la narración.'}}
}
function syncMixPreview(){
 const v=preview.value
 if(!v||v.paused||v.seeking||!previewMixEnabled.value||showOriginal.value||working.value||voiceActive.value||narrationPlaying.value||montageOpen.value||document.hidden){pauseMixPreview();return}
 const sequence=clips.value.length?clips.value:[{start:start.value,end:end.value}]
 const time=previewOutputTime(sequence,v.currentTime,speed.value,clipHint)
 if(time===null){pauseMixPreview();return}
 prepareMixPreview();cuePreview?.sync(time,1);musicPreview?.sync(time,musicVolume.value,musicLoop.value);voicePreview?.sync(time>=voiceOffset.value?time-voiceOffset.value:null,voiceVolume.value,false)
}
watch([soundCues,totalDuration],()=>{if(playing.value)stopSelection();disposeCuePreview();previewMixNotice.value=''})
watch(musicFile,()=>{if(playing.value)stopSelection();disposeMusicPreview();previewMixNotice.value=''})
watch(voiceFile,()=>{if(playing.value)stopSelection();disposeVoiceMix();previewMixNotice.value=''})
watch(source,()=>{disposeCuePreview();disposeMusicPreview();disposeVoiceMix();previewMixNotice.value=''})
watch([playing,previewMixEnabled,showOriginal,working,voiceActive,narrationPlaying,montageOpen],()=>{if(!playing.value||!previewMixEnabled.value||showOriginal.value||working.value||voiceActive.value||narrationPlaying.value||montageOpen.value)pauseMixPreview()})
function handleMixVisibility(){if(document.hidden){pauseMixPreview();if(!working.value&&!voiceActive.value)stopSelection()}}
onMounted(()=>document.addEventListener('visibilitychange',handleMixVisibility))
function releasePreviewEq(){const graph=previewEq;previewEq=null;graph?.dispose()}
async function enablePreviewEq(){
 const v=preview.value;if(!v||eqUnavailableVideo===v)return
 if(previewEq&&previewEq.video!==v)releasePreviewEq()
 try{if(!previewEq)previewEq=createPreviewEqualizer(v,eqBands,equalizer.value);await previewEq.resume()}catch{eqUnavailableVideo=v;error.value='No se pudo activar la escucha del ecualizador. Los ajustes se aplicarán al exportar.'}
}
function syncAudio(){const v=preview.value;if(v){v.muted=silent.value;v.volume=volume.value;v.playbackRate=speed.value;v.preservesPitch=true}}
watch(equalizer,value=>{previewEq?.update(value)},{deep:true})
watch(preview,v=>{if(previewEq&&previewEq.video!==v)releasePreviewEq();if(eqUnavailableVideo!==v)eqUnavailableVideo=null})
function seekSource(value){if(!preview.value||!Number.isFinite(value))return;pauseMixPreview();clipHint=null;selectionPlaying=false;preview.value.currentTime=Math.max(0,Math.min(duration.value,value));current.value=preview.value.currentTime}
async function togglePlayback(){const v=preview.value;if(!v)return;if(!v.paused){stopSelection();return}selectionPlaying=false;syncAudio();soundLibraryRef.value?.stop();voicePlayer.value?.pause();retryMixPreview();prepareMixPreview();try{await enablePreviewEq();if(preview.value!==v)return;await v.play()}catch{error.value='No se pudo iniciar la reproducción.'}}
let scrubPointer=null
function seekTimeline(event){if(working.value||voiceActive.value)return;const rect=event.currentTarget.getBoundingClientRect();if(rect.width>0)seekSource((event.clientX-rect.left)/rect.width*duration.value)}
function startTimelineScrub(event){if(event.pointerType==='mouse'||working.value||voiceActive.value||scrubPointer!==null||!event.isPrimary)return;scrubPointer=event.pointerId;stopSelection();event.currentTarget.setPointerCapture(event.pointerId);seekTimeline(event)}
function moveTimelineScrub(event){if(scrubPointer===event.pointerId)seekTimeline(event)}
function endTimelineScrub(event){if(scrubPointer!==event.pointerId)return;scrubPointer=null;if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)}
function stepTimeline(direction,event){if(!working.value&&!voiceActive.value){stopSelection();seekSource(current.value+direction*(event.shiftKey?5:1))}}
function clearClipDrag(){draggedClip.value=null;dropClip.value=null}
function startClipDrag(event,index){
 if(working.value||voiceActive.value||clips.value.length<2||!clips.value[index]||!event.dataTransfer){event.preventDefault();return}
 draggedClip.value=index;dropClip.value=null
 event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(index))
}
function overClipDrag(event,index){
 if(draggedClip.value===null||working.value||voiceActive.value||!clips.value[index])return
 event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='move';dropClip.value=index
}
function leaveClipDrag(index){if(dropClip.value===index)dropClip.value=null}
function dropClipDrag(event,index){
 if(draggedClip.value===null)return
 event.preventDefault();const from=draggedClip.value;clearClipDrag();reorderTimelineClip(from,index)
}
function reorderTimelineClip(from,to){
 if(working.value||voiceActive.value||!Number.isInteger(from)||!Number.isInteger(to)||from===to||!clips.value[from]||!clips.value[to])return
 stopSelection();clips.value=moveMontage(clips.value,from,to);clipHint=null;clearResult();jumpClip(to);selectedFragmentIndex.value=to;activeTool.value='trim'
 clipMoveNotice.value='Fragmento '+(from+1)+' movido a la posición '+(to+1)+'.'
}
watch(source,()=>{clearClipDrag();clipMoveNotice.value=''})
function selectTimelineFragment(index){
 if(working.value||voiceActive.value)return
 jumpClip(index);selectedFragmentIndex.value=clips.value.length?index:null;fragmentNotice.value='';activeTool.value='trim'
}
function editSelectedFragment(operation,value){
 if(working.value||voiceActive.value||!selectedFragment.value)return
 try{
  const result=editTimelineFragment(clips.value,selectedFragmentIndex.value,operation,value,duration.value)
  flushEditHistory();stopSelection();clips.value=result.clips;selectedFragmentIndex.value=result.index;clearResult();jumpClip(result.index);flushEditHistory()
  fragmentNotice.value='Fragmento actualizado. Revisa la vista previa.'
 }catch(e){fragmentNotice.value=e.message}
}
function jumpClip(index){const clip=(clips.value.length?clips.value:[{start:start.value,end:end.value}])[index];if(clip){stopSelection();seekSource(clip.start);clipHint=index}}
watch(activeTool,()=>{mobileActionsOpen.value=false;if(typeof window!=='undefined'&&window.matchMedia('(max-width:760px)').matches)mobileView.value='tools';else if(mobileView.value==='preview')mobileView.value='tools';nextTick(()=>{if(inspector.value)inspector.value.scrollTop=0})})
function fullscreenMonitor(){const node=monitorCanvas.value?.parentElement;if(node?.requestFullscreen)node.requestFullscreen().catch(()=>{error.value='No se pudo ampliar el monitor.'})}
function renderMonitor(event=null,captureCanvas=null){
  const v=preview.value,c=captureCanvas||monitorCanvas.value
  if(!v||!c||v.readyState<2||!v.videoWidth||!v.videoHeight)return
  const [ow,oh]=outputSize(...orientationDimensions(v.videoWidth,v.videoHeight,showOriginal.value?{}:orientation.value),height.value,showOriginal.value?'original':formatMode.value)
  const [w,h]=captureCanvas?[ow,oh]:previewDimensions(ow,oh,videoLut.value?'balanced':previewQuality.value)
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const ctx=c.getContext('2d',{alpha:false});if(!ctx)return
  if(showOriginal.value){secondaryNode?.pause();drawComposition(ctx,v,{fit:'contain'});return}
  const sequence=clips.value.length?clips.value:[{start:start.value,end:end.value}]
  let offset=0,at=Math.max(0,(v.currentTime-start.value)/speed.value),fade=0
  const hinted=clipHint!==null&&sequence[clipHint]&&v.currentTime>=sequence[clipHint].start&&v.currentTime<=sequence[clipHint].end?clipHint:null
  for(const [index,clip] of sequence.entries()){
    if((hinted===null||hinted===index)&&v.currentTime>=clip.start&&v.currentTime<=clip.end){
      const delta=v.currentTime-clip.start,length=clip.end-clip.start
      at=(offset+delta)/speed.value
      fade=transitionAt(transition.value,delta/speed.value,length/speed.value)
      break
    }
    offset+=clip.end-clip.start
  }
  monitorTime=Math.min(totalDuration.value,at);outputClock.value=monitorTime
  syncSecondary(secondaryNode,effects.value.pip,monitorTime,playing.value&&!working.value,()=>{error.value='No se pudo reproducir el segundo video.'})
  try{drawComposition(ctx,v,{...layerOptions(),transition:transition.value,fit:fit.value,filter:filter.value,filterIntensity:filterIntensity.value,visualEffects:visualEffects.value,brightness:brightness.value,contrast:contrast.value,saturation:saturation.value,hue:hue.value,cameraZoom:cameraZoom.value,cameraX:cameraX.value,cameraY:cameraY.value,title:overlayTitle.value,subtitle:subtitle.value,cues:trackCues.value,titleAnimation:titleAnimation.value,logoOpacity:logoOpacity.value},monitorLogo,fade,monitorTime,totalDuration.value)}catch(e){if(captureCanvas)throw e;stopSelection();error.value=e.message||'No se pudo previsualizar el LUT.';return}finally{if(captureCanvas)releaseGpuCubeLut(ctx)}
  if(captureCanvas)return
  if(!working.value&&activeTool.value==='layers'&&selectedLayer.value&&layerActive(selectedLayer.value,monitorTime))drawLayerSelection(ctx,animatedLayer(selectedLayer.value,monitorTime),layerImages.get(selectedLayerId.value))
  if(activeTool.value==='effects'&&!working.value){const e=effects.value[movingEffect.value];if(e.enabled){ctx.save();ctx.strokeStyle='#ff985c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x*w-10,e.y*h);ctx.lineTo(e.x*w+10,e.y*h);ctx.moveTo(e.x*w,e.y*h-10);ctx.lineTo(e.x*w,e.y*h+10);ctx.stroke();ctx.restore()}}
  if(drag&&snapEnabled.value&&!working.value){ctx.save();ctx.strokeStyle='#40d6e6';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.beginPath();if(guides.value.x!==null){ctx.moveTo(guides.value.x*w,0);ctx.lineTo(guides.value.x*w,h)}if(guides.value.y!==null){ctx.moveTo(0,guides.value.y*h);ctx.lineTo(w,guides.value.y*h)}ctx.stroke();ctx.restore()}
  if(!working.value&&activeTool.value==='text'&&anchorMode.value){const x=(anchorMode.value==='title'?titleX.value:captionX.value)*w,y=(anchorMode.value==='title'?titleY.value:captionY.value)*h;ctx.save();ctx.strokeStyle='#ff985c';ctx.lineWidth=2;ctx.strokeRect(x-12,y-12,24,24);ctx.restore()}
}
const brandOpen=ref(false),activeBrand=ref(null),useBrandPalette=ref(true)
const brandLayerOptions=[{label:'Apertura',value:'intro'},{label:'Cierre',value:'outro'},{label:'Rótulo',value:'label'},{label:'Créditos',value:'credits'}]
function openBrandKit(){if(working.value||voiceActive.value||captionBusy.value)return;stopNarration();stopSelection();secondaryNode?.pause();brandOpen.value=true}
function activateBrand(kit){activeBrand.value=kit;resourceColor.value=kit.primary;useBrandPalette.value=true;brandOpen.value=false}
function removeBrand(id){if(activeBrand.value?.id===id)activeBrand.value=null}
function copyBrandTexts(){if(working.value||!productionChoice.value||!activeBrand.value)return;if(!window.confirm('¿Copiar apertura y cierre de la marca al formulario?'))return;productionCopy.value={...productionCopy.value,title:activeBrand.value.opening||activeBrand.value.name,closing:activeBrand.value.closing||activeBrand.value.name}}
function addBrandLayers(kind){
 if(working.value||voiceActive.value||!activeBrand.value)return
 try{const added=brandTextLayers(activeBrand.value,kind,totalDuration.value,layerId);const next=cleanLayers([...layers.value,...added]);flushEditHistory();stopSelection();layers.value=next;selectLayer(added[0].id);seekOutput(added[0].start+Math.min(.15,(added[0].end-added[0].start)/2));clearResult();flushEditHistory();error.value=''}catch(e){error.value=e.message}
}
function applyBrandLogo(){if(working.value||voiceActive.value||!activeBrand.value?.logo)return;try{const file=brandLogoFile(activeBrand.value);if(logoFile.value&&!window.confirm('¿Reemplazar el logotipo actual?'))return;logoFile.value=file;clearResult();error.value=''}catch(e){error.value=e.message}}
const thumbnailOpen=ref(false),thumbnailFrame=ref(null)
function openThumbnail(){
 if(working.value||voiceActive.value||captionBusy.value)return
 stopNarration();stopSelection();secondaryNode?.pause();thumbnailFrame.value=null
 const v=preview.value
 if(v&&v.readyState>=2&&!v.seeking&&v.videoWidth){try{const c=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(v.videoWidth,v.videoHeight));c.width=Math.max(1,Math.round(v.videoWidth*scale));c.height=Math.max(1,Math.round(v.videoHeight*scale));c.getContext('2d').drawImage(v,0,0,c.width,c.height);thumbnailFrame.value=c}catch{/* User can still import a background. */}}
 thumbnailOpen.value=true
}
function captureEditedFrame(){
  const v=preview.value
  if(working.value||voiceActive.value||!v||v.seeking||v.readyState<2){error.value='Espera a que el fotograma esté disponible.';return}
  stopSelection()
  try{
    if(!showOriginal.value&&effects.value.pip.enabled&&(!secondaryReady.value||secondaryNode?.seeking)){error.value='Espera a que se prepare el segundo video.';return}
    const canvas=document.createElement('canvas')
    renderMonitor(null,canvas)
    const name='sensaciones-'+(showOriginal.value?'original':'editado')+'-'+Math.round(current.value*1000)+'ms.png'
    canvas.toBlob(blob=>{if(disposed)return;if(!blob){error.value='No se pudo generar el PNG.';return}const objectUrl=URL.createObjectURL(blob),a=document.createElement('a');a.href=objectUrl;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(objectUrl),1000)},'image/png')
  }catch(e){error.value=e.message||'No se pudo capturar el fotograma.'}
}
function pointerPosition(event){const rect=monitorCanvas.value.getBoundingClientRect();return {x:Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width)),y:Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height))}}
function pointerDown(event){
  if(working.value||showOriginal.value||event.button!==0)return
  const canvas=monitorCanvas.value,p=pointerPosition(event)
  if(activeTool.value==='text'&&anchorMode.value){drag={pointer:event.pointerId,anchor:anchorMode.value,dx:0,dy:0};stopSelection();canvas.setPointerCapture(event.pointerId);pointerMove(event);return}
  if(activeTool.value==='effects'){const type=movingEffect.value,e=effects.value[type];if(!e.enabled)return;stopSelection();drag={pointer:event.pointerId,effect:type,dx:p.x-e.x,dy:p.y-e.y};canvas.setPointerCapture(event.pointerId);return}
  if(activeTool.value!=='layers')return
  const id=hitLayer(canvas.getContext('2d'),layers.value,layerImages,monitorTime,p.x*canvas.width,p.y*canvas.height)
  if(!id){selectedLayerId.value=null;renderMonitor();return}
  selectLayer(id);stopSelection();const l=selectedLayer.value,pose=layerTransform(l,monitorTime);const target=l.keyframes?.length?ensureKey(l,monitorTime):l;if(!target)return;drag={pointer:event.pointerId,id,dx:p.x-pose.x,dy:p.y-pose.y,keyTime:target===l?null:target.time};canvas.setPointerCapture(event.pointerId)
}
function pointerMove(event){
  if(!drag||drag.pointer!==event.pointerId||working.value)return
  const p=pointerPosition(event),sx=snapPosition(Math.max(0,Math.min(1,p.x-drag.dx)),snapEnabled.value),sy=snapPosition(Math.max(0,Math.min(1,p.y-drag.dy)),snapEnabled.value),x=sx.value,y=sy.value;guides.value={x:sx.guide,y:sy.guide}
  if(drag.effect){const e=effects.value[drag.effect];e.x=x;e.y=y}
  else if(drag.anchor){if(drag.anchor==='title'){titleX.value=x;titleY.value=y}else{captionX.value=x;captionY.value=y}}
  else{const l=layers.value.find(l=>l.id===drag.id);if(l){const target=drag.keyTime===null?l:l.keyframes?.find(k=>k.time===drag.keyTime);if(target){target.x=x;target.y=y}}}
  renderMonitor()
}
function pointerEnd(event){if(drag?.pointer===event.pointerId){drag=null;guides.value={x:null,y:null};renderMonitor()}}
watch([layers,titleX,titleY,titleSize,captionX,captionY,captionSize],()=>{clearResult();nextTick(renderMonitor)},{deep:true})
watch([selectedLayerId,activeTool,anchorMode,working,activeKeyTime],()=>nextTick(renderMonitor))
watch(movingEffect,()=>nextTick(renderMonitor))
watch(effects,()=>{clearResult();nextTick(renderMonitor)},{deep:true})
watch(playing,value=>{if(!value){secondaryNode?.pause();nextTick(renderMonitor)}})
const monitorLoop=createPreviewLoop({active:()=>!disposed&&playing.value&&!working.value&&!montageOpen.value&&!document.hidden,draw:()=>{renderMonitor();syncMixPreview()},mode:()=>previewQuality.value,request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id)})
function refreshMonitorLoop(){monitorLoop.sync();if(!document.hidden&&!working.value&&!montageOpen.value)nextTick(renderMonitor)}
watch([playing,working,montageOpen,previewQuality],refreshMonitorLoop)
watch([videoLut,lutIntensity],()=>{clearResult();showOriginal.value=false;nextTick(renderMonitor)})
watch([orientation,equalizer],()=>{clearResult();nextTick(renderMonitor)},{deep:true})
watch(sceneKeys,()=>{clearResult();nextTick(renderMonitor)},{deep:true})
watch([showOriginal,height,formatMode,fit,filter,filterIntensity,visualEffects,brightness,contrast,saturation,hue,cameraZoom,cameraX,cameraY,overlayTitle,subtitle,trackCues,titleAnimation,logoOpacity,transition,speed,clips,start,end],()=>nextTick(renderMonitor))
watch([speed,silent,volume],syncAudio)
watch(logoFile,async file=>{const id=++logoRevision;monitorLogo?.close();monitorLogo=null;if(file){try{const bitmap=await createImageBitmap(file);if(disposed||id!==logoRevision){bitmap.close();return}if(bitmap.width*bitmap.height>16000000){bitmap.close();error.value='Logotipo demasiado grande.';return}monitorLogo=bitmap}catch{error.value='No se pudo abrir el logotipo.'}}renderMonitor()})
onMounted(()=>{document.addEventListener('visibilitychange',refreshMonitorLoop);refreshMonitorLoop()})
onBeforeUnmount(()=>{window.removeEventListener('beforeunload',warnBeforeLeave);document.removeEventListener('visibilitychange',handleMixVisibility);disposeCuePreview();disposeMusicPreview();disposeVoiceMix();cancelFrames();if(recoveryAuto.value)writeRecovery('auto');pauseRecovery();releasePreviewEq();clearTimeout(historyTimer);disposed=true;stopNarration();window.speechSynthesis?.removeEventListener?.('voiceschanged',refreshNarrationVoices);cancelCaption();cancelVoice();clearVoicePreview();++waveRevision;++logoRevision;document.removeEventListener('visibilitychange',refreshMonitorLoop);monitorLoop.dispose();if(monitorCanvas.value)releaseGpuCubeLut(monitorCanvas.value.getContext('2d'));monitorLogo?.close();releaseSecondary();clearLayers();cancel();stopSelection();if(url.value)URL.revokeObjectURL(url.value);discardResult()})
</script>
<style scoped>
.editor{width:min(100%,980px);max-width:980px!important;background:#16161c;color:#fff;border:1px solid #ffffff20}.editor-header{display:flex;justify-content:space-between;align-items:start;gap:12px;padding:24px}.eyebrow{color:#ff9b6a;font-size:11px;font-weight:800;letter-spacing:.18em}.editor h2{font-size:30px;line-height:1.1;margin:10px 0}.editor h3{font-size:20px;line-height:1.2}.editor p{color:#bab9c0;line-height:1.6;margin:8px 0}.editor-content{display:grid;gap:14px;padding:0 24px 24px}.editor video{display:block;width:100%;max-height:52vh;background:black;border-radius:10px}.source,.timeline-head,.progress-label{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.timeline{position:relative;height:32px;border:1px solid #45434b;background:repeating-linear-gradient(90deg,#292930 0 19px,#3a3940 19px 20px);border-radius:6px;overflow:hidden}.selected{position:absolute;top:0;bottom:0;background:#ff681e55;border:2px solid #ff681e}.cursor{position:absolute;top:0;bottom:0;width:2px;background:#fff}.controls{display:grid;grid-template-columns:1fr 1fr;gap:12px}.options{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.options .q-select{min-width:200px;flex:1}.volume{display:flex;align-items:center;gap:16px}.volume .q-slider{flex:1}.note{font-size:12px}.result{background:#222229;padding:16px;border-radius:12px;display:grid;gap:12px}.progress{display:grid;gap:6px}@media(max-width:600px){.editor-header,.editor-content{padding:16px}.controls{grid-template-columns:1fr}.volume{flex-direction:column;align-items:stretch}}
.lab-panel{background:#202027;padding:18px;border:1px solid #ffffff16;border-radius:12px;display:grid;gap:12px}.lab-panel h3{margin:0;color:#ffb38b}.clip-row{display:flex;align-items:center;gap:8px;background:#292931;padding:9px;border-radius:8px;flex-wrap:wrap}.clip-row strong{flex:1}.clip-row span{font-size:12px;color:#aaa}
.track-board{display:grid;gap:8px;border:1px solid #ffffff15;border-radius:10px;background:#121217;padding:12px}.track{display:grid;grid-template-columns:105px minmax(0,1fr);gap:8px;align-items:center}.track>span{font-size:11px;color:#c4c4cb}.track-lane{position:relative;height:25px;background:#2a2a30;border-radius:4px;overflow:hidden}.video-lane{display:flex;gap:2px}.track-video,.track-audio,.track-music,.track-text,.track-caption{min-width:0;display:grid;place-items:center;overflow:hidden;white-space:nowrap;color:white;font-size:10px;border-radius:3px;height:100%}.track-video{background:#a74621}.track-audio{background:#296b60}.track-music{background:#435c95}.track-text{background:#7b4c8e}.track-caption{position:absolute;background:#8b6826}.caption-check{color:#8be8b8!important}

.pro-workspace{width:100vw!important;max-width:100vw!important;height:100dvh!important;max-height:100dvh!important;border:0;border-radius:0!important;display:flex;flex-direction:column;overflow:hidden!important;background:#101014}.pro-workspace .editor-header{padding:10px 20px;align-items:center;background:#19191f;border-bottom:1px solid #ffffff12;flex-shrink:0}.editor-brand h2{font-size:21px;margin:3px 0}.head-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.head-time{font-size:12px;color:#aaa}.tool-tabs{flex-shrink:0;display:flex;gap:4px;padding:7px 12px;border-bottom:1px solid #ffffff12;background:#19191f;overflow-x:auto}.tool-tabs button{background:transparent;color:#babac2;border:0;padding:9px 13px;border-radius:7px;display:flex;align-items:center;gap:7px;white-space:nowrap;cursor:pointer;font:inherit;font-size:13px}.tool-tabs button.active{background:#ff681e23;color:#ffac80}.editor-error{flex-shrink:0}.work-grid{flex:1;min-height:0;display:grid;grid-template-columns:minmax(270px,320px) minmax(0,1fr);overflow:hidden}.inspector{min-height:0;overflow-y:auto;background:#1b1b21;border-right:1px solid #ffffff16;padding:14px;scrollbar-color:#555 #1b1b21}.tool-panel{display:grid;gap:12px}.tool-panel>h3{margin:0 0 4px;color:#ffb38b}.inspector .lab-panel{padding:0;border:0;background:none;gap:12px}.inspector .controls{grid-template-columns:1fr}.inspector .volume{flex-direction:column;align-items:stretch;gap:0}.inspector .options{gap:6px}.inspector .options .q-btn{font-size:12px}.monitor{min-width:0;min-height:0;display:flex;flex-direction:column;padding:12px 18px;gap:7px;overflow:hidden}.monitor-head,.monitor-footer,.dock-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.monitor-footer{color:#aaa;font-size:11px}.monitor-stage{position:relative;min-height:0;flex:1;display:flex;align-items:center;justify-content:center;background:#050506;border:1px solid #ffffff12;border-radius:8px;overflow:hidden}.monitor-stage canvas{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}.monitor-stage:fullscreen{background:#000}.pro-workspace .source-video{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;max-height:none}.empty-monitor{text-align:center;color:#ff985c}.monitor-controls{display:flex;align-items:center;gap:10px;font-size:12px}.monitor-controls .q-slider{flex:1;min-width:0}.monitor-note{font-size:11px;margin:0!important}.timeline-dock{flex-shrink:0;max-height:34vh;display:flex;flex-direction:column;min-height:0;border-top:1px solid #ffffff20;background:#19191f;padding:8px 16px}.dock-scroll{overflow:auto;min-height:0;padding:4px 0;scrollbar-color:#555 #19191f}.timeline-dock .track-board{margin-top:3px;padding:7px;gap:4px}.timeline-dock .track-lane{height:20px}.timeline-dock .timeline{height:19px}.timeline-dock .track-board .note{display:none}.timeline-dock .timeline-head{font-size:12px}.export-tray{position:absolute;z-index:5;right:16px;top:105px;width:min(480px,calc(100% - 32px));max-height:70vh;overflow:auto;background:#23232a;border:1px solid #ffffff25;border-radius:12px;padding:14px;box-shadow:0 12px 40px #0008}.export-tray video{max-height:34vh}.export-tray .result{padding:0}.export-tray h3{margin:0}.head-actions .q-btn{font-size:12px}@media(max-width:760px){.pro-workspace .editor-header{padding:8px}.head-time{display:none}.editor-brand h2{font-size:16px}.head-actions{gap:3px}.head-actions .q-btn{font-size:11px}.work-grid{grid-template-columns:1fr;grid-template-rows:minmax(140px,1fr) minmax(110px,.8fr)}.monitor{grid-row:1;padding:6px 10px}.inspector{grid-row:2;border-right:0;border-top:1px solid #ffffff16;padding:10px}.timeline-dock{max-height:27vh;padding:6px 10px}.monitor-note{display:none}.tool-tabs button{padding:7px 9px;font-size:11px}.dock-top .q-btn{font-size:10px}}
.timeline-dock .timeline{cursor:pointer}.track-video{border:0;cursor:pointer}.track-video:hover{background:#d3612e}.track-video:focus-visible,.tool-tabs button:focus-visible{outline:2px solid #ffb38b;outline-offset:-2px}
.track-overlay{position:absolute;height:100%;background:#8453a0;color:white;border:0;border-radius:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;font-size:10px}.track-overlay.selected{outline:2px solid #ff985c;outline-offset:-2px}.layer-list{display:grid;gap:5px}.layer-list button{display:flex;gap:8px;align-items:center;padding:10px;border:1px solid #ffffff16;border-radius:6px;background:#25252c;color:#eee;cursor:pointer;text-align:left}.layer-list button span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.layer-list button.chosen{border-color:#ff681e;background:#ff681e20}.color-pick{display:flex;align-items:center;justify-content:space-between;color:#ddd}.monitor-stage canvas.draggable{touch-action:none;cursor:move}
.motion-panel{display:grid;gap:9px;background:#24242b;border-radius:8px;padding:10px}.motion-panel h4{font-size:13px;color:#ffb38b;margin:0;font-weight:700}.resource-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:8px 0}.resource-grid button,.key-list button{border:1px solid #ffffff20;background:#292930;color:#ff9b68;border-radius:6px;padding:8px;cursor:pointer}.resource-grid button{display:grid;justify-items:center;gap:5px;font-size:10px}.resource-grid button:disabled,.key-list button:disabled{opacity:.4;cursor:default}.key-list{display:grid;gap:4px;max-height:170px;overflow:auto}.key-list button{display:flex;justify-content:space-between}.key-list button.chosen{border-color:#ff681e;background:#ff681e22}
.track-key{position:absolute;top:50%;transform:translate(-50%,-50%);color:#ffd59b;font-size:10px;pointer-events:none;text-shadow:0 1px 2px #000}
.workflow-editor{position:relative}.workflow-strip{display:flex;align-items:center;gap:8px;padding:6px 18px;background:#25231f;border-bottom:1px solid #ff681e22;color:#efb58e;font-size:12px;flex-shrink:0}.workflow-strip span{flex:1}.workflow-editor .tool-tabs{background:#1b1b22;padding:8px 14px;gap:5px}.workflow-editor .tool-tabs button{border:1px solid transparent}.workflow-editor .tool-tabs button.active{border-color:#ff681e44}.workflow-editor .inspector{scrollbar-width:thin}.workflow-editor .monitor-stage{box-shadow:inset 0 0 0 1px #ffffff08}.workflow-editor .editor-header{min-height:57px}@media(max-width:760px){.workflow-strip{padding:5px 8px;font-size:10px}}
.camera-panel{display:grid;gap:6px;padding:12px;background:#25252d;border:1px solid #ffffff14;border-radius:8px}.camera-panel h4{font-size:13px;margin:0;color:#ffb38b}
.audio-wave{width:100%;background:#111116;border:1px solid #ffffff16;border-radius:6px;display:block}.audio-tools{margin-top:8px}
.wave-track svg{width:100%;height:100%;display:block}.wave-track{overflow:hidden}
.preset-grid,.look-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.preset-grid button,.look-grid button,.intro-grid button{display:grid;gap:6px;justify-items:center;background:#23232a;border:1px solid #ffffff18;border-radius:8px;padding:9px;color:#eee;font-size:11px;cursor:pointer}.preset-grid button:hover,.look-grid button:hover,.intro-grid button:hover{border-color:#ff985c}.preset-grid button:disabled,.look-grid button:disabled,.intro-grid button:disabled{opacity:.45;cursor:default}.look-swatch{display:block;width:100%;aspect-ratio:16/9;border-radius:4px;background:linear-gradient(150deg,#4a7180,#e4a96f 48%,#253b37 49%,#13282b)}.look-cinema{filter:sepia(.45) contrast(1.2)}.look-night{filter:hue-rotate(35deg) brightness(.65)}.look-mono{filter:grayscale(1)}.look-vivid{filter:saturate(1.8)}.look-soft{filter:contrast(.75) brightness(1.18)}.intro-grid{display:grid;gap:10px}.intro-grid button{justify-items:stretch;text-align:left}.intro-thumb{display:grid;align-content:center;justify-items:center;gap:5px;text-align:center;aspect-ratio:16/8;background:radial-gradient(ellipse at 70% 20%,#673a28,#121217 75%);font-weight:800;border-radius:5px;padding:5px}.intro-thumb small{font-size:8px;letter-spacing:1px;color:#fff}.intro-grid button>span:last-child{color:#ff985c}.track-scene{height:100%;background:#554967;border-radius:4px}.scene-marker{position:absolute;top:50%;transform:translate(-50%,-50%);border:0;background:none;color:#ffd19d;cursor:pointer;padding:0 3px;font-size:13px;z-index:2}
.timeline-zoom{display:flex;align-items:center;gap:4px;color:#c2c2c9;font-size:11px}.timeline-zoom .q-btn{color:#ff985c}.dock-scroll>div{min-width:100%}
.orientation-actions,.eq-presets{display:grid;grid-template-columns:1fr 1fr;gap:6px}.orientation-actions .q-btn,.eq-presets .q-btn{font-size:11px}.eq-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px 0}.eq-band{display:grid;justify-items:center;gap:4px;color:#c6c6d0;font-size:11px}.eq-band .q-slider{height:105px}.eq-band strong{color:#ffb38b}.eq-band small{color:#9797a3}
.workspace-grip,.dock-grip{display:none}.dock-grip span,.workspace-grip span{background:#757580;border-radius:8px}.workspace-grip:focus-visible,.dock-grip:focus-visible{outline:2px solid #ff985c;outline-offset:-2px}@media(min-width:900px){.work-grid.adjustable-grid{grid-template-columns:minmax(240px,var(--inspector-width)) 8px minmax(0,1fr)}.workspace-grip{display:flex;align-items:center;justify-content:center;background:#1d1d24;cursor:col-resize;touch-action:none}.workspace-grip span{width:3px;height:35px}.timeline-dock.adjustable-dock{height:min(var(--dock-height),45vh);max-height:45vh;position:relative}.dock-grip{display:flex;align-items:center;justify-content:center;height:12px;cursor:row-resize;touch-action:none;flex-shrink:0}.dock-grip span{width:40px;height:3px}.workspace-grip:hover,.dock-grip:hover{background:#ff681e33}}
.production-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.production-card{display:flex;align-items:flex-start;gap:3px;min-width:0;background:#27272e;border:1px solid #ffffff20;border-radius:8px;padding:4px}.production-grid .production-pick{display:grid;justify-items:start;text-align:left;gap:6px;flex:1;min-width:0;border:1px solid transparent;background:transparent;color:#fff;padding:7px;border-radius:6px;cursor:pointer}.production-grid .production-pick.chosen{border-color:#ff985c;background:#ff681e20}.production-grid .production-pick:disabled{opacity:.5;cursor:default}.production-card>.q-btn{flex:0 0 auto;margin-top:1px}.production-grid small{font-size:10px;color:#b9b9c1;line-height:1.4}.production-grid .production-pick .q-icon{color:#ff985c}.format-tag{font-size:10px;color:#ffb38b;border:1px solid #ff985c44;border-radius:4px;padding:2px 4px}.production-fields{display:grid;gap:8px;padding:10px;border:1px solid #ffffff20;border-radius:8px}
.personal-presets,.personal-save{display:grid;gap:8px;padding:10px;border:1px solid #ffffff20;border-radius:8px;background:#222229}.personal-heading,.personal-row{display:flex;align-items:center;justify-content:space-between;gap:5px}.personal-heading span{font-size:11px;color:#aaa}.personal-row .q-btn:first-child{min-width:0;flex:1;justify-content:flex-start}.personal-row .q-btn:first-child :deep(.q-btn__content){overflow-wrap:anywhere;justify-content:flex-start}.personal-row .q-btn{font-size:12px}
.quick-clip{display:grid;gap:10px;border-color:#ff780044;background:#1c1c23}.quick-head{display:flex;align-items:center;gap:10px}.quick-head h4{font-size:14px;font-weight:650;line-height:1.4;margin:0}.quick-lengths{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.quick-summary{display:grid;gap:4px;padding:10px;border-radius:7px;background:#ff780012;border:1px solid #ff780044}.quick-summary span,.quick-summary small{font-size:11px;color:#ccc}
.silence-panel{border-color:#ff780044!important;display:grid;gap:9px}.silence-panel h4{font-size:14px;margin:0}.silence-summary{display:grid;gap:5px;border:1px solid #ff780044;background:#ff780012;border-radius:7px;padding:10px}.silence-summary span{font-size:11px;color:#ccc}.silence-ranges{display:grid;max-height:180px;overflow:auto}
.caption-assistant{display:grid;gap:9px;border-color:#ff780044!important}
.narration-panel{display:grid;gap:9px;border-color:#ff780044!important}
.resource-colors{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px}.resource-colors label{display:flex;align-items:center;gap:6px;font-size:12px}.resource-colors input{width:36px;height:26px;background:transparent;border:0}
.brand-tools{display:grid;gap:6px;border-color:#ff780044!important}
.recovery-panel{display:grid;gap:8px;border-color:#ff780044!important}.recovery-row{display:flex;align-items:center;gap:3px;border-top:1px solid #ffffff20;padding:6px 0}.recovery-row>div{flex:1;min-width:0;display:grid;gap:3px;overflow-wrap:anywhere}.recovery-row strong{font-size:12px}.recovery-row small{font-size:10px;color:#bbb}

/* Nexora creative workspace: local font stack, clear visual hierarchy, no remote fonts. */
.workflow-editor{font-family:"Aptos","Segoe UI Variable","Segoe UI",system-ui,sans-serif;font-size:13px;letter-spacing:.005em;background:#111216}
.workflow-editor .editor-header,.workflow-editor .tool-tabs,.workflow-editor .timeline-dock{background:#191a20;border-color:#ffffff14}
.workflow-editor .editor-brand{min-width:0;max-width:min(44vw,440px)}
.workflow-editor .editor-brand h2{font-family:"Trebuchet MS","Segoe UI",system-ui,sans-serif;font-weight:650;font-size:20px;letter-spacing:-.035em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.editor-byline{font-size:11px;color:#a9a9b4;margin:0}
.workflow-editor .tool-tabs{align-items:end;gap:12px;padding:8px 16px}
.tool-group{display:grid;gap:4px;flex-shrink:0;border-right:1px solid #ffffff14;padding-right:10px}
.tool-group>span{font-size:9px;letter-spacing:.11em;color:#a6a6b2;padding-left:8px}
.tool-group>div{display:flex;gap:3px}
.workflow-editor .tool-tabs button{padding:8px 9px;border-radius:6px;font-size:12px}
.workflow-editor .tool-tabs button.active{background:#ff985c18;color:#ffbc96;border-color:#ff985c60}
.workflow-editor .inspector{background:#1a1b21;padding:14px 16px}
.inspector-intro{border-bottom:1px solid #ffffff18;margin-bottom:16px;padding:0 0 10px;display:grid;gap:4px}
.inspector-intro small{font-size:9px;color:#a9a9b4;letter-spacing:.12em}
.inspector-intro strong{font-size:15px;color:#f1f0ee;font-weight:650}
.workflow-editor .tool-panel>h3,.workflow-editor .lab-panel h3{font-size:14px;letter-spacing:-.02em;color:#f4efea;font-weight:650}
.workflow-editor .note{line-height:1.55;color:#b8b9c3}
.workflow-editor .monitor{background:#111216}
.workflow-editor .monitor-stage{border-color:#ffffff22;background:#08090b}
.workflow-editor .empty-monitor{color:#f2eae3;max-width:290px;padding:12px}
.empty-monitor h3{font-size:20px;font-weight:650;letter-spacing:-.04em;line-height:1.2;margin:10px 0}
.empty-monitor p{font-size:12px;line-height:1.5;color:#b9b9c4;margin:0 0 16px}
.trim-first{background:#24252c!important;border:1px solid #ffffff18!important;padding:12px!important;border-radius:9px}
.trim-times{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.trim-times>div{display:grid;gap:3px;font-variant-numeric:tabular-nums}
.trim-times small{color:#b8b9c3;font-size:10px}.trim-times strong{font-size:12px;color:#f9e9df}
.silence-expansion{border:1px solid #ffffff19;border-radius:8px}
.filter-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}
.filter-heading h4{font-size:13px;margin:0}.filter-heading small{font-size:10px;color:#b8b9c3}
.filter-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.filter-gallery button{display:grid;gap:5px;text-align:left;padding:5px;border:1px solid #ffffff25;border-radius:7px;color:#e6e5e9;background:#22232a;font:inherit;font-size:11px;cursor:pointer}
.filter-gallery button.chosen{border-color:#ff985c;background:#ff985c17}
.filter-gallery button:disabled{opacity:.5;cursor:default}
.filter-gallery button:focus-visible{outline:2px solid #ffb38b;outline-offset:2px}
.filter-sample{display:block;aspect-ratio:16/9;border-radius:4px;background:radial-gradient(ellipse at 70% 25%,#f5bd80 0 12%,transparent 13%),linear-gradient(150deg,#647e9a 0 42%,#ba8263 43% 56%,#325b53 57% 75%,#1f3838 76%)}
.filter-sample[data-look="cinema"]{filter:contrast(1.25) saturate(.8)}
.filter-sample[data-look="warm"]{filter:sepia(.45) saturate(1.25)}
.filter-sample[data-look="mono"]{filter:grayscale(1)}
.filter-sample[data-look="vivid"]{filter:saturate(1.7)}
.filter-sample[data-look="vhs"]{filter:contrast(.8) saturate(.7);box-shadow:inset 0 0 0 2px #a4a0b8}
.filter-sample[data-look="glitch"]{filter:hue-rotate(35deg) saturate(1.8)}
.filter-sample[data-look="vignette"]{box-shadow:inset 0 0 20px 7px #000b}
.filter-sample[data-look="lightleak"]{box-shadow:inset 20px 0 24px #ff895e99}
.filter-sample[data-look="dream"]{filter:contrast(.75) brightness(1.15)}
.timeline-readout{color:#ffbf9c;font-variant-numeric:tabular-nums;font-size:12px}.timeline-readout small{color:#b2b3bf}
.workflow-editor .timeline-dock .track-lane{border-radius:4px;background:#30313a}
.workflow-editor .timeline-dock .track-video{border-radius:4px;color:#fff;background:#a84c2b}
.workflow-editor .timeline-dock .track-video:hover{background:#bd613e}
@media(max-width:760px){.editor-byline{display:none}.workflow-editor .tool-tabs{padding:6px 8px;gap:8px}.tool-group>span{font-size:8px}.workflow-editor .editor-brand h2{font-size:15px}.workflow-editor .inspector{padding:9px 12px}.inspector-intro{margin-bottom:8px}.empty-monitor h3{font-size:15px}.empty-monitor p{display:none}}

.workflow-editor .timeline-dock .track-video{display:flex;align-items:center;justify-content:center;gap:5px;overflow:hidden;min-width:0;white-space:nowrap;font-variant-numeric:tabular-nums;border:1px solid #f0b29430}
.workflow-editor .timeline-dock .track-video[draggable="true"]{cursor:grab}
.workflow-editor .timeline-dock .track-video.clip-dragging{opacity:.45;cursor:grabbing}
.workflow-editor .timeline-dock .track-video.clip-drop-target{outline:2px solid #ffcca6;outline-offset:-2px;background:#bb6945}
.clip-number{font-weight:700}.clip-length{font-size:9px;color:#ffdec9;overflow:hidden;text-overflow:ellipsis}
.timeline-tip{font-size:11px;color:#b9bac5;line-height:1.4;margin:6px 0}

.workflow-editor .timeline-dock .track-lane.video-lane{height:42px}
.workflow-editor .timeline-dock .track-video{position:relative;isolation:isolate;height:100%;padding:0;justify-content:flex-start;background:#493127}
.clip-filmstrip{position:absolute;inset:0;display:flex;overflow:hidden;z-index:-1;background:#493127}
.clip-filmstrip img{min-width:0;flex:1;width:0;height:100%;object-fit:cover;opacity:.85;pointer-events:none}
.clip-meta{display:flex;align-items:center;gap:5px;min-width:0;max-width:100%;margin:3px;padding:3px 5px;background:#101116cc;border-radius:4px;color:white}
.workflow-editor .timeline-dock .track-video:focus-visible{outline:2px solid #ffbd95;outline-offset:-2px}
@media(max-width:760px){.workflow-editor .timeline-dock .track-lane.video-lane{height:34px}}

.fragment-inspector{display:grid;gap:10px;padding:12px;background:#25262e;border:1px solid #ff985c70;border-radius:9px}
.fragment-head{display:flex;align-items:center;justify-content:space-between;gap:6px}.fragment-head small{font-size:9px;color:#ffb38b;letter-spacing:.08em}.fragment-head h3{margin:3px 0;font-size:16px}.fragment-time{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fragment-actions{display:flex;flex-wrap:wrap;gap:5px}.workflow-editor .timeline-dock .track-video.clip-active{outline:2px solid #ffb38b;outline-offset:-2px}.fragment-inspector .note{margin:0}

.sound-cue-head{display:flex;align-items:center;gap:5px;justify-content:space-between}.sound-cue-head strong{flex:1;font-size:12px}.sound-cue-head small{color:#b9b9c2}.sound-cue{display:grid;gap:8px;padding:9px;border:1px solid #ffffff24;border-radius:7px;background:#202127}.sound-cue.chosen{border-color:#ff985c}.workflow-editor .sound-cue-block{background:#987036;color:#fff;min-width:4px}.timed-sounds .note{margin:0}

.preview-audio-controls{display:grid;gap:4px;padding:9px 10px;border:1px solid #ffffff24;border-radius:7px;background:#22232a}.preview-audio-controls .note{margin:0;line-height:1.5}

.voice-mix-controls{display:grid;gap:8px;padding:9px;border:1px solid #ffffff22;border-radius:8px}.workflow-editor .voice-track{background:#735b92;color:#fff;min-width:4px}

.graphic-filters{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0}.resource-colors{flex-wrap:wrap}.resource-colors .graphic-swatch{width:19px;height:19px;padding:0;border:1px solid #ffffff50;border-radius:50%;cursor:pointer}.graphic-swatch[aria-pressed="true"]{outline:2px solid #ff985c;outline-offset:2px}.graphic-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.graphic-card{min-width:0;display:flex;flex-direction:column;align-items:stretch;background:#22232a;border:1px solid #ffffff20;border-radius:7px;overflow:hidden}.graphic-gallery .graphic-add{border:0;border-radius:0;background:transparent;color:#e9e9ee;min-width:0;padding:6px;line-height:1.4}.graphic-preview{display:grid;place-items:center;width:100%;height:65px;background:repeating-conic-gradient(#393a43 0 25%,#2e2f37 0 50%) 50%/14px 14px;border-radius:5px}.graphic-preview img{width:60px;height:60px;object-fit:contain}.graphic-card>.q-btn{align-self:flex-end;margin:0 4px 3px}.graphic-add:focus-visible{outline:2px solid #ff985c;outline-offset:-2px}.resource-panel .note{margin:6px 0}

.long-export-dialog{width:min(600px,95vw);background:#22232b;border:1px solid #ffffff25}.long-export-dialog h3{font-size:20px;margin:6px 0}.long-export-dialog p{font-size:13px;line-height:1.6;color:#dedee4}.long-export-banner{background:#684024;color:#fff0de;border-radius:7px;margin:8px 0;font-size:12px}.long-summary,.long-saved{display:grid;gap:6px;padding:12px;margin:8px 0;border:1px solid #ffffff20;border-radius:8px}.long-summary span,.long-saved small{font-size:12px;color:#dedee4}.long-saved{max-height:150px;overflow:auto;overflow-wrap:anywhere}

.filter-sample[data-look="super8"]{filter:sepia(.35) contrast(1.2);box-shadow:inset 0 0 12px #15100b}.filter-sample[data-look="disposable"]{filter:brightness(1.12) saturate(1.3);box-shadow:inset 10px 0 16px #f78254}.filter-sample[data-look="camcorder"]{filter:saturate(.7) contrast(.8);box-shadow:inset 0 0 0 2px #8c9ba8}.filter-sample[data-look="filmmono"]{filter:grayscale(1) contrast(1.3)}.filter-sample[data-look="filmwarm"]{filter:sepia(.3) saturate(1.3)}.filter-sample[data-look="instant"]{filter:contrast(.8) brightness(1.1);box-shadow:inset 0 0 10px #9a6849}.text-design-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.text-design-grid button{display:grid;gap:4px;padding:6px;background:#292a32;color:#ddd;border:1px solid #ffffff25;border-radius:7px;font-size:10px;cursor:pointer}.text-design-grid button.chosen{border-color:#ff985c}.text-design-grid span{font-size:24px;font-weight:800;color:#ffb37e}.text-design-grid [data-design="neon"]{color:white;text-shadow:0 0 8px #ff6eaf}.text-design-grid [data-design="editorial"]{font-family:serif;border-bottom:2px solid #ffb37e}.text-design-grid [data-design="retro"]{text-shadow:3px 3px #7c412d}.text-design-grid [data-design="pill"]{background:#111;border-radius:7px}.text-design-grid [data-design="impact"]{-webkit-text-stroke:1px #fff;color:#b65b35}

.mobile-workspace-switch{display:none}@media(max-width:760px){.mobile-workspace-switch{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px 8px;background:#1b1b22;border-bottom:1px solid #ffffff16;flex-shrink:0}.mobile-workspace-switch button{display:flex;justify-content:center;align-items:center;gap:4px;min-height:34px;background:#292a32;color:#ddd;border:1px solid transparent;border-radius:6px;font:inherit;font-size:11px;cursor:pointer}.mobile-workspace-switch button.chosen{color:#ffb38b;border-color:#ff985c66;background:#ff985c12}.mobile-workspace-switch button:focus-visible{outline:2px solid #ff985c}.workflow-editor.mobile-view-preview .work-grid{grid-template-rows:minmax(0,1fr)}.workflow-editor.mobile-view-preview .inspector,.workflow-editor.mobile-view-preview .panel-grip{display:none}.workflow-editor.mobile-view-preview .monitor{grid-row:1;min-height:0}.workflow-editor.mobile-view-preview .timeline-dock{max-height:25dvh}.workflow-editor.mobile-view-tools .work-grid{grid-template-rows:minmax(100px,.48fr) minmax(0,1fr)}.workflow-editor.mobile-view-tools .timeline-dock{display:none}.workflow-editor.mobile-view-tools .monitor{grid-row:1}.workflow-editor.mobile-view-tools .inspector{grid-row:2;min-height:0}.workflow-editor .editor-brand{min-width:0;overflow:hidden}.workflow-editor .editor-brand h2{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:45vw}.workflow-editor .head-actions{justify-content:flex-end}.workflow-editor .monitor-controls{gap:5px}.workflow-editor .monitor-controls .q-btn{min-width:32px;min-height:32px}.workflow-editor .tool-tabs button{min-height:36px}.workflow-editor .export-tray{top:90px;max-height:calc(100dvh - 105px)}}
.preview-quality{min-width:112px;max-width:150px}.preview-quality :deep(.q-field__native){font-size:11px}@media(max-width:760px){.preview-quality{min-width:95px;max-width:116px}.preview-quality :deep(.q-field__control){min-height:32px;height:32px}}

/* Premium workspace: larger controls, stable viewport, no change to rendering logic. */
.workflow-editor .editor-header{background:#17181d;border-bottom:1px solid #ffffff18}.workflow-editor .editor-brand{min-width:0}.workflow-editor .editor-brand h2{font-weight:650;letter-spacing:-.025em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:34vw}.workflow-editor .head-actions .q-btn{min-height:38px}.workflow-editor .tool-tabs{scrollbar-width:thin}.workflow-editor .tool-tabs button{min-height:42px;border-radius:8px}.workflow-editor .inspector{background:#1a1b21;scrollbar-width:thin}.workflow-editor .timeline-dock{background:#18191e;border-top:1px solid #ffffff18}.workflow-editor .timeline-dock .q-btn{min-height:38px}.workflow-editor .monitor-head{gap:8px;flex-wrap:wrap}.workflow-editor button:focus-visible{outline:2px solid #ffb187;outline-offset:2px}
@media(max-width:760px){.workflow-editor .editor-header{padding:8px 10px;gap:7px;align-items:flex-start;flex-wrap:wrap}.workflow-editor .editor-brand h2{max-width:85vw;font-size:16px}.workflow-editor .head-actions{max-width:100%;overflow-x:auto;flex-wrap:nowrap;justify-content:flex-start;scrollbar-width:thin;gap:5px;padding-bottom:3px}.workflow-editor .head-actions .q-btn{flex-shrink:0;min-height:44px}.workflow-editor .tool-tabs button{min-height:44px}.workflow-editor .mobile-workspace-switch button{min-height:44px;font-size:12px}.workflow-editor .timeline-dock{padding-bottom:env(safe-area-inset-bottom,0px)}.workflow-editor .timeline-dock .track-lane.video-lane{height:40px}.workflow-editor .inspector{padding:12px 10px}.workflow-editor .monitor-head{padding:6px 8px}.workflow-editor .timeline-dock .q-btn{min-height:40px}.workflow-editor .workflow-strip{flex-wrap:wrap;padding:6px 10px}.workflow-editor .workflow-strip span{min-width:120px}}
@media(max-height:540px) and (max-width:1000px){.workflow-editor .editor-header{padding-block:5px}.workflow-editor .editor-brand .eyebrow{display:none}.workflow-editor .head-actions .q-btn{min-height:36px}.workflow-editor .mobile-workspace-switch button{min-height:34px}.workflow-editor .tool-tabs button{min-height:36px}}
.touch-scrub{touch-action:pan-y;cursor:ew-resize}.touch-scrub:focus-visible{outline:2px solid #ffb187;outline-offset:3px}@media(pointer:coarse){.workflow-editor .touch-scrub{min-height:44px}.workflow-editor .timeline-zoom .q-btn{min-width:44px;min-height:44px}.workflow-editor .dock-scroll{overscroll-behavior-x:contain}}

.mobile-editor-actions{display:none}
/* In portrait, monitor and timeline are the main workspace; tools live at the thumb edge. */
@media(max-width:760px){
 .mobile-first-editor.pro-workspace{width:100%;height:100dvh!important;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
 .mobile-first-editor .editor-header{order:0;position:relative;padding:6px 8px;min-height:56px;flex-wrap:nowrap;align-items:center}
 .mobile-first-editor .editor-brand{flex:1;min-width:0}.mobile-first-editor .editor-brand h2{font-size:14px;max-width:100%;margin:3px 0}.mobile-first-editor .editor-brand .eyebrow{font-size:9px;letter-spacing:.04em}
 .mobile-editor-actions{display:flex;gap:2px;align-items:center;flex-shrink:0}.mobile-editor-actions .q-btn{min-height:44px;min-width:40px;padding:4px 7px;font-size:12px}
 .mobile-first-editor .head-actions:not(.mobile-actions-open){display:none}
 .mobile-first-editor .head-actions.mobile-actions-open{position:absolute;z-index:15;top:100%;left:6px;right:6px;display:flex;flex-wrap:wrap;padding:10px;gap:5px;background:#252730;border:1px solid #ffffff28;border-radius:12px;max-height:45dvh;overflow:auto;box-shadow:0 8px 20px #0008}
 .mobile-first-editor .workflow-strip{order:1;max-height:72px;overflow:auto;flex-shrink:0}
 .mobile-first-editor .editor-error{order:2;max-height:96px;overflow:auto}
 .mobile-first-editor .work-grid{order:3;flex:1;min-height:0;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(110px,.85fr) minmax(0,1fr)}
 .mobile-first-editor .monitor{grid-row:1;padding:6px 8px;gap:4px}.mobile-first-editor .inspector{grid-row:2;padding:10px;min-width:0}
 .mobile-first-editor.mobile-view-balanced .inspector,.mobile-first-editor.mobile-view-balanced .panel-grip{display:none}.mobile-first-editor.mobile-view-balanced .work-grid{grid-template-rows:minmax(0,1fr)}
 .mobile-first-editor:not(:has(.timeline-dock)).mobile-view-balanced .inspector{display:block}.mobile-first-editor:not(:has(.timeline-dock)).mobile-view-balanced .work-grid{grid-template-rows:minmax(100px,.65fr) minmax(0,1fr)}
 .mobile-first-editor .timeline-dock{order:4;max-height:28dvh;min-height:0;overflow:auto;flex-shrink:0}
 .mobile-first-editor .mobile-workspace-switch{order:5;padding:4px 8px;grid-template-columns:repeat(3,minmax(0,1fr));background:#17191f}.mobile-first-editor .mobile-workspace-switch button{min-height:42px}.mobile-first-editor .mobile-workspace-switch .chosen{background:#16d3d61b;color:#16d3d6;border-color:#16d3d666}
 .mobile-first-editor .tool-tabs{order:6;flex-shrink:0;max-height:76px;padding:5px 8px;gap:8px;overscroll-behavior-x:contain;scrollbar-width:thin}.mobile-first-editor .tool-group>span{display:none}.mobile-first-editor .tool-group>div{display:flex;gap:4px}.mobile-first-editor .tool-tabs button{min-height:50px;min-width:68px;display:grid;justify-items:center;align-content:center;gap:3px;padding:4px 8px;font-size:10px}.mobile-first-editor .tool-tabs button.active{color:#16d3d6;background:#16d3d61c;border-color:#16d3d650}
 .mobile-first-editor .monitor-head{padding:0;gap:4px;flex-wrap:nowrap}.mobile-first-editor .monitor-head>strong{font-size:11px}.mobile-first-editor .monitor-head .q-btn{font-size:10px;padding-inline:5px}.mobile-first-editor .preview-quality{min-width:82px;max-width:100px}.mobile-first-editor .monitor-controls .q-btn{min-width:44px;min-height:44px}.mobile-first-editor .monitor-controls span{font-size:10px;white-space:nowrap}.mobile-first-editor .monitor-footer{display:none}
 .mobile-first-editor .inspector .q-field,.mobile-first-editor .inspector .q-btn,.mobile-first-editor .tool-panel>*{min-width:0;max-width:100%}.mobile-first-editor .inspector .q-btn{min-height:44px}.mobile-first-editor .inspector .options .q-select{min-width:min(100%,160px)}
 .mobile-first-editor .export-tray{z-index:16;top:58px;max-height:calc(100dvh - 150px);overflow:auto}
}
@media(max-width:760px) and (max-height:560px){.mobile-first-editor .tool-tabs{max-height:58px}.mobile-first-editor .tool-tabs button{min-height:44px}.mobile-first-editor.mobile-view-tools .work-grid{grid-template-rows:minmax(80px,.4fr) minmax(0,1fr)}.mobile-first-editor .timeline-dock{max-height:24dvh}}
</style>
