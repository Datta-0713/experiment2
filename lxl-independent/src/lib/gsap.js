import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'
import { SplitText } from 'gsap/SplitText'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import { Flip } from 'gsap/Flip'
import { Observer } from 'gsap/Observer'

gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText, Draggable, InertiaPlugin, Flip, Observer)

// cubic-bezier(0.625, 0.05, 0, 1) as an SVG path for CustomEase
CustomEase.create('osmo', 'M0,0 C0.625,0.05 0,1 1,1')
gsap.defaults({ ease: 'osmo', duration: 0.6 })

ScrollTrigger.config({ ignoreMobileResize: true })

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const desktop = () => window.matchMedia('(min-width: 992px)').matches
export const finePointer = () => window.matchMedia('(pointer: fine)').matches

export { gsap, ScrollTrigger, CustomEase, SplitText, Draggable, Flip, Observer }
