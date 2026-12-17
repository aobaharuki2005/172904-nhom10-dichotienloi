function publicHttps(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} for an iOS store build.`);
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      !host.includes('.') || host.endsWith('.local') || host.endsWith('.localhost') ||
      host.endsWith('.test') || host.endsWith('.invalid') || /^[\d.]+$/.test(host)) {
    throw new Error(`${name} must be a public HTTPS URL without credentials, query or fragment.`);
  }
  return url;
}

module.exports = ({ config }) => {
  if (process.env.EAS_BUILD_PROFILE !== 'production') return config;

  publicHttps('EXPO_PUBLIC_API_URL');
  publicHttps('EXPO_PUBLIC_PRIVACY_POLICY_URL');
  publicHttps('EXPO_PUBLIC_TERMS_URL');

  return config;
};
