// The four site themes. `navFg` is kept separate from `fg` because the studios
// theme sets the nav in Studio Blue over Pale Sky while body copy stays ink.
export const THEMES = {
  dark: {
    bg: '#29231F',
    fg: '#FBF2C7',
    navFg: '#FBF2C7',
    accent: '#F15A37',
    surface: '#332C27',
    nav: 'dark',
  },
  light: {
    bg: '#FBF2C7',
    fg: '#29231F',
    navFg: '#29231F',
    accent: '#F15A37',
    surface: '#FFFEFA',
    nav: 'light',
  },
  berry: {
    bg: '#741B36',
    fg: '#FBF2C7',
    navFg: '#FBF2C7',
    accent: '#F15A37',
    surface: '#5E142C',
    nav: 'dark',
  },
  studios: {
    bg: '#E3F1F8',
    fg: '#29231F',
    navFg: '#145FE8',
    accent: '#145FE8',
    surface: '#145FE8',
    nav: 'studios',
  },
}

export const DEFAULT_THEME = 'dark'
