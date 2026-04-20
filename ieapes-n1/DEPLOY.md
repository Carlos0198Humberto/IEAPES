# Guía de Despliegue — IEAPES N1
## INICIO RÁPIDO → ver sección "Opción A" para probar en Android en 5 minutos


## Resumen: Opciones más baratas

| Opción | Costo mensual | Qué incluye |
|--------|---------------|-------------|
| **Web** (Railway) | $0–$5 | Backend + base de datos en servidor |
| **PlayStore** | $1 único pago (registro) | App Android — CapacitorJS |
| **App Store (iOS)** | $99/año | App iOS — requiere Mac |

---

## 1. DESPLIEGUE WEB (opción recomendada para comenzar)

### Paso 1 — Preparar el servidor con Railway ($0/mes en plan Hobby)

1. Crea cuenta en [railway.app](https://railway.app)
2. Haz clic en "New Project" → "Deploy from GitHub repo"
3. Sube tu proyecto a GitHub primero (ve al paso previo)
4. Selecciona el repositorio `ieapes-n1`

### Paso 2 — Subir código a GitHub

```bash
# En la carpeta del proyecto:
cd /ruta/a/ieapes-n1
git init
git add .
git commit -m "Initial commit IEAPES N1"
# Crea repositorio en github.com, luego:
git remote add origin https://github.com/TU_USUARIO/ieapes-n1.git
git push -u origin main
```

### Paso 3 — Configurar Railway

En Railway, configura estas variables de entorno (Settings → Variables):
```
NODE_ENV=production
PORT=3002
JWT_SECRET=<GENERA_UNO_CON: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
CORS_ORIGINS=https://TU-APP.railway.app
```

> ⚠️ NUNCA uses un `JWT_SECRET` débil en producción. Genera uno aleatorio con el
> comando anterior. Debe tener al menos 32 caracteres.

El `Dockerfile` o `nixpacks` de Railway detectará automáticamente Node.js.

**Archivo `Procfile`** (créalo en la raíz):
```
web: node backend/src/server.js
```

> 💡 **Costo**: Railway Plan Hobby = **GRATIS** hasta $5/mes de uso. Para una iglesia pequeña casi siempre será gratis.

### Paso 4 — Dominio personalizado (opcional, ~$12/año)

1. Compra dominio en Namecheap.com (ej: `ieapesn1.com` por ~$12/año)
2. En Railway: Settings → Domains → Add Custom Domain
3. Apunta el DNS según las instrucciones

---

## 2. APP ANDROID — Google PlayStore

### Método más fácil: CapacitorJS (convierte tu app web en app nativa)

> Tu app React ya es una PWA. Con Capacitor la conviertes en APK real para Android.

### Paso 1 — Instalar Capacitor

```bash
cd ieapes-n1/frontend
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "IEAPES N1" "com.ieapes.n1"
```

### Paso 2 — Configurar la URL de tu backend

En `frontend/src/api.js` cambia la URL base:
```js
const api = axios.create({
  baseURL: 'https://TU-APP.railway.app/api',  // ← URL de Railway
});
```

Luego:
```bash
npm run build
npx cap add android
npx cap sync
npx cap open android   # Abre Android Studio
```

### Paso 3 — Generar APK/AAB en Android Studio

1. En Android Studio: Build → Generate Signed Bundle/APK
2. Crea un keystore (guárdalo muy bien, lo necesitas siempre)
3. Genera el `.aab` (Android App Bundle)

### Paso 4 — Publicar en Play Store

1. Crea cuenta en [play.google.com/console](https://play.google.com/console) → pago único de **$25 USD**
2. Crea nueva aplicación
3. Sube el `.aab`
4. Completa: descripción, capturas de pantalla, calificación de contenido
5. Envía a revisión (1-3 días)

> 💡 **Costo total Android**: $25 único pago + dominio si quieres

---

## 3. APP iOS — Apple App Store

> ⚠️ Requiere una Mac con Xcode. Si no tienes Mac, necesitas rentar una (MacInCloud ~$25/mes, solo para publicar).

### Paso 1 — Cuenta de desarrollador Apple

1. Regístrate en [developer.apple.com](https://developer.apple.com)
2. Costo: **$99 USD/año** (este es el único costo fijo obligatorio)

### Paso 2 — Construir con Capacitor

```bash
npx cap add ios
npx cap sync
npx cap open ios   # Abre Xcode
```

### Paso 3 — Publicar en App Store

1. En Xcode: Product → Archive
2. Sube via Xcode Organizer o Transporter
3. En App Store Connect: completa la info, capturas de pantalla
4. Envía a revisión de Apple (1-7 días)

---

## 4. ALTERNATIVA MÁS BARATA: Solo Web como PWA

Si quieres que los miembros la usen desde el celular **sin publicar en stores**, puedes usar la app como **PWA (Progressive Web App)**:

- Los usuarios van a `https://tuapp.railway.app` desde Chrome/Safari
- Presionan "Agregar a pantalla de inicio"
- La app queda instalada como ícono en el celular, sin stores
- **Costo: $0** (solo Railway gratuito)

Para habilitar PWA completa, agrega en `frontend/public/manifest.json`:
```json
{
  "name": "IEAPES N1",
  "short_name": "IEAPES",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0f2347",
  "theme_color": "#0f2347",
  "icons": [
    {
      "src": "/logo.jpg",
      "sizes": "192x192",
      "type": "image/jpeg"
    },
    {
      "src": "/logo.jpg",
      "sizes": "512x512",
      "type": "image/jpeg"
    }
  ]
}
```

Y en `index.html` dentro de `<head>`:
```html
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#0f2347">
```

---

## Resumen de costos reales

| Escenario | Costo inicial | Costo mensual |
|-----------|--------------|---------------|
| Solo web (Railway free) | $0 | $0 |
| Web + dominio propio | $12/año | $0–$5 |
| Android PlayStore | $25 único | $0 |
| iOS App Store | $99/año | $0 |
| Todo completo | ~$136 primer año | ~$99/año después |

**Recomendación para comenzar**: Despliega en Railway (gratis), comparte el link con la congregación y diles que lo agreguen a su pantalla de inicio. Después, cuando tengas más usuarios, puedes publicar en PlayStore por $25.
