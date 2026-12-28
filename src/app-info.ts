declare const __UAT__: string | undefined
/** Which build of the test version this is, or '' in the live app. Filled in by build/pwa.ts. */
export const UAT = typeof __UAT__ === 'undefined' ? '' : __UAT__

/** The app's name lives here only. The page title, manifest and every screen read it. */
export const nameFor = (uat: string) => (uat ? 'Stereo P UAT' : 'Stereo P')
export const APP_NAME = nameFor(UAT)
export const APP_SHORT_NAME = APP_NAME // shown under the icon, so keep it to about 12 letters
export const APP_DESCRIPTION = 'Every song brings back the player of its time.'
