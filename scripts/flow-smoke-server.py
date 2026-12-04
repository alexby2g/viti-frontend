#!/usr/bin/env python3
import json, os, pathlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT=pathlib.Path.cwd()/"dist"/"spa"
PORT=int(os.environ.get("VITI_FLOW_SMOKE_PORT","4174"))
TOKEN="e2e-token-viti"
GOOGLE_KEY="fixtureKey12345678901234567890"
GOOGLE_SAVED=False
GOOGLE_PATH="/api/v1/sensaciones/studio/integrations/google"
PLAN={"id":1,"codigo":"basico-1800","nombre":"VITI Inicial","descripcion":"Plan E2E","precio_proyecto":1800,"precio_mensual":89,"precio_anual":890,"dias_prueba":14,"modulos":[],"max_usuarios":3,"max_aplicaciones":1}
PUBLIC_DATA={"data":{"id":999,"codigo":"SOL-E2E","estado":"borrador","draft_revision":0,"titulo":"Sistema demo VITI","resumen":"Prueba E2E","plan_viti_id":1,"forma_pago_preferida":"50_50","frecuencia_suscripcion_preferida":"mensual","declaracion_aceptada":False,"declaracion_nombre":"Cliente E2E","declaracion_fecha":"2026-08-13","acuerdo_comercial_requerido":True,"acuerdo_comercial_aceptado":False,"acuerdo_comercial_nombre":"Cliente E2E","acuerdo_comercial_fecha":"2026-08-13","cliente":{"id":1,"nombre":"Cliente E2E","telefono":"70000000","whatsapp":"70000000","ciudad":"Santa Cruz","direccion":"Zona E2E"},"empresa":{"id":1,"nombre_comercial":"Empresa E2E","actividad":"Servicios técnicos","telefono":"70000000","whatsapp":"70000000","ciudad":"Santa Cruz","direccion":"Zona E2E"},"cuestionario":{"id":1,"secciones":[{"id":1,"nombre":"Configuración","preguntas":[{"id":12,"numero":12,"pregunta":"¿Cuántas personas usarán el sistema?","tipo":"numero","ayuda":None,"opciones":[]},{"id":17,"numero":17,"pregunta":"¿Qué funciones necesitas?","tipo":"seleccion_multiple","ayuda":None,"opciones":["Registro de clientes","Órdenes de trabajo","Agenda o calendario","Otro"]}]}]},"respuestas":[],"plan_viti":PLAN,"planes_disponibles":[PLAN]}}
ADMIN_USER={"id":77,"nombre":"Super","apellido":"Admin","usuario":"superadmin_e2e","rol":"superadmin","estado":"activo","cliente_id":None,"foto_url":None}
CLIENT_USER={"id":88,"nombre":"Cliente","apellido":"Multiempresa","usuario":"cliente_multi_e2e","rol":"cliente","estado":"activo","cliente_id":288,"foto_url":None,"cliente":{"id":288,"nombre":"Cliente Multiempresa E2E","foto_url":None}}
CLIENT_BUSINESSES={"data":[
    {"id":301,"nombre_comercial":"Negocio Auth A","rol":"propietario","features":{"modulos_efectivos":["inicio","agenda","ordenes","clientes"],"usuarios":{"usados":1,"maximo":3,"restantes":2,"alcanzado":False},"aplicaciones":{"usados":1,"maximo":1,"restantes":0,"alcanzado":True}}},
    {"id":302,"nombre_comercial":"Negocio Auth B","rol":"propietario","features":{"modulos_efectivos":["inicio","agenda","ordenes"],"usuarios":{"usados":1,"maximo":3,"restantes":2,"alcanzado":False},"aplicaciones":{"usados":0,"maximo":1,"restantes":1,"alcanzado":False}}}
]}
CLIENT_APPS={"data":[{"id":401,"nombre":"Electrofrío E2E","estado_servicio":"activa","estado_mensaje":"Aplicación lista para trabajar","version":"1.0","ruta":"/mi-apps/electrofrio/inicio","empresa":{"id":301,"nombre_comercial":"Negocio Auth A"},"catalogo":{"clave":"electrofrio","nombre":"Electrofrío","icono":"ac_unit"},"suscripcion":None,"es_externa":False}]}
ADMIN_REQUEST={"data":{"id":501,"codigo":"SOL-AUTH-E2E","empresa_id":101,"cliente_id":201,"cuestionario_id":1,"plan_viti_id":1,"titulo":"Solicitud autenticada E2E","resumen":"Prueba del panel administrativo","estado":"en_revision","prioridad":"alta","created_at":"2026-08-13T20:00:00-04:00","forma_pago_preferida":"50_50","frecuencia_suscripcion_preferida":"mensual","acuerdo_comercial_aceptado":True,"acuerdo_comercial_nombre":"Cliente Admin E2E","acuerdo_comercial_fecha":"2026-08-13","declaracion_aceptada":True,"declaracion_nombre":"Cliente Admin E2E","declaracion_fecha":"2026-08-13","workflow":{"actual":"en_revision","permitidos":["aprobada","rechazada","cerrada"],"catalogo":["borrador","en_revision","aprobada","rechazada","convertida","cerrada"]},"empresa":{"id":101,"nombre_comercial":"Empresa Auth E2E","actividad":"Servicios técnicos"},"cliente":{"id":201,"nombre":"Cliente Admin E2E","telefono":"71111111"},"plan_viti":PLAN,"cuestionario":{"id":1,"secciones":[]},"respuestas":[],"proyecto":None,"conversacion":None,"archivos":[]}}
BRANDING={"data":{"studio_name":"AGR Studio","product_name":"VITI","product_meaning":"Visión Integral, Tecnología e Innovación","tagline":"Plataforma de proyectos y soluciones digitales","primary_color":"#1565C0","secondary_color":"#43A047","accent_color":"#FB8C00","dark_color":"#071C3B","drawer_color":"#092B55","guide_enabled":True,"guide_position":"right-center"}}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def send_json(self,payload,status=200):
        body=json.dumps(payload).encode(); self.send_response(status); self.send_header("Content-Type","application/json"); self.send_header("Content-Length",str(len(body))); self.end_headers(); self.wfile.write(body)
    def send_file(self,path,ctype):
        body=path.read_bytes(); self.send_response(200); self.send_header("Content-Type",ctype); self.send_header("Content-Length",str(len(body))); self.end_headers(); self.wfile.write(body)
    def client_mode(self):
        referer=self.headers.get("Referer","")
        return "/mi-aplicaciones" in referer or "/mi-negocio" in referer or "/mi-cuenta" in referer
    def public_mode(self):
        referer=self.headers.get("Referer","")
        from urllib.parse import urlsplit
        return urlsplit(referer).path in ("/", "/viti", "/login", "/registro", "/solicitud", "/acceso")
    # A fixed fake key only; never read or persist real credentials.
    def google_status(self):
        return self.send_json({"available":True,"configured":GOOGLE_SAVED,"updated_at":None})
    def do_PUT(self):
        global GOOGLE_SAVED
        if self.path!=GOOGLE_PATH: return self.send_json({"message":"Endpoint no simulado"},404)
        try: data=json.loads(self.rfile.read(int(self.headers.get("Content-Length","0"))))
        except (ValueError,TypeError): return self.send_json({"message":"Invalid fixture"},422)
        if data.get("api_key")!=GOOGLE_KEY: return self.send_json({"message":"Invalid fixture key"},422)
        GOOGLE_SAVED=True
        return self.google_status()
    def do_POST(self):
        if self.path!=GOOGLE_PATH+"/session": return self.send_json({"message":"Endpoint no simulado"},404)
        return self.send_json({"configured":True,"api_key":GOOGLE_KEY} if GOOGLE_SAVED else {"configured":False})
    def do_DELETE(self):
        global GOOGLE_SAVED
        if self.path!=GOOGLE_PATH: return self.send_json({"message":"Endpoint no simulado"},404)
        GOOGLE_SAVED=False
        return self.google_status()
    def do_GET(self):
        path=self.path.split("?",1)[0]
        if path==f"/api/v1/publico/solicitudes/{TOKEN}": return self.send_json(PUBLIC_DATA)
        if path in ("/api/health","/api/health/"): return self.send_json({"status":"ok"})
        if path==GOOGLE_PATH: return self.google_status()
        if path=="/sanctum/csrf-cookie": return self.send_json({})
        if path=="/api/v1/setup/status": return self.send_json({"requiere_configuracion":False})
        if path=="/api/v1/auth/status":
            if self.public_mode(): return self.send_json({"autenticado":False,"usuario":None})
            return self.send_json({"autenticado":True,"usuario":CLIENT_USER if self.client_mode() else ADMIN_USER})
        if path=="/api/v1/auth/me":
            if self.public_mode(): return self.send_json({"message":"No autenticado"},401)
            return self.send_json({"usuario":CLIENT_USER if self.client_mode() else ADMIN_USER})
        if path=="/api/v1/branding": return self.send_json(BRANDING)
        if path=="/api/v1/sensaciones/settings":
            return self.send_json({"brand":"Sensaciones Audiovisuales Digital","headline":"No solo capturamos momentos. Creamos sensaciones.","tagline":"Videos, fotografías y diseños con una mirada propia.","primary":"#FF681E","secondary":"#980B20","background":"#101014","services":[{"title":"Producción audiovisual","description":"Producciones de prueba E2E."}],"seo_title":"Sensaciones E2E","seo_description":"Portafolio de prueba","intro_url":None,"whatsapp":None})
        if path=="/api/v1/sensaciones/studio/overview": return self.send_json({"ready":True,"uploads_available":True,"counts":{"photos":0,"videos":0,"drafts":0},"max_video_bytes":104857600})
        if path=="/api/v1/sensaciones/studio/media": return self.send_json({"data":[],"last_page":1,"total":0})
        if path=="/api/v1/sensaciones/studio/security/notifications": return self.send_json({"data":[]})
        if path=="/api/v1/sensaciones/media": return self.send_json({"data":[],"last_page":1})

        if path=="/api/v1/notificaciones/centro": return self.send_json({"data":{"no_leidos":0,"items":[]}})
        if path=="/api/v1/solicitudes/501": return self.send_json(ADMIN_REQUEST)
        if path=="/api/v1/mi/negocios": return self.send_json(CLIENT_BUSINESSES)
        if path=="/api/v1/mi/aplicaciones":
            # El smoke falla si la página dispara esta petición antes de que el router
            # haya resuelto y persistido una empresa activa.
            if self.headers.get("X-VITI-Empresa")!="301":
                return self.send_json({"message":"Falta contexto explícito de empresa E2E."},422)
            return self.send_json(CLIENT_APPS)
        if path in ("/nexora-logo.svg","/nexora-favicon.svg","/nexora-brand.svg"):
            file=ROOT/path.lstrip("/")
            if file.is_file(): return self.send_file(file,"image/svg+xml")
        if path in ("/nexora-mp3/worker.js","/nexora-mp3/lamejs.js","/nexora-mp3/LICENSE.txt","/nexora-mp3/README.txt","/nexora-mp3/SOURCE-REVISION.txt","/nexora-mp3/GPL-3.0-only.txt","/nexora-mp3/LGPL-3.0-only.txt","/nexora-mp3/source.tar.gz","/nexora-media-licenses.txt"):
            file=ROOT/path.lstrip("/")
            if file.is_file(): return self.send_file(file,"text/javascript" if file.suffix==".js" else "application/gzip" if file.suffix==".gz" else "text/plain; charset=utf-8")
            return self.send_json({"message":"Missing MP3 distribution asset"},404)
        if path.startswith("/assets/"):
            file=ROOT/path.lstrip("/")
            if file.is_file(): return self.send_file(file,"text/javascript" if file.suffix==".js" else "text/css")
        if path=="/sw.js" and (ROOT/"sw.js").is_file(): return self.send_file(ROOT/"sw.js","text/javascript")
        if path=="/mi-aplicaciones":
            # Esta prueba simula que el cliente ya seleccionó explícitamente su
            # empresa 301; la aplicación real NUNCA selecciona automáticamente
            # entre varios negocios ni comparte sus datos sin ese contexto.
            html=(ROOT/"index.html").read_bytes()
            marker=b"</head>"
            if marker not in html:
                self.send_error(500,"index.html sin </head>")
                return
            selected=b"<script>localStorage.setItem('viti-empresa-id','301')</script></head>"
            body=html.replace(marker,selected,1)
            self.send_response(200)
            self.send_header("Content-Type","text/html; charset=utf-8")
            self.send_header("Content-Length",str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith("/api/"): return self.send_json({"message":"Endpoint no simulado"},404)
        return self.send_file(ROOT/"index.html","text/html; charset=utf-8")

ThreadingHTTPServer(("127.0.0.1",PORT),Handler).serve_forever()
