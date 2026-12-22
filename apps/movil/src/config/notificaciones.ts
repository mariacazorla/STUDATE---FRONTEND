import { authService, userService } from '@studate/shared';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Notificaciones push del móvil (por ejemplo, el aviso de un match en La Orla).
// El teléfono saca un token que identifica este móvil y esta app, y la app se lo envía a la API
// (PUT /users/me/push-token). Cuando hay un match, la API manda el aviso con ese token:
//   - Android con la app compilada: el token es de Firebase Cloud Messaging (FCM) y la API envía por FCM
//   - Expo Go (y iPhone): el token es de Expo y la API envía por el servicio de push de Expo

// Con la app abierta, el aviso también se enseña arriba (por defecto, con la app delante no sale nada)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// El token que se ha enviado a la API, para poder quitarlo al cerrar sesión
let tokenEnviado: string | null = null;

// En Expo Go no hay FCM propio (la app que corre es Expo Go, no Studate)
const enExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// El token del móvil. En Android con la app compilada, el de FCM: lo da Firebase gracias al
// google-services.json con el que se compila la app. En el resto de casos, el de Expo, que va ligado al
// proyecto de Expo (extra.eas.projectId del app.json)
const sacarToken = async () => {
  if (Platform.OS === 'android' && !enExpoGo) {
    const { data } = await Notifications.getDevicePushTokenAsync();
    return String(data);
  }
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
};

// Pide permiso para las notificaciones, saca el token de Expo y se lo envía a la API.
// Se llama al tener sesión. Si algo no se puede (navegador, emulador, permiso denegado), no pasa nada:
// la app funciona igual, solo que sin avisos
export const activarNotificaciones = async () => {
  // En el navegador y en los emuladores no hay notificaciones push
  if (Platform.OS === 'web' || !Device.isDevice) {
    return;
  }

  try {
    // Android pide un canal para enseñar las notificaciones
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Avisos de Studate',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    // El permiso: si aún no se ha preguntado, sale el aviso del sistema
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') {
      return;
    }

    const token = await sacarToken();

    await userService.savePushToken(token);
    tokenEnviado = token;
  } catch (error) {
    console.warn('No se han podido activar las notificaciones', error);
  }
};

// Cerrar sesión en el móvil: antes de salir se quita el token de la API (aún hay sesión para hacerlo),
// para que a este teléfono no le lleguen más avisos de esta cuenta
export const cerrarSesion = async () => {
  if (tokenEnviado) {
    await userService.removePushToken(tokenEnviado).catch(() => undefined);
    tokenEnviado = null;
  }
  await authService.logout();
};
