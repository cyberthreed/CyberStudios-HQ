/** HQ themes. A theme is a set of looks (colors, fonts, shapes, pattern, images) that turn into CSS variables. */
import { imageUrl } from './images'

export type PatternName = 'none' | 'sparkle' | 'checker' | 'dots' | 'stars' | 'crosses' | 'scan' | 'grid' | 'hearts' | 'bubbles' | 'web' | 'zebra' | 'sprinkles'
export type Corner = 'tl' | 'tr' | 'bl' | 'br'
/** A picture on top of the window: snapped to a corner, or wherever you dragged it (x/y in % of the window). */
export type Sticker = { img: string; corner: Corner; size: number; x?: number; y?: number }

export type ThemeDef = {
  id: string; name: string; group: string; note?: string; dark?: boolean
  bg: string; panel: string; side: string; line: string; edge: string; ink: string; muted: string; head: string
  accent: string; accent2: string; accent3: string; good: string; field: string
  font?: string; hfont?: string; hweight?: number; hsize?: number; r?: number; blur?: boolean
  pattern?: [PatternName, ...string[]]; patternOp?: number
  cardBorder?: string; cardShadow?: string; titleBg?: string; titleInk?: string
  sideInk?: string; onAccent?: string; onAccent2?: string; btnBg?: string; btnBorder?: string; btnShadow?: string; hshadow?: string
  /** Your own pictures (ids in the image store). */
  bgImage?: string; bgFit?: 'cover' | 'tile' | 'center'; bgDim?: number; sideImage?: string; stickers?: Sticker[]
  /** How Theme Studio built the background, so the sliders can pick up where you left off. */
  bgEdit?: { mode: 'solid' | 'gradient' | 'stripes' | 'glow'; c: [string, string, string]; angle: number }
}

export const FONTS: [string, string][] = [
  ['Nunito', 'Nunito, sans-serif'], ['Pixelify Sans', "'Pixelify Sans', Nunito, sans-serif"], ['VT323', "'VT323', monospace"],
  ['Space Mono', "'Space Mono', monospace"], ['Cherry Bomb One', "'Cherry Bomb One', Nunito, sans-serif"], ['Lora', "'Lora', Georgia, serif"],
  ['UnifrakturMaguntia', "'UnifrakturMaguntia', serif"], ['Verdana', 'Verdana, sans-serif'], ['Tahoma', 'Tahoma, Verdana, sans-serif'],
  ['Georgia', 'Georgia, serif'], ['Trebuchet MS', "'Trebuchet MS', sans-serif"], ['Courier New', "'Courier New', monospace"],
]

// ---- background patterns (drawn as tiny SVGs) ----
const svg = (w: number, h: number, body: string) =>
  `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`).replace(/'/g, '%27')}')`
const star = (x: number, y: number, s: number, c: string) =>
  `<path d='M${x} ${y - s}L${x + s * .3} ${y - s * .3}L${x + s} ${y}L${x + s * .3} ${y + s * .3}L${x} ${y + s}L${x - s * .3} ${y + s * .3}L${x - s} ${y}L${x - s * .3} ${y - s * .3}Z' fill='${c}'/>`
export const PATTERNS: Record<PatternName, (c: string[]) => string> = {
  none: () => 'none',
  sparkle: ([c]) => svg(130, 130, star(28, 28, 7, c) + star(95, 84, 5, c) + `<circle cx='100' cy='26' r='2' fill='${c}'/><circle cx='40' cy='100' r='1.7' fill='${c}'/>`),
  checker: ([a, b]) => svg(24, 24, `<rect width='24' height='24' fill='${a}'/><rect width='12' height='12' fill='${b || a}'/><rect x='12' y='12' width='12' height='12' fill='${b || a}'/>`),
  dots: ([c]) => svg(20, 20, `<circle cx='10' cy='10' r='2' fill='${c}'/>`),
  stars: ([c]) => svg(170, 170, star(25, 30, 8, c) + star(125, 100, 12, c) + star(56, 142, 6, c) + star(142, 20, 4, c)),
  crosses: ([c]) => svg(80, 80, `<path d='M40 24v32M29 35h22' stroke='${c}' stroke-width='3'/>`),
  scan: ([c]) => `repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px 3px)`,
  grid: ([c]) => `linear-gradient(${c} 1px, transparent 1px) 0 0/26px 26px, linear-gradient(90deg, ${c} 1px, transparent 1px) 0 0/26px 26px`,
  hearts: ([c]) => svg(100, 100, `<path d='M28 37c-9-7-14-11-14-17a7 7 0 0 1 14-1.5 7 7 0 0 1 14 1.5c0 6-5 10-14 17z' fill='${c}'/><path d='M78 86c-4-3.6-7-5.6-7-8.4a3.5 3.5 0 0 1 7-.7 3.5 3.5 0 0 1 7 .7c0 2.8-3 4.8-7 8.4z' fill='${c}'/>`),
  bubbles: ([c]) => svg(160, 160, `<circle cx='36' cy='44' r='17' fill='none' stroke='${c}' stroke-width='2'/><circle cx='116' cy='108' r='26' fill='none' stroke='${c}' stroke-width='2'/><circle cx='122' cy='28' r='7' fill='none' stroke='${c}' stroke-width='1.5'/>`),
  web: ([c]) => svg(170, 170, `<g fill='none' stroke='${c}' stroke-width='1.2'><path d='M0 0L170 170M85 0L85 170M0 85L170 85M170 0L0 170'/><circle cx='85' cy='85' r='25'/><circle cx='85' cy='85' r='54'/><circle cx='85' cy='85' r='80'/></g>`),
  zebra: ([c]) => `repeating-linear-gradient(115deg, transparent 0 20px, ${c} 20px 28px, transparent 28px 44px, ${c} 44px 48px)`,
  sprinkles: cs => svg(110, 110, [0, 1, 2, 3, 4].map(i => {
    const x = [16, 70, 40, 88, 12][i], y = [20, 14, 60, 76, 86][i], r = [30, -40, 70, 10, -20][i]
    return `<rect x='${x}' y='${y}' width='11' height='4' rx='2' fill='${cs[i % cs.length]}' transform='rotate(${r} ${x + 5} ${y + 2})'/>`
  }).join('')),
}
export const PATTERN_NAMES = Object.keys(PATTERNS) as PatternName[]

const F = (n: string) => FONTS.find(f => f[0] === n)![1]

// ---- the built-in themes ----
export const BUILT_IN: ThemeDef[] = [
  // sweet treats
  { id: 'cybercore', group: 'Sweet treats', name: 'Cybercore Pastel', bg: 'linear-gradient(135deg,#ffe3f1,#e8defc 45%,#d8ecff)', panel: '#ffffffb8', side: '#ffffff80', line: '#ffffffee', edge: '#e2d6f5', ink: '#5a4b7a', muted: '#9a8bb8', head: '#c05ea8', accent: '#ff8fc8', accent2: '#9fd2ff', accent3: '#c7b6f3', good: '#8fd9b6', field: '#ffffffcc', pattern: ['sparkle', '#ffffffcc'] },
  { id: 'neapolitan', group: 'Sweet treats', name: 'Neapolitan', bg: 'linear-gradient(180deg,#f9d3da 0 33%,#fff3d6 33% 66%,#e9d3c3 66%)', panel: '#fffaf3e8', side: '#fff8eecc', line: '#ffffff', edge: '#ecd6c4', ink: '#5b3a2e', muted: '#a07f6c', head: '#d26a7e', accent: '#e98fa2', accent2: '#f3d277', accent3: '#8a5a44', good: '#b8d68f', field: '#fffdf8', pattern: ['sprinkles', '#e98fa2', '#8a5a44', '#f3d277', '#ffffff', '#b8d68f'], patternOp: .55 },
  { id: 'mintchoco', group: 'Sweet treats', name: 'Mint Choco Chip', bg: 'linear-gradient(160deg,#c9f2e1,#a8e6cf 55%,#8fd8bd)', panel: '#f3fffae6', side: '#3b2a22', sideInk: '#e8fff5', line: '#ffffffcc', edge: '#bfe8d6', ink: '#3b2a22', muted: '#6f8f80', head: '#4a2f24', accent: '#5a3a2c', accent2: '#7ed6b5', accent3: '#5a3a2c', good: '#4fbf93', field: '#ffffff', pattern: ['dots', '#4a2f2488'], onAccent2: '#3b2a22' },
  { id: 'pinkbrown', group: 'Sweet treats', name: 'Strawberry Cocoa', note: 'pink + brown', bg: 'linear-gradient(135deg,#f7c6d4,#f1a7bd 60%,#e58fac)', panel: '#fff4f1ee', side: '#5b3428', sideInk: '#ffe4ec', line: '#ffffff', edge: '#ecc2c8', ink: '#4a2a20', muted: '#9a6a5c', head: '#6e3b2b', accent: '#7a4433', accent2: '#ff9fbf', accent3: '#b77a66', good: '#c9a27a', field: '#fffaf8', pattern: ['hearts', '#ffffff88'], hfont: F('Cherry Bomb One'), hweight: 400 },
  { id: 'dollhouse', group: 'Sweet treats', name: 'Dollhouse', bg: '#ffe6f3', panel: '#ffffff', side: '#ffd1ea', line: '#f7a8d4', edge: '#f7c3e1', ink: '#5b3561', muted: '#b07aa8', head: '#e2459b', accent: '#ff5fb0', accent2: '#c9b6ff', accent3: '#ff8fc8', good: '#8fd9b6', field: '#fff6fb', pattern: ['checker', '#ffe6f3', '#ffd6ec'], cardBorder: '2px solid #f7a8d4', titleBg: 'linear-gradient(#ff9fd0,#ff6fbb)', titleInk: '#ffffff', r: 8, hfont: F('Pixelify Sans'), blur: false },
  // aero & chrome
  { id: 'glossy', group: 'Aero & chrome', name: 'Glossy Pink', dark: true, bg: 'radial-gradient(circle at 20% 10%,#ff9ad5,#c2307e 45%,#6d0f4a)', panel: '#ffffff26', side: '#ffffff18', line: '#ffffff55', edge: '#ffffff40', ink: '#fff2fa', muted: '#ffc8e6', head: '#ffffff', accent: '#ff6fbe', accent2: '#ffd3ec', accent3: '#ff9fd3', good: '#9ff0c8', field: '#ffffff1f', pattern: ['bubbles', '#ffffff33'], onAccent2: '#6d0f4a' },
  { id: 'aero', group: 'Aero & chrome', name: 'Frutiger Aero', bg: 'linear-gradient(180deg,#5fb8ff 0%,#bfe7ff 45%,#e9fbff 62%,#9be07a 62.2%,#4fb34a)', panel: '#ffffffc4', side: '#ffffffa8', line: '#ffffff', edge: '#b9dcf2', ink: '#1f4a6e', muted: '#5f86a6', head: '#1d7fd1', accent: '#2aa0ff', accent2: '#6fd36a', accent3: '#8cc9f2', good: '#5cc85a', field: '#f4fbff', pattern: ['bubbles', '#ffffff66'], btnBg: 'linear-gradient(#8fd4ff,#2a8fe8)', btnShadow: 'inset 0 1px 0 #ffffffaa', r: 10, cardShadow: '0 4px 14px #1d7fd122, inset 0 1px 0 #fff' },
  { id: 'chrome', group: 'Aero & chrome', name: 'Liquid Chrome', bg: 'linear-gradient(135deg,#dfe9f5,#9fb6d3 40%,#e9f0f8 60%,#7f9cc2)', panel: 'linear-gradient(180deg,#ffffffd9,#d6e2f0d9)', side: 'linear-gradient(180deg,#eef4fb,#bccde3)', line: '#ffffff', edge: '#a9bdd6', ink: '#24364f', muted: '#6a7f9c', head: '#2b4f80', accent: '#3d6fb3', accent2: '#9cc9ff', accent3: '#7f9cc2', good: '#7fd6c0', field: '#f6f9fd', btnBg: 'linear-gradient(#f4f8fd,#9fb6d3)', onAccent: '#24364f', btnBorder: '1px solid #7f9cc2', cardShadow: 'inset 0 1px 0 #fff, 0 3px 10px #24364f22', r: 14 },
  { id: 'bubblepop', group: 'Aero & chrome', name: 'Bubble Pop', bg: 'linear-gradient(160deg,#b9a6ff,#7f86ff 50%,#a7c4ff)', panel: '#f1edffe8', side: 'linear-gradient(180deg,#9a8cff,#6f6cf0)', sideInk: '#ffffff', line: '#ffffff', edge: '#c9bfff', ink: '#2f2a7a', muted: '#7a73c4', head: '#4b3fd9', accent: '#ff5fb0', accent2: '#7fdcff', accent3: '#9a8cff', good: '#7fe0b4', field: '#ffffff', titleBg: 'linear-gradient(#a99cff,#6f63f0)', titleInk: '#ffffff', r: 16, btnBg: 'linear-gradient(#ff9fd0,#ff4fa6)', btnShadow: 'inset 0 1px 0 #fff8', hfont: F('Space Mono'), hweight: 700 },
  // dark & dreamy
  { id: 'midnight', group: 'Dark & dreamy', name: 'Midnight', dark: true, bg: 'linear-gradient(135deg,#15111f,#1d1830 50%,#101a2b)', panel: '#ffffff10', side: '#ffffff08', line: '#ffffff22', edge: '#ffffff18', ink: '#ece6ff', muted: '#9a90b8', head: '#ff9fd3', accent: '#ff6fbe', accent2: '#7cc6ff', accent3: '#b9a4ff', good: '#7fe0b4', field: '#ffffff0d', pattern: ['sparkle', '#ffffff22'] },
  { id: 'insomnia', group: 'Dark & dreamy', name: 'Insomnia', note: 'jellyfish', dark: true, bg: 'radial-gradient(circle at 75% 20%,#5a1a8a,#20093d 45%,#0b0418)', panel: '#1a0b30cc', side: '#0b0418cc', line: '#ff3f9e44', edge: '#7a2fbf55', ink: '#f6e6ff', muted: '#b38ad6', head: '#ff4fa6', accent: '#e8338f', accent2: '#9b3fff', accent3: '#c13fd6', good: '#ff7ad1', field: '#ffffff0f', cardShadow: '0 0 22px #e8338f33', hshadow: '0 0 14px #ff4fa6aa', pattern: ['bubbles', '#ff4fa622'], onAccent2: '#ffffff' },
  { id: 'starry', group: 'Dark & dreamy', name: 'Starry Night', dark: true, bg: 'linear-gradient(180deg,#0a1540,#132a7a 60%,#1b3aa8)', panel: '#0a1233e6', side: '#081030', line: '#4f7bff66', edge: '#2f4fb055', ink: '#dfe8ff', muted: '#8fa4e0', head: '#9fc2ff', accent: '#3d6bff', accent2: '#b8d0ff', accent3: '#5f7fe0', good: '#9fe7ff', field: '#ffffff0d', cardBorder: '1px solid #4f7bff88', r: 4, font: F('Space Mono'), hfont: F('Space Mono'), hweight: 700, hsize: .9, pattern: ['stars', '#ffffff55'], blur: false, onAccent2: '#0a1540' },
  { id: 'shimmer', group: 'Dark & dreamy', name: 'Dark Shimmer', dark: true, bg: 'linear-gradient(160deg,#141414,#1e2b22 50%,#2a2440)', panel: '#25303acc', side: '#111111', line: '#ffffff1a', edge: '#ffffff14', ink: '#f0e6ec', muted: '#a99bb0', head: '#d8758f', accent: '#c75b7a', accent2: '#3e5a7a', accent3: '#8c6a9e', good: '#3d6b52', field: '#ffffff0d', hfont: F('Lora'), hweight: 600, pattern: ['dots', '#ffffff14'], onAccent2: '#f0e6ec' },
  // goth & scene
  { id: 'gothic', group: 'Goth & scene', name: 'Gothic Planner', dark: true, bg: '#0e0e10', panel: '#1a1a1d', side: '#0a0a0b', line: '#ffffff2a', edge: '#ffffff1c', ink: '#e6e6e6', muted: '#8b8b92', head: '#f4f4f4', accent: '#d9d9de', onAccent: '#111111', accent2: '#6b6f8a', onAccent2: '#ffffff', accent3: '#9a9aa3', good: '#c9c9cf', field: '#ffffff0a', r: 3, hfont: F('UnifrakturMaguntia'), hweight: 400, hsize: 1.15, font: F('Space Mono'), pattern: ['crosses', '#ffffff10'], blur: false },
  { id: 'scenequeen', group: 'Goth & scene', name: 'Scene Queen', dark: true, bg: '#0b0b0b', panel: '#161616ee', side: '#000000', line: '#ff2fa8', edge: '#ff2fa855', ink: '#ffe6f6', muted: '#ff8ccd', head: '#ff2fa8', accent: '#ff2fa8', accent2: '#ffffff', onAccent2: '#111111', accent3: '#ff2fa8', good: '#ff7ad1', field: '#000000', r: 2, hfont: F('Pixelify Sans'), hweight: 700, hshadow: '2px 2px 0 #000', pattern: ['zebra', '#ff2fa81f'], cardBorder: '1px solid #ff2fa8', blur: false },
  { id: 'monsterdoll', group: 'Goth & scene', name: 'Monster Doll', dark: true, bg: 'linear-gradient(180deg,#2a1820,#1a0f14)', panel: '#3a222ccc', side: '#140b0f', line: '#f2a7c355', edge: '#f2a7c333', ink: '#ffe9f1', muted: '#d79bb2', head: '#f7b6cf', accent: '#e889ac', accent2: '#2a1820', onAccent2: '#f7b6cf', accent3: '#e889ac', good: '#e889ac', field: '#ffffff0d', r: 14, pattern: ['web', '#f2a7c31a'] },
  { id: 'fadedgoth', group: 'Goth & scene', name: 'Faded Goth', bg: 'linear-gradient(180deg,#c99aa8,#9c6c7e 60%,#6e4656)', panel: '#f3dfe6cc', side: '#5a3646cc', sideInk: '#f7e6ec', line: '#ffffffaa', edge: '#d9b4c1', ink: '#3e2230', muted: '#80586a', head: '#5a2a40', accent: '#8a4a64', accent2: '#e9c4d2', accent3: '#a8778b', good: '#a8778b', field: '#fbf1f5', hfont: F('Lora'), pattern: ['scan', '#ffffff12'], r: 6 },
  { id: 'spiderweb', group: 'Goth & scene', name: 'Spiderweb', dark: true, bg: 'linear-gradient(180deg,#120607,#2a0a0d 70%,#5a0f16)', panel: '#1a0a0cee', side: '#0a0304', line: '#c4142c66', edge: '#c4142c44', ink: '#f3e3e3', muted: '#b88a8f', head: '#ff3048', accent: '#c4142c', accent2: '#f3e3e3', onAccent2: '#120607', accent3: '#c4142c', good: '#ff6b7a', field: '#000000', r: 0, font: F('Verdana'), hfont: F('Verdana'), pattern: ['web', '#ffffff12'], blur: false, titleBg: '#3a0a10', titleInk: '#ff3048' },
  { id: 'sceneblue', group: 'Goth & scene', name: 'Emo Blue', bg: '#f2f5fb', panel: '#ffffff', side: '#1b2a4a', sideInk: '#cfe0ff', line: '#1b2a4a', edge: '#c9d6ee', ink: '#1b2a4a', muted: '#6e7fa3', head: '#2f6fe0', accent: '#2f6fe0', accent2: '#1b2a4a', onAccent2: '#ffffff', accent3: '#2f6fe0', good: '#6fb0ff', field: '#f7f9ff', r: 4, cardBorder: '2px solid #1b2a4a', pattern: ['checker', '#f2f5fb', '#e6ecf8'], hfont: F('Pixelify Sans'), blur: false },
  // retro web & os
  { id: 'webcore', group: 'Retro web & OS', name: 'Webcore', dark: true, bg: '#2a0f5c', panel: '#3b1a7a', side: '#1a0840', line: '#ffd23f', edge: '#ffd23f55', ink: '#fff6d6', muted: '#c9b2ff', head: '#ffd23f', accent: '#ff3fa4', accent2: '#3fe0ff', onAccent2: '#1a0840', accent3: '#ffd23f', good: '#7dff6b', field: '#1a0840', r: 0, cardBorder: '2px solid #ffd23f', font: F('Verdana'), hfont: F('Pixelify Sans'), hweight: 700, hshadow: '2px 2px 0 #ff3fa4', pattern: ['checker', '#2a0f5c', '#32136b'], blur: false },
  { id: 'luxeos', group: 'Retro web & OS', name: 'Luxe OS', bg: 'linear-gradient(135deg,#8f9a86,#a7ad98)', panel: '#e9e4d6', side: '#c9c5b4', line: '#ffffff', edge: '#8b8775', ink: '#3b3a30', muted: '#7a7766', head: '#3b3a30', accent: '#6f7a62', accent2: '#d8cfae', onAccent2: '#3b3a30', accent3: '#6f7a62', good: '#8fa37a', field: '#fffdf4', r: 0, cardBorder: '2px outset #f7f4ea', titleBg: 'linear-gradient(90deg,#7d8870,#a3ab92)', titleInk: '#ffffff', font: F('Tahoma'), hfont: F('Tahoma'), hweight: 700, blur: false, btnBorder: '2px outset #c7cfb8' },
  { id: 'terminal', group: 'Retro web & OS', name: 'Terminal', dark: true, bg: '#07110a', panel: '#0c1c11', side: '#040a06', line: '#6dff8a55', edge: '#6dff8a33', ink: '#b6ffc4', muted: '#5fae70', head: '#6dff8a', accent: '#6dff8a', onAccent: '#04110a', accent2: '#2f6b3d', onAccent2: '#b6ffc4', accent3: '#6dff8a', good: '#6dff8a', field: '#000000', r: 4, font: F('VT323'), hfont: F('VT323'), hweight: 400, hsize: 1.35, hshadow: '0 0 8px #6dff8a88', pattern: ['scan', '#00000055'], blur: false },
  { id: 'indiemaroon', group: 'Retro web & OS', name: 'Trust No One', dark: true, bg: '#120a0a', panel: '#1d1111', side: '#2a1414', line: '#8c4a4a55', edge: '#8c4a4a33', ink: '#e8d6d0', muted: '#9a7a74', head: '#d9a6a0', accent: '#8c3a3a', accent2: '#d9a6a0', onAccent2: '#120a0a', accent3: '#8c4a4a', good: '#b07a6a', field: '#0b0606', r: 0, font: F('Space Mono'), hfont: F('VT323'), hweight: 400, hsize: 1.45, pattern: ['grid', '#ffffff08'], blur: false },
  { id: 'digired', group: 'Retro web & OS', name: 'DIGI Red', bg: 'radial-gradient(circle at 30% 30%,#ff3b3b,#a80d0d 50%,#2a0505)', panel: '#f4f1f1', side: 'linear-gradient(180deg,#e9e6e6,#b9b3b3)', line: '#ffffff', edge: '#c9c2c2', ink: '#2a1a1a', muted: '#8a7474', head: '#d01818', accent: '#e01f1f', accent2: '#2a1a1a', onAccent2: '#ffffff', accent3: '#e01f1f', good: '#ff6b6b', field: '#ffffff', r: 14, titleBg: 'linear-gradient(#ff5a5a,#c40f0f)', titleInk: '#ffffff', btnShadow: 'inset 0 1px 0 #fff8', hfont: F('Pixelify Sans'), hweight: 700, pattern: ['dots', '#ffffff33'] },
  { id: 'gamenexus', group: 'Retro web & OS', name: 'Game Nexus', bg: 'linear-gradient(180deg,#b6f23a,#7ad11a)', panel: '#ffffff', side: '#6b2fd1', sideInk: '#ffffff', line: '#6b2fd1', edge: '#d6c2ff', ink: '#2a1660', muted: '#7a64b0', head: '#6b2fd1', accent: '#ff3fa4', accent2: '#b6f23a', onAccent2: '#2a1660', accent3: '#6b2fd1', good: '#7ad11a', field: '#f7f2ff', r: 10, cardBorder: '2px solid #6b2fd1', hfont: F('Pixelify Sans'), hweight: 700, pattern: ['dots', '#ffffff66'], blur: false },
  { id: 'ribvenge', group: 'Retro web & OS', name: 'Grunge Diary', dark: true, bg: 'radial-gradient(circle at 50% 0%,#3a1a4a,#140a1c 70%)', panel: '#2a1638ee', side: '#0f0716', line: '#e86bb055', edge: '#e86bb033', ink: '#f7e6f2', muted: '#b58fc4', head: '#ff7ac4', accent: '#d94a9a', accent2: '#8a5ad1', accent3: '#d94a9a', good: '#ffb3d9', field: '#00000033', r: 6, hfont: F('Cherry Bomb One'), hweight: 400, pattern: ['stars', '#ffffff22'], onAccent2: '#ffffff' },
]
export const GROUPS = [...new Set(BUILT_IN.map(t => t.group))]

/** Old saves used these four names; they map straight onto the new themes. */
export const findTheme = (id: string, custom: ThemeDef[] = []) => custom.find(t => t.id === id) || BUILT_IN.find(t => t.id === id) || BUILT_IN[0]

/** A small preview swatch for pickers. */
export const swatch = (t: ThemeDef) => t.bg

/** Turns a theme into CSS variables on the page. */
export function applyTheme(t: ThemeDef) {
  const root = document.documentElement, s = root.style
  const r = t.r ?? 12, R = Math.round(r * 1.6)
  const img = (id?: string) => (id && imageUrl(id)) || ''
  const pat = t.pattern && t.pattern[0] !== 'none' ? PATTERNS[t.pattern[0]](t.pattern.slice(1)) : 'none'
  const bgImg = img(t.bgImage)
  const dim = t.bgDim ?? 0
  const veil = dim ? `linear-gradient(${t.dark ? '#000' : '#fff'}${Math.round(dim * 255).toString(16).padStart(2, '0')}, ${t.dark ? '#000' : '#fff'}${Math.round(dim * 255).toString(16).padStart(2, '0')}), ` : ''
  const fit = t.bgFit === 'tile' ? 'repeat' : t.bgFit === 'center' ? 'center / contain no-repeat' : 'center / cover no-repeat'
  const sideImg = img(t.sideImage)
  const v: Record<string, string> = {
    '--bg': bgImg ? `${veil}url("${bgImg}") ${fit}, ${t.bg}` : t.bg,
    '--panel': t.panel, '--panel-solid': t.dark ? '#1d1828' : '#ffffff', '--side': sideImg ? `url("${sideImg}") center / cover, ${t.side}` : t.side,
    '--line': t.line, '--edge': t.edge, '--ink': t.ink, '--muted': t.muted, '--head': t.head,
    '--accent': t.accent, '--accent2': t.accent2, '--accent3': t.accent3, '--good': t.good, '--field': t.field,
    '--chip': `color-mix(in srgb, ${t.accent} ${t.dark ? 18 : 12}%, transparent)`,
    '--glow': t.dark ? '0 10px 40px #0008' : `0 8px 30px color-mix(in srgb, ${t.accent3} 30%, transparent)`,
    '--font': t.font || F('Nunito'), '--hfont': t.hfont || t.font || F('Nunito'), '--hweight': String(t.hweight ?? 900), '--hscale': String(t.hsize ?? 1),
    '--hshadow': t.hshadow || 'none', '--r': R + 'px', '--r-sm': Math.round(R * .6) + 'px', '--pill': r <= 4 ? Math.round(R * .6) + 'px' : '999px',
    '--blur': t.blur === false ? 'none' : 'blur(18px) saturate(1.2)',
    '--pattern': pat, '--pattern-op': String(t.patternOp ?? 1),
    '--card-border': t.cardBorder || `1px solid ${t.line}`,
    '--card-shadow': t.cardShadow || (t.blur === false ? 'none' : 'var(--glow), inset 0 1px 0 #ffffff55'),
    '--title-bg': t.titleBg || 'none', '--title-ink': t.titleInk || t.head, '--title-pad': t.titleBg ? '5px 12px' : '0',
    '--title-muted': t.titleInk ? `color-mix(in srgb, ${t.titleInk} 75%, transparent)` : t.muted,
    '--side-ink': t.sideInk || t.ink, '--side-muted': t.sideInk ? `color-mix(in srgb, ${t.sideInk} 65%, transparent)` : t.muted, '--side-head': t.sideInk || t.head,
    '--on-accent': t.onAccent || '#ffffff', '--on-accent2': t.onAccent2 || t.ink,
    '--btn-bg': t.btnBg || 'linear-gradient(180deg, var(--accent), var(--accent3))', '--btn-border': t.btnBorder || '0',
    '--btn-shadow': t.btnShadow || 'inset 0 1px 0 #ffffff66, 0 3px 10px #0002',
  }
  for (const k in v) s.setProperty(k, v[k])
  root.dataset.theme = t.id
  root.style.colorScheme = t.dark ? 'dark' : 'light'
}

/** A fresh copy of a theme to edit in Theme Studio. */
export const copyTheme = (t: ThemeDef, id: string, name: string): ThemeDef => ({ ...structuredClone(t), id, name, group: 'Your themes', note: undefined })
