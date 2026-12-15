import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes, SINGLETON_TYPES } from './schemaTypes/index.js'
import { structure } from './structure.js'

// Studio local config. Values come from SANITY_STUDIO_* env vars (Sanity's
// client-safe prefix). Never put the write token in this app: it is only read
// by the Node migration script and CI/build environments.
const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'your-project-id'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineConfig({
  name: 'form-and-field',
  title: 'Form & Field — Production Studio',
  projectId,
  dataset,
  plugins: [
    structureTool({ structure }),
    visionTool({ defaultApiVersion: '2025-02-19' }),
  ],
  // Fixed-id singletons: registered with Studio's document plugin so editors
  // cannot create a second document of a singleton type from any "create new"
  // menu, in addition to the desk structure and template filter below.
  document: {
    singletons: SINGLETON_TYPES,
  },
  schema: {
    types: schemaTypes,
    // Editors create Projects and Services from their list panes. The fixed
    // page singletons are only opened from the desk structure, never created.
    templates: (prev) => prev.filter((template) => !SINGLETON_TYPES.includes(template.schemaType)),
  },
})
