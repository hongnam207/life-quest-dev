module.exports = ({ config }) => {
  const firebaseFile = process.env.LIFEQUEST_GOOGLE_SERVICES_FILE;
  const projectId = process.env.LIFEQUEST_EAS_PROJECT_ID;
  const owner = process.env.LIFEQUEST_EAS_OWNER;
  return {
    ...config,
    ...(owner ? { owner } : {}),
    android: {
      ...config.android,
      ...(firebaseFile ? { googleServicesFile: firebaseFile } : {}),
    },
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}),
    },
  };
};
