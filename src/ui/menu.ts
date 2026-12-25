/** Menú lateral: categorías y lo que contiene cada una. */
import { Bot, Zap, Expand, Aperture, CalendarDays, Camera, CircleDashed, CircleDot, Clapperboard, Cloud, Compass, Earth, FlaskConical, Footprints, Gauge, Globe, GraduationCap, HelpCircle, History, Image, Layers, Lightbulb, MapPin, Moon, Mountain, Navigation, Network, Radar, Orbit, PersonStanding, Rocket, Route, Satellite, Scale, Settings, Share2, Sparkle, Sparkles, Star, Sunrise, Tag, Telescope, Tornado, User, Waves, type LucideIcon } from 'lucide-react'
import type { L } from '@/data/types'
import { changeScale, crossRings, enterFree, enterPilot, enterSky, leaveCompare, playEncounter, selectBody, startTour } from '@/engine/actions'
import { useApp, type Drawer, type MenuCategory } from '@/store/useApp'
import { SKY_PLACE } from './WorldPanel'

type Panel = Exclude<Drawer, null>
export interface MenuItem { name: L; note?: L; icon: LucideIcon; /** Cajón que abre, o acción. */ open?: Panel; run?: () => void; on?: (s: ReturnType<typeof useApp.getState>) => boolean }

const S = useApp
const modal = (m: 'date' | 'share' | 'settings' | 'help') => (): void => S.setState({ modal: m })
/** Abre un mundo y sus capas o lugares. */
const layers = (id: string, open: Panel) => (): void => { selectBody(id); S.setState({ drawer: open, menuOpen: true }) }

export const CATEGORIES: readonly { id: MenuCategory; name: L; icon: LucideIcon; items: readonly MenuItem[] }[] = [
  { id: 'explore', name: ['Exploración', 'Explore'], icon: Globe, items: [
    { name: ['Escalas del universo', 'Scales of the universe'], note: ['Del suelo al universo observable', 'From the ground to the observable universe'], icon: Expand, open: 'scales' },
    { name: ['Estrellas', 'Stars'], note: ['De enanas rojas a púlsares', 'From red dwarfs to pulsars'], icon: Sparkle, open: 'stars' },
    { name: ['Exoplanetas', 'Exoplanets'], note: ['Miles de mundos de otras estrellas', 'Thousands of worlds around other stars'], icon: Earth, open: 'exo' },
    { name: ['Nebulosas', 'Nebulae'], note: ['Quince nubes para atravesar', 'Fifteen clouds to fly through'], icon: Cloud, open: 'nebulae' },
    { name: ['Galaxias', 'Galaxies'], note: ['Doce islas de estrellas', 'Twelve islands of stars'], icon: Tornado, open: 'galaxies' },
    { name: ['Agujeros negros', 'Black holes'], note: ['Orbita, cae y mira cómo se curva la luz', 'Orbit, fall in and watch light bend'], icon: CircleDashed, open: 'holes' },
    { name: ['Eventos cósmicos', 'Cosmic events'], note: ['Supernovas, choques y púlsares, paso a paso', 'Supernovae, collisions and pulsars, step by step'], icon: Zap, open: 'events' },
    { name: ['Grandes estructuras', 'Large structures'], note: ['Cúmulos, vacíos y la red cósmica', 'Clusters, voids and the cosmic web'], icon: Network, open: 'structures' },
    { name: ['Planetas', 'Planets'], note: ['Con el Sol y los planetas enanos', 'With the Sun and dwarf planets'], icon: Globe, open: 'planets' },
    { name: ['Satélites naturales', 'Natural satellites'], icon: Moon, open: 'moons' },
    { name: ['Asteroides y cometas', 'Asteroids and comets'], note: ['Y los visitantes interestelares', 'And interstellar visitors'], icon: Sparkles, open: 'asteroids' },
    { name: ['Regiones', 'Regions'], note: ['De los troyanos a la nube de Oort', 'From the trojans to the Oort cloud'], icon: Waves, open: 'regions' },
    { name: ['La Tierra de cerca', 'Earth up close'], note: ['Ciudades, fronteras y satélites', 'Cities, borders and satellites'], icon: Satellite, run: layers('earth', 'earth') },
    { name: ['Lugares de la Luna', 'Places on the Moon'], icon: MapPin, run: layers('moon', 'world') },
    { name: ['Lugares de Marte', 'Places on Mars'], icon: Mountain, run: layers('mars', 'world') },
  ] },
  { id: 'experiences', name: ['Experiencias', 'Experiences'], icon: Telescope, items: [
    { name: ['Viajes espaciales', 'Space travel'], note: ['De cualquier lugar a otro, a la velocidad que elijas', 'From anywhere to anywhere, at the speed you choose'], icon: Rocket, open: 'trips' },
    { name: ['Recorrido guiado', 'Guided tour'], note: ['Del Sol a los límites del sistema solar', 'From the Sun to the edge of the solar system'], icon: Route, run: startTour },
    { name: ['Modo cinematográfico', 'Cinematic mode'], note: ['Recorridos propios y protector de pantalla', 'Your own tours and a screensaver'], icon: Clapperboard, open: 'cine' },
    { name: ['Modo foto', 'Photo mode'], note: ['Fotos en 4K y vídeo', '4K photos and video'], icon: Camera, run: () => S.setState({ photo: true, drawer: null }) },
    { name: ['Pilota tu nave', 'Pilot your ship'], note: ['Cabina, radar y piloto automático', 'Cockpit, radar and autopilot'], icon: Rocket, run: () => enterPilot('ship') },
    { name: ['Paseo espacial', 'Spacewalk'], note: ['Flota fuera de la nave', 'Float outside the ship'], icon: PersonStanding, run: () => enterPilot('suit') },
    { name: ['Cámara libre', 'Free camera'], note: ['Vuela en primera persona', 'Fly in first person'], icon: Navigation, run: enterFree },
    { name: ['Un atardecer en Marte', 'A sunset on Mars'], icon: Sunrise, run: () => enterSky(SKY_PLACE) },
    { name: ['Cruzar los anillos de Saturno', "Cross Saturn's rings"], icon: Orbit, run: crossRings },
    { name: ['El paso de Apofis en 2029', 'The 2029 Apophis flyby'], icon: Rocket, run: () => playEncounter('apophis') },
    { name: ['El impacto de DART', 'The DART impact'], icon: CircleDot, run: () => playEncounter('dart') },
  ] },
  { id: 'science', name: ['Ciencia', 'Science'], icon: FlaskConical, items: [
    { name: ['Misiones espaciales', 'Space missions'], note: ['Revive sus viajes', 'Relive their journeys'], icon: Rocket, open: 'missions' },
    { name: ['Comparador', 'Compare'], note: ['Los tamaños, uno al lado de otro', 'Sizes, side by side'], icon: Scale, run: () => (S.getState().scale === 'compare' ? leaveCompare() : changeScale('compare')), on: (s) => s.scale === 'compare' },
    { name: ['Comparador del universo', 'Universe comparison'], note: ['De una persona a una galaxia, a la misma escala', 'From a person to a galaxy, to the same scale'], icon: Scale, run: () => S.setState({ versus: true }) },
    { name: ['Pisar otros mundos', 'Walk on other worlds'], note: ['Pasea por la Luna, Marte o Titán', 'Stroll on the Moon, Mars or Titan'], icon: Footprints, run: () => useApp.setState({ walk: 'moon' }) },
    { name: ['Observatorio', 'Observatory'], note: ['El cielo de tu ciudad, con telescopio', 'The sky from your city, with a telescope'], icon: Telescope, run: () => useApp.setState({ observatory: true }) },
    { name: ['Calendario del cielo', 'Sky calendar'], note: ['Eclipses, lluvias de meteoros y planetas', 'Eclipses, meteor showers and planets'], icon: CalendarDays, open: 'almanac' },
    { name: ['Fechas y sucesos', 'Dates and events'], icon: CalendarDays, run: modal('date') },
    { name: ['¿Qué pasaría si…?', 'What if…?'], note: ['Quita el Sol, acerca la Luna y mira qué ocurre', 'Remove the Sun, bring the Moon closer and see what happens'], icon: FlaskConical, run: () => S.setState({ whatIf: 'no-sun' }) },
    { name: ['Crea tu sistema solar', 'Create your solar system'], note: ['Estrellas, planetas y lunas a tu gusto', 'Stars, planets and moons your way'], icon: Orbit, run: () => S.setState({ whatIf: 'creator' }) },
    { name: ['Laboratorio', 'Laboratory'], icon: Gauge, open: 'lab' },
    { name: ['Cosmología', 'Cosmology'], note: ['Expansión, horizontes y materia oscura', 'Expansion, horizons and dark matter'], icon: Radar, open: 'cosmology' },
  ] },
  { id: 'learning', name: ['Aprendizaje', 'Learning'], icon: GraduationCap, items: [
    { name: ['Academia ORBITA', 'ORBITA Academy'], note: ['Cursos, retos, misiones y logros', 'Courses, challenges, missions and badges'], icon: GraduationCap, run: () => S.setState({ academy: '' }) },
    { name: ['Preguntar a ORION', 'Ask ORION'], note: ['Dudas sobre lo que ves, con respuesta', 'Questions about what you see, answered'], icon: Bot, run: () => S.setState({ drawer: 'orion', menuOpen: true }) },
    { name: ['Historia del universo', 'History of the universe'], note: ['Desde el Big Bang hasta la actualidad, y más allá', 'From the Big Bang to today, and beyond'], icon: History, run: () => S.setState({ history: true }) },
    { name: ['Más allá de lo conocido', 'Beyond the known'], note: ['Materia oscura, agujeros de gusano, vida inteligente y el final de todo', 'Dark matter, wormholes, intelligent life and the end of everything'], icon: HelpCircle, run: () => S.setState({ beyond: 'dark-matter' }) },
    { name: ['Vida de una estrella', 'Life of a star'], note: ['Del polvo a un agujero negro, y el futuro del Sol', 'From dust to a black hole, and the Sun’s future'], icon: Sparkle, run: () => S.setState({ life: true }) },
    { name: ['¿Cuánto pesarías?', 'How much would you weigh?'], icon: Gauge, run: () => S.setState({ drawer: 'lab', lab: 'weight' }) },
    { name: ['¿Qué edad tendrías?', 'How old would you be?'], note: ['Tus años y cumpleaños en otros planetas', 'Your years and birthdays on other planets'], icon: CalendarDays, run: () => S.setState({ drawer: 'lab', lab: 'age' }) },
    { name: ['El universo cuando naciste', 'The universe when you were born'], note: ['Los planetas, la Luna y el cielo de ese día', 'The planets, the Moon and the sky of that day'], icon: Sparkle, run: () => S.setState({ drawer: 'lab', lab: 'birth' }) },
    { name: ['¿Cuánto saltarías?', 'How high would you jump?'], icon: Footprints, run: () => S.setState({ drawer: 'lab', lab: 'jump' }) },
    { name: ['Velocidad de la luz', 'Speed of light'], icon: Lightbulb, run: () => S.setState({ drawer: 'lab', lab: 'light' }) },
    { name: ['Alineaciones de planetas', 'Planet alignments'], icon: CircleDot, run: () => S.setState({ drawer: 'lab', lab: 'align' }) },
    { name: ['Cómo se usa ORBITA', 'How to use ORBITA'], icon: Compass, run: () => S.setState({ tutorial: 0, drawer: null }) },
    { name: ['Ayuda y atajos', 'Help and shortcuts'], icon: HelpCircle, run: modal('help') },
  ] },
  { id: 'personal', name: ['Personal', 'Personal'], icon: User, items: [
    { name: ['Favoritos', 'Favorites'], icon: Star, open: 'favorites' },
    { name: ['Historial', 'History'], note: ['Lo último que has visitado', 'What you visited last'], icon: History, open: 'history' },
    { name: ['Posiciones guardadas', 'Saved positions'], icon: Aperture, open: 'cameras' },
    { name: ['Capturas', 'Captures'], icon: Image, open: 'photos' },
    { name: ['Compartir esta vista', 'Share this view'], icon: Share2, run: modal('share') },
    { name: ['Configuración', 'Settings'], icon: Settings, run: modal('settings') },
  ] },
  { id: 'view', name: ['Vista', 'View'], icon: Layers, items: [
    { name: ['Órbitas', 'Orbits'], icon: Orbit, open: 'orbits' },
    { name: ['Nombres', 'Names'], icon: Tag, open: 'labels' },
  ] },
]
export const categoryOf = (d: Drawer): (typeof CATEGORIES)[number] | undefined => CATEGORIES.find((c) => c.id === d)
/** Categoría a la que se vuelve desde un cajón. */
export const parentOf = (d: Drawer): (typeof CATEGORIES)[number] | undefined => (d === 'earth' || d === 'world' ? CATEGORIES[0] : CATEGORIES.find((c) => c.items.some((i) => i.open === d)))
