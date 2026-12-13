// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration (OVO Energy, cloud).
//
// SDK wiring only: handlers are registered BEFORE connect(); the work lives in
// src/. The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { currentAccountId, getAccountId, resetSession } from './src/ovo.js';
import { buildDiscoveredDevices, createPoller, resetSeen } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const NOT_CONFIGURED = {
  en: 'Enter your OVO Energy username and password.',
  fr: "Renseignez l'identifiant et le mot de passe OVO Energy.",
  de: 'OVO-Energy-Benutzername und -Passwort eintragen.',
  es: 'Indica el usuario y la contraseña de OVO Energy.',
};

const isConfigured = () => Boolean(config.username && config.password);

// Publish the devices and report the application-level status.
async function publishDevices() {
  if (!isConfigured()) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await buildDiscoveredDevices(gladys, config));
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // The message never carries the credentials (see src/ovo.js).
    logger.error('OVO Energy connection failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Cannot sign in to OVO Energy, check the username and password.',
        fr: 'Connexion à OVO Energy impossible, vérifiez identifiant et mot de passe.',
        de: 'Anmeldung bei OVO Energy fehlgeschlagen, Zugangsdaten prüfen.',
        es: 'No se pudo iniciar sesión en OVO Energy, revisa usuario y contraseña.',
      })
      .catch(() => {});
  }
}

// --- Discovery ---------------------------------------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(await buildDiscoveredDevices(gladys, config));
});

// --- Polling -----------------------------------------------------------------
// Gladys polls once a minute; the poller applies the user's refresh interval.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// --- Manifest action: test the credentials -----------------------------------
gladys.onAction('test_connection', async () => {
  resetSession();
  const accountId = await getAccountId(config);
  logger.info('Action test_connection OK');
  return {
    en: `Connected to OVO Energy (account ${accountId}).`,
    fr: `Connecté à OVO Energy (compte ${accountId}).`,
    de: `Mit OVO Energy verbunden (Konto ${accountId}).`,
    es: `Conectado a OVO Energy (cuenta ${accountId}).`,
  };
});

// --- Scene actions -----------------------------------------------------------
// Scene TRIGGERS need no handler: src/devices fires them with publishSceneEvent.
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  // Another account may be behind the new credentials.
  resetSession();
  resetSeen();
  await publishDevices();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    refreshWidgets(gladys);
    logger.debug(`Account known: ${Boolean(currentAccountId())}`);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the OVO Energy integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
