// La configuración de Expo está en app.json. Este fichero solo le añade el google-services.json de Firebase,
// que hace falta para que la app compilada para Android tenga token de FCM. Ese fichero no está en el repo:
// su ruta se pone en la variable GOOGLE_SERVICES_JSON (en el .env) antes de compilar. En Expo Go no se usa
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
  },
});
