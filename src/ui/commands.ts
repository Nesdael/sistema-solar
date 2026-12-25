/** Herramientas y ajustes que también se pueden buscar y ejecutar desde el buscador. */
import { Bot, Sunrise, Download, Gamepad2, GraduationCap, Footprints, Zap, CircleDashed, Cloud, Earth, Expand, Sparkle, CalendarDays, Telescope, Camera, Clapperboard, CircleDot, Compass, Eye, FlaskConical, Gauge, HelpCircle, History, Home, Languages, Lightbulb, Navigation, Network, Radar, Orbit, PersonStanding, Rocket, Route, Scale, Settings, Share2, Star, Tag, Tornado, Volume2, Waves, type LucideIcon } from 'lucide-react'
import { setAudio } from '@/audio/audio'
import { LEVELS as SCALES } from '@/astronomy/cosmos'
import { LEVEL_INFO } from '@/data/cosmos'
import type { L } from '@/data/types'
import { getBody } from '@/data'
import { WALK_GAS, WALK_SOLID } from '@/engine/surfaces'
import { SKY_PLACE } from './WorldPanel'
import { TOPICS } from '@/data/beyond'
import { SCENARIOS } from '@/data/whatIf'
import { changeScale, crossRings, enterFree, enterPilot, enterSky, goOverview, selectBody, startTour, toggleXray, visitLevel } from '@/engine/actions'
import { LEVELS } from '@/engine/quality'
import { useApp, type Drawer, type Lab } from '@/store/useApp'

export interface Command { id: string; group: 'tools' | 'settings'; name: L; also?: readonly string[]; icon: LucideIcon; run: () => void; /** Ajustes que se encienden y se apagan. */ on?: () => boolean }

const S = useApp
const drawer = (d: Exclude<Drawer, null>) => (): void => S.setState({ drawer: d, menuOpen: true })
const lab = (k: Lab) => (): void => S.setState({ drawer: 'lab', lab: k, menuOpen: true })
const flip = (k: 'showOrbits' | 'showLabels' | 'reducedMotion' | 'diagnostics'): Pick<Command, 'run' | 'on'> => ({ run: () => S.setState((s) => ({ [k]: !s[k] })), on: () => S.getState()[k] })
const QUALITY: Record<(typeof LEVELS)[number], L> = { minimal: ['mínima', 'minimal'], low: ['baja', 'low'], medium: ['media', 'medium'], high: ['alta', 'high'], ultra: ['ultra', 'ultra'], cinematic: ['cinematográfica', 'cinematic'] }

export const COMMANDS: readonly Command[] = [
  { id: 'overview', group: 'tools', name: ['Vista general', 'Overview'], also: ['inicio', 'home', 'sistema solar', 'solar system'], icon: Home, run: goOverview },
  { id: 'compare', group: 'tools', name: ['Comparar planetas', 'Compare planets'], also: ['comparador', 'tamaños', 'sizes'], icon: Scale, run: () => changeScale('compare') },
  { id: 'orion', group: 'tools', name: ['Preguntar a ORION', 'Ask ORION'], also: ['asistente', 'assistant', 'pregunta', 'question', 'duda', 'chat', 'ayudante', 'helper', 'explicación', 'explanation'], icon: Bot, run: drawer('orion') },
  { id: 'academy', group: 'tools', name: ['Academia ORBITA', 'ORBITA Academy'], also: ['cursos', 'courses', 'lecciones', 'lessons', 'preguntas', 'quiz', 'retos', 'challenges', 'logros', 'badges', 'insignias', 'achievements', 'progreso', 'progress', 'aprender', 'learn', 'nivel', 'level'], icon: GraduationCap, run: () => S.setState({ academy: '' }) },
  { id: 'versus', group: 'tools', name: ['Comparador del universo', 'Universe comparison'], also: ['comparar estrellas', 'compare stars', 'comparar galaxias', 'compare galaxies', 'cuántas Tierras caben en el Sol', 'how many Earths fit in the Sun', 'tamaños', 'sizes', 'escala', 'scale'], icon: Scale, run: () => S.setState({ versus: true }) },
  { id: 'tour', group: 'tools', name: ['Recorrido guiado', 'Guided tour'], also: ['visita', 'narración', 'narration'], icon: Route, run: startTour },
  { id: 'ship', group: 'tools', name: ['Pilota tu nave', 'Pilot your ship'], also: ['nave espacial', 'spaceship', 'cabina', 'cockpit', 'volar', 'piloto automático', 'autopilot'], icon: Rocket, run: () => enterPilot('ship') },
  { id: 'suit', group: 'tools', name: ['Paseo espacial', 'Spacewalk'], also: ['astronauta', 'astronaut', 'EVA', 'microgravedad', 'microgravity', 'traje', 'suit'], icon: PersonStanding, run: () => enterPilot('suit') },
  { id: 'free', group: 'tools', name: ['Cámara libre', 'Free camera'], also: ['volar', 'primera persona', 'first person', 'WASD'], icon: Navigation, run: enterFree },
  { id: 'missions', group: 'tools', name: ['Misiones espaciales', 'Space missions'], also: ['sondas', 'naves', 'probes', 'spacecraft'], icon: Rocket, run: drawer('missions') },
  { id: 'scales', group: 'tools', name: ['Escalas del universo', 'Scales of the universe'], also: ['niveles', 'zoom', 'levels', 'cosmos', 'fuera del sistema solar'], icon: Expand, run: drawer('scales') },
  { id: 'stars', group: 'tools', name: ['Estrellas', 'Stars'], also: ['clases', 'enana', 'gigante', 'supergigante', 'dwarf', 'giant', 'classes'], icon: Sparkle, run: drawer('stars') },
  { id: 'nebulae', group: 'tools', name: ['Nebulosas', 'Nebulae'], also: ['nube', 'gas', 'polvo', 'cloud', 'dust', 'nebula', 'nebulosa'], icon: Cloud, run: drawer('nebulae') },
  { id: 'galaxies', group: 'tools', name: ['Galaxias', 'Galaxies'], also: ['espiral', 'spiral', 'elíptica', 'elliptical', 'galaxia', 'galaxy'], icon: Tornado, run: drawer('galaxies') },
  { id: 'structures', group: 'tools', name: ['Grandes estructuras', 'Large structures'], also: ['cúmulo', 'cluster', 'globular', 'vacío', 'void', 'filamento', 'filament', 'supercúmulo', 'supercluster'], icon: Network, run: drawer('structures') },
  { id: 'trips', group: 'tools', name: ['Viajes espaciales', 'Space travel'], also: ['viajar', 'travel', 'velocidad', 'speed', 'warp', 'cuánto se tarda', 'how long'], icon: Rocket, run: drawer('trips') },
  { id: 'holes', group: 'tools', name: ['Agujeros negros', 'Black holes'], also: ['horizonte de sucesos', 'event horizon', 'disco de acreción', 'accretion disc', 'lente gravitacional', 'gravitational lens', 'relatividad', 'relativity'], icon: CircleDashed, run: drawer('holes') },
  { id: 'events', group: 'tools', name: ['Eventos cósmicos', 'Cosmic events'], also: ['fenómenos extremos', 'extreme phenomena', 'explosiones', 'explosions', 'simulaciones', 'simulations'], icon: Zap, run: drawer('events') },
  { id: 'observatory', group: 'tools', name: ['Observatorio', 'Observatory'], also: ['telescopio', 'telescope', 'constelaciones', 'constellations', 'cielo', 'sky', 'estrellas esta noche', 'binoculares', 'planetario', 'planetarium', 'infrarrojo', 'rayos X', 'radio'], icon: Telescope, run: () => S.setState({ observatory: true }) },
  { id: 'beyond', group: 'tools', name: ['Más allá de lo conocido', 'Beyond the known'], also: ['misterios', 'mysteries', 'enigmas'], icon: HelpCircle, run: () => S.setState({ beyond: 'dark-matter' }) },
  ...TOPICS.map((x): Command => ({ id: `beyond-${x.id}`, group: 'tools', name: x.name, also: ['más allá de lo conocido', 'misterio', 'mystery'], icon: HelpCircle, run: () => S.setState({ beyond: x.id }) })),
  { id: 'universe', group: 'tools', name: ['Historia del universo', 'History of the universe'], also: ['Big Bang', 'inflación', 'inflation', 'edades oscuras', 'dark ages', 'primeras estrellas', 'first stars', 'dinosaurios', 'dinosaurs', 'origen del universo', 'origin of the universe', 'fin del universo', 'end of the universe'], icon: History, run: () => S.setState({ history: true }) },
  { id: 'life', group: 'tools', name: ['Vida de una estrella', 'Life of a star'], also: ['evolución estelar', 'stellar evolution', 'futuro del Sol', 'future of the Sun', 'gigante roja', 'red giant', 'enana blanca', 'white dwarf', 'protoestrella', 'protostar', 'nebulosa planetaria', 'planetary nebula'], icon: Sparkle, run: () => S.setState({ life: true }) },
  { id: 'walk', group: 'tools', name: ['Pisar otros mundos', 'Walk on other worlds'], also: ['superficie', 'surface', 'caminar', 'aterrizar', 'land', 'primera persona', 'first person', 'terreno', 'terrain', 'saltar', 'jump', 'atmósfera de Júpiter'], icon: Footprints, run: () => S.setState({ walk: 'moon' }) },
  ...[...WALK_SOLID, ...WALK_GAS].map((id): Command => { const n = getBody(id).name, gas = WALK_GAS.includes(id); return { id: `walk-${id}`, group: 'tools', name: gas ? [`Entrar en las nubes de ${n[0]}`, `Dive into the clouds of ${n[1]}`] : [`Pisar ${id === 'moon' || id === 'earth' ? 'la ' : ''}${n[0]}`, `Walk on ${id === 'moon' ? 'the ' : ''}${n[1]}`], also: ['caminar', 'aterrizar', 'superficie', 'land', 'surface'], icon: Footprints, run: () => S.setState({ walk: id }) } }),
  { id: 'mars-sky', group: 'tools', name: ['Un atardecer en Marte', 'A sunset on Mars'], also: ['ocaso', 'amanecer', 'cielo de Marte', 'sunrise', 'Martian sky'], icon: Sunrise, run: () => enterSky(SKY_PLACE) },
  { id: 'earth-layers', group: 'tools', name: ['La Tierra de cerca', 'Earth up close'], also: ['capas', 'layers', 'ciudades', 'cities', 'fronteras', 'borders', 'satélites artificiales', 'satellites', 'mapa', 'map'], icon: Earth, run: () => { selectBody('earth'); S.setState({ drawer: 'earth', menuOpen: true }) } },
  { id: 'almanac', group: 'tools', name: ['Calendario del cielo', 'Sky calendar'], also: ['eclipse', 'eclipses', 'lluvia de meteoros', 'meteor shower', 'perseidas', 'conjunción', 'oposición', 'opposition', 'equinoccio', 'solsticio', 'tránsito'], icon: CalendarDays, run: drawer('almanac') },
  { id: 'cosmology', group: 'tools', name: ['Cosmología', 'Cosmology'], also: ['expansión', 'expansion', 'corrimiento al rojo', 'redshift', 'materia oscura', 'dark matter', 'energía oscura', 'dark energy', 'horizonte', 'horizon', 'comóvil', 'comoving'], icon: Radar, run: drawer('cosmology') },
  { id: 'exo', group: 'tools', name: ['Exoplanetas', 'Exoplanets'], also: ['otros mundos', 'zona habitable', 'habitable zone', 'NASA'], icon: Earth, run: drawer('exo') },
  // Los niveles 6 a 8 ya salen entre las regiones.
  ...SCALES.filter((id) => !['kuiper', 'heliosphere', 'oort'].includes(id)).map((id): Command => ({ id: `level-${id}`, group: 'tools', name: LEVEL_INFO[id].name, icon: Expand, run: () => visitLevel(id) })),
  { id: 'regions', group: 'tools', name: ['Regiones del sistema solar', 'Regions of the solar system'], also: ['cinturones', 'belts'], icon: Waves, run: drawer('regions') },
  ...SCENARIOS.map((s): Command => ({ id: `whatif-${s.id}`, group: 'tools', name: s.name, also: ['qué pasaría si', 'what if', 'laboratorio', 'laboratory', 'simulación', 'simulation'], icon: FlaskConical, run: () => S.setState({ whatIf: s.id }) })),
  { id: 'weight', group: 'tools', name: ['¿Cuánto pesarías?', 'How much would you weigh?'], also: ['peso', 'masa', 'gravedad', 'weight', 'mass', 'gravity'], icon: Gauge, run: lab('weight') },
  { id: 'age', group: 'tools', name: ['¿Qué edad tendrías?', 'How old would you be?'], also: ['edad', 'age', 'cumpleaños', 'birthday', 'años'], icon: CalendarDays, run: lab('age') },
  { id: 'birth', group: 'tools', name: ['El universo cuando naciste', 'The universe when you were born'], also: ['nacimiento', 'birth', 'cumpleaños', 'birthday', 'cielo de mi nacimiento', 'fase lunar'], icon: Sparkle, run: lab('birth') },
  { id: 'jump', group: 'tools', name: ['¿Cuánto saltarías?', 'How high would you jump?'], also: ['salto', 'jump', 'gravedad', 'gravity'], icon: Gauge, run: lab('jump') },
  { id: 'light', group: 'tools', name: ['Velocidad de la luz', 'Speed of light'], also: ['rayo de luz', 'light ray'], icon: Lightbulb, run: lab('light') },
  { id: 'align', group: 'tools', name: ['Alineaciones de planetas', 'Planet alignments'], also: ['conjunción', 'conjunction'], icon: CircleDot, run: lab('align') },
  { id: 'xray', group: 'tools', name: ['Interior de la Tierra (rayos X)', 'Inside the Earth (X-ray)'], also: ['núcleo', 'manto', 'capas', 'core', 'mantle', 'layers'], icon: FlaskConical, run: () => { if (S.getState().xray) return; selectBody('earth'); toggleXray('earth') } },
  { id: 'rings', group: 'tools', name: ['Cruzar los anillos de Saturno', "Cross Saturn's rings"], also: ['hielo', 'ice'], icon: Orbit, run: crossRings },
  { id: 'date', group: 'tools', name: ['Ir a una fecha', 'Go to a date'], also: ['calendario', 'eclipse', 'tiempo', 'calendar', 'time'], icon: CalendarDays, run: () => S.setState({ modal: 'date' }) },
  { id: 'cine', group: 'tools', name: ['Modo cinematográfico', 'Cinematic mode'], also: ['protector de pantalla', 'screensaver'], icon: Clapperboard, run: drawer('cine') },
  { id: 'photo', group: 'tools', name: ['Modo foto', 'Photo mode'], also: ['fotografía', 'photography', 'captura', 'imagen', 'vídeo', 'grabar', 'screenshot', 'picture', 'video', 'record'], icon: Camera, run: () => S.setState({ photo: true, drawer: null }) },
  { id: 'hide', group: 'tools', name: ['Ocultar la interfaz', 'Hide the interface'], icon: Eye, run: () => S.setState({ clean: true }) },
  { id: 'history', group: 'tools', name: ['Historial', 'History'], also: ['visitados', 'visited'], icon: History, run: drawer('history') },
  { id: 'guide', group: 'settings', name: ['Guía inicial', 'Quick guide'], also: ['tutorial', 'cómo se usa', 'how to'], icon: Compass, run: () => S.setState({ tutorial: 0 }) },
  { id: 'share', group: 'tools', name: ['Compartir esta vista', 'Share this view'], also: ['enlace', 'copiar', 'link', 'copy'], icon: Share2, run: () => S.setState({ modal: 'share' }) },
  { id: 'favorites', group: 'tools', name: ['Favoritos', 'Favorites'], icon: Star, run: drawer('favorites') },
  { id: 'orbits', group: 'settings', name: ['Líneas de las órbitas', 'Orbit lines'], also: ['trayectorias'], icon: Orbit, ...flip('showOrbits') },
  { id: 'labels', group: 'settings', name: ['Nombres de los cuerpos', 'Body names'], also: ['etiquetas', 'rótulos', 'labels'], icon: Tag, ...flip('showLabels') },
  { id: 'motion', group: 'settings', name: ['Movimiento reducido', 'Reduced motion'], also: ['accesibilidad', 'animaciones', 'accessibility', 'animations'], icon: Eye, ...flip('reducedMotion') },
  { id: 'diagnostics', group: 'settings', name: ['Diagnóstico de rendimiento', 'Performance diagnostics'], also: ['FPS', 'F3'], icon: Gauge, ...flip('diagnostics') },
  { id: 'sound', group: 'settings', name: ['Sonido', 'Sound'], also: ['música', 'volumen', 'music', 'volume', 'silencio', 'mute'], icon: Volume2, run: () => { setAudio(!S.getState().audio) }, on: () => S.getState().audio },
  { id: 'language', group: 'settings', name: ['Cambiar a inglés', 'Switch to Spanish'], also: ['idioma', 'language', 'English', 'español'], icon: Languages, run: () => S.setState((s) => ({ lang: s.lang === 'es' ? 'en' : 'es' })) },
  { id: 'visual', group: 'settings', name: ['Escala visual', 'Visual scale'], icon: Compass, run: () => changeScale('visual'), on: () => S.getState().scale === 'visual' },
  { id: 'real', group: 'settings', name: ['Escala real', 'Real scale'], also: ['tamaños reales', 'distancias reales', 'realista', 'realistic'], icon: Compass, run: () => changeScale('real'), on: () => S.getState().scale === 'real' },
  ...LEVELS.map((q): Command => ({ id: `q-${q}`, group: 'settings', name: [`Calidad ${QUALITY[q][0]}`, `${QUALITY[q][1][0]!.toUpperCase()}${QUALITY[q][1].slice(1)} quality`], also: ['gráficos', 'graphics'], icon: Settings, run: () => S.setState({ quality: q }), on: () => S.getState().quality === q })),
  { id: 'settings', group: 'settings', name: ['Configuración', 'Settings'], also: ['ajustes', 'opciones', 'options', 'preferences'], icon: Settings, run: () => S.setState({ modal: 'settings' }) },
  { id: 'app', group: 'settings', name: ['Instalar y usar sin conexión', 'Install and use offline'], also: ['aplicación', 'app', 'PWA', 'offline', 'descargar', 'download', 'caché', 'cache'], icon: Download, run: () => S.setState({ modal: 'app' }) },
  { id: 'pad', group: 'settings', name: ['Configurar el mando', 'Set up the gamepad'], also: ['joystick', 'gamepad', 'controller', 'palanca', 'Xbox', 'PlayStation', 'vibración', 'vibration'], icon: Gamepad2, run: () => S.setState({ modal: 'pad' }) },
  { id: 'help', group: 'settings', name: ['Ayuda y atajos de teclado', 'Help and keyboard shortcuts'], also: ['controles', 'controls'], icon: Compass, run: () => S.setState({ modal: 'help' }) },
  { id: 'credits', group: 'settings', name: ['Créditos y fuentes', 'Credits and sources'], also: ['licencias', 'licenses', 'NASA', 'ESA'], icon: Star, run: () => S.setState({ modal: 'credits' }) },
]
