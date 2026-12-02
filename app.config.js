// Fills in build-time settings (locally from .env, on GitHub from Secrets).
// The map uses OpenStreetMap/CARTO tiles in a WebView, so no Google Maps key is needed.
module.exports = ({ config }) => config;
