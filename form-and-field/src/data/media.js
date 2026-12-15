// Fixture video library. In Sanity mode each project, the showreel and the
// home zoom clip resolve to their own uploaded file assets instead of these
// local paths. Credits for the originals live in media-credits.json /
// public/media/video/sources.json and ASSET-CREDITS.md.
export const VIDEOS = {
  showreel: {
    key: 'showreel',
    title: 'Studio showreel 2026',
    runtime: '01:12',
    src: '/media/video/showreel.mp4',
    poster: '/media/video/showreel-poster.jpg',
    posterWidth: 1600,
    posterHeight: 900,
    label: 'Studio showreel',
    meta: 'Sound on',
  },
  epk: {
    key: 'epk',
    src: '/media/video/epk.mp4',
    poster: '/media/video/epk-poster.jpg',
    posterWidth: 1280,
    posterHeight: 720,
    meta: 'BTS · 00:40',
  },
  social: {
    key: 'social',
    src: '/media/video/social.mp4',
    poster: '/media/video/social-poster.jpg',
    posterWidth: 720,
    posterHeight: 1280,
    meta: '9:16',
    portrait: true,
    autoplay: true,
  },
  crowd: {
    key: 'crowd',
    src: '/media/video/crowd.mp4',
    poster: '/media/video/crowd-poster.jpg',
    posterWidth: 1280,
    posterHeight: 720,
    meta: 'Live · 00:20',
  },
  zoom: {
    key: 'zoom',
    src: '/media/video/zoom.mp4',
    poster: '/media/video/zoom-poster.jpg',
    posterWidth: 1600,
    posterHeight: 900,
  },
}
