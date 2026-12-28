/**
 * True in the build of the desktop and mobile app (`BUILD_TARGET=app`, a static export).
 * Read on the server and at build time only; a screen asks the connector's capabilities
 * or `useAppConfig()`, never the build.
 */
export const IS_APP_BUILD = process.env.BUILD_TARGET === 'app'
