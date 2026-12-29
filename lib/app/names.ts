export interface Names {
  siteName: string
  shortName: string
}

/**
 * The names the dashboard shows. A tree on the device carries the app's; a family's
 * site carries its own, also where the short name goes (the header on phones, which
 * cuts it to fit): the site's answer has no short name.
 */
export const dashboardNames = (app: Names, cloudName?: string): Names =>
  cloudName === undefined ? app : { siteName: cloudName, shortName: cloudName }
