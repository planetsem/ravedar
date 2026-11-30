// Fills in secret keys at build time (locally from .env, on GitHub from Secrets).
module.exports = ({ config }) => {
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
  return {
    ...config,
    // Only a yes/no flag (the key itself is stripped from the public app config)
    extra: { ...(config.extra ?? {}), hasAndroidMapsKey: !!mapsKey },
    android: {
      ...config.android,
      ...(mapsKey ? { config: { ...(config.android?.config ?? {}), googleMaps: { apiKey: mapsKey } } } : {}),
    },
  };
};
