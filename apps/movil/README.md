# Studate: la app del móvil

La app del estudiante para Android e iOS, hecha con [Expo](https://expo.dev/) (React Native) y Expo
Router, a partir del Seminario 8 de React Native. Es lo mismo que la app del estudiante de la web (La
Orla, Mis Dates con el chat, Mi perfil y la seguridad) con el mismo aspecto, porque el tema (`tokens`),
los modelos, el cliente HTTP con JWT, los servicios de la API y el socket del chat son los de
`packages/shared`: la app solo pinta. La única función nativa es la foto de perfil, desde la galería o
con la cámara (`expo-image-picker` y `expo-image-manipulator`, que vienen dentro de Expo Go): la foto se
recorta en cuadrado, se reduce a 640 px y se envía en base64, igual que hace la web con un canvas.

El backoffice es solo web: un admin que entra en la app ve un aviso y puede cerrar sesión.

## Arrancarla

Desde la raíz del monorepo, con las dependencias instaladas (`npm install`):

```
cp apps/movil/.env.example apps/movil/.env   # y pon la dirección de la API (ver abajo)
npm run dev:movil
```

Expo enseña un código QR. Con la app **Expo Go** en el teléfono (Android o iOS), se escanea y la app se
abre en el móvil. También se puede abrir en el navegador (`w` en la terminal, o
`npx expo start --web` dentro de `apps/movil`), que es como se ha probado durante el desarrollo.

Si el teléfono no llega al ordenador por la wifi (por ejemplo, con el repo dentro de WSL2, que tiene su
propia red), se arranca con un túnel: `npx expo start --tunnel ngrok` dentro de `apps/movil`. Hay que
poner `ngrok`: desde Expo SDK 58, `--tunnel` a secas usa el túnel propio de Expo y exige una cuenta
(`npx expo login`). El QR que sale funciona desde cualquier red.

## Contra qué API

La dirección de la API se lee del `.env` (`EXPO_PUBLIC_API_URL`), en un solo fichero
(`src/config/environment.ts`):

| Dónde | `EXPO_PUBLIC_API_URL` |
|---|---|
| Teléfono con Expo Go y la API en tu ordenador | `http://<IP de tu ordenador en la wifi>:1337` (el teléfono no entiende `localhost`; los dos en la misma wifi) |
| Emulador de Android | sin variable: `http://10.0.2.2:1337` |
| Navegador | sin variable: `http://localhost:1337` |
| El servidor | `https://ea3.upc.edu/api` (la API por HTTPS detrás de nginx, en `/api`). Así funciona desde cualquier sitio, también con datos móviles |

El chat (socket.io) no cuelga de `/api`: `connectChat()` lo abre contra el origen de esa URL
(`https://ea3.upc.edu`), donde nginx reenvía `/socket.io` a la API.

## La sesión

La app manda la cabecera `X-Client: movil`: con ella el login devuelve el refresh token en el JSON (la web
lo recibe en una cookie HttpOnly, que un teléfono no tiene). Se guarda en el almacén cifrado del teléfono
con `expo-secure-store` (`src/config/sesion.ts`) y al abrir la app se pide un access token nuevo con él
(`authService.restoreSession`): cerrar y abrir la app mantiene la sesión. El access token vive solo en
memoria, como en la web. Al cerrar sesión se borra el refresh token guardado.

En el navegador no hay almacén cifrado y se usa `localStorage`, solo para desarrollo.

## Notificaciones push

Cuando alguien te devuelve el A+ en La Orla te llega un aviso al móvil ("¡Tienes un match!"), aunque la app
esté cerrada. Al tocarlo se abre el chat de ese Date. Está en `src/config/notificaciones.ts` y en `src/app/_layout.tsx`:

- Al entrar, la app pide permiso para las notificaciones, saca el token push del móvil y se lo manda a la API
  (`PUT /users/me/push-token`). Al cerrar sesión lo quita (`DELETE`), para que a ese móvil no le lleguen los avisos de otra cuenta.
- En Expo Go el token es de Expo y la API envía el aviso por el servicio de push de Expo. Hace falta el
  `projectId` del proyecto de Expo (`extra.eas.projectId` en `app.json`) y haber hecho `npx expo login` con la misma cuenta que Expo Go.
- En Android con la app compilada el token es de Firebase Cloud Messaging (FCM) y la API envía directamente por FCM.
  Para compilarla hace falta el `google-services.json` del proyecto de Firebase (paquete `edu.upc.studate`): no está en el
  repo, su ruta se pone en `GOOGLE_SERVICES_JSON` del `.env` y la añade `app.config.js`.
- En el navegador no hay notificaciones push: la app simplemente no las pide.

## Qué hay

```
src/
  app/                 Las pantallas (Expo Router: cada fichero es una ruta)
    _layout.tsx          Configura el cliente HTTP, recupera la sesión y protege las rutas
    (auth)/              login y registro
    (tabs)/              Las tres pestañas: orla, dates (lista y [dateId], el chat) y perfil
  components/          ui (botón, tarjeta, chip, campo, avatar, vacío), ExpedienteCard (el gesto), Seguridad
  hooks/               useChat (el socket mientras la pantalla está abierta) y useNow (el reloj)
  config/              environment (la URL de la API), sesion (dónde se guarda el refresh token) y notificaciones (push)
  theme/               estilos comunes con los tokens
```

El gesto de deslizar de La Orla va con `PanResponder` y `Animated`, que vienen con React Native: a la
derecha A+, a la izquierda F, con el sello que aparece al arrastrar y la tarjeta que vuelve si no se pasa
del umbral (90 px, el mismo que en la web).
