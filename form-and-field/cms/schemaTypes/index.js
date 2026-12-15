import { videoAsset } from './objects/videoAsset.js'
import { headingPart } from './objects/headingPart.js'
import { siteSettings } from './documents/siteSettings.js'
import { navigation } from './documents/navigation.js'
import { homepage } from './documents/homepage.js'
import { project } from './documents/project.js'
import { service } from './documents/service.js'
import { studioPage } from './documents/studioPage.js'
import { aboutPage } from './documents/aboutPage.js'
import { contactPage } from './documents/contactPage.js'
import { privacyPage } from './documents/privacyPage.js'
import { designSettings } from './documents/designSettings.js'

export const schemaTypes = [
  // Reusable objects
  videoAsset,
  headingPart,
  // Singletons
  siteSettings,
  navigation,
  homepage,
  designSettings,
  studioPage,
  aboutPage,
  contactPage,
  privacyPage,
  // Collections
  project,
  service,
]

/** Document types that exist as exactly one document with a fixed id. */
export const SINGLETON_TYPES = [
  'siteSettings',
  'navigation',
  'homepage',
  'designSettings',
  'studioPage',
  'aboutPage',
  'contactPage',
  'privacyPage',
]
