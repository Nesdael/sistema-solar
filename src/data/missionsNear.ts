/**
 * Misiones a la Tierra, la Luna y Marte. Las fechas son UTC en la nave; donde solo hay día, la hora es libre.
 * Estado consultado el 23-12-2026.
 */
import { at, launch, m, today, type DeepMission, type NearId } from './moments'

export const NEAR_MISSIONS: Record<NearId, DeepMission> = {
  sputnik1: {
    id: 'sputnik1', agency: ['URSS (OKB-1)', 'USSR (OKB-1)'], launch: at('1957-10-04T19:28'), status: 'ended', source: 'nssdcSputnik',
    state: ['Se quemó al volver a la atmósfera el 4 de enero de 1958.', 'It burned up re-entering the atmosphere on January 4, 1958.'],
    goal: ['Poner por primera vez un objeto en órbita y seguir su señal desde el suelo.', 'Place an object in orbit for the first time and follow its signal from the ground.'],
    moments: [
      launch('1957-10-04T19:34', ['Una esfera de 58 cm despega de Baikonur. Empieza la era espacial.', 'A 58 cm sphere lifts off from Baikonur. The space age begins.'], 'low'),
      m('1957-10-05T00:10', 'craft', ['Bip, bip, bip', 'Beep, beep, beep'], ['Sus dos emisoras se oyen en todo el mundo. Los radioaficionados siguen su paso cada 96 minutos.', 'Its two transmitters are heard around the world. Radio amateurs follow it every 96 minutes.'], 'low'),
      m('1957-10-26', 'earth', ['Se queda en silencio', 'It falls silent'], ['Las baterías se agotan tras 21 días.', 'The batteries run out after 21 days.'], 'low'),
      m('1958-01-04', 'earth', ['Fin de la misión', 'End of mission'], ['El roce con la atmósfera lo hace caer y se quema, tres meses después de despegar.', 'Atmospheric drag brings it down and it burns up, three months after launch.'], 'low'),
    ],
  },
  vostok1: {
    id: 'vostok1', agency: ['URSS (OKB-1)', 'USSR (OKB-1)'], launch: at('1961-04-12T06:07'), status: 'ended', source: 'esaVostok',
    state: ['Terminó el mismo día, el 12 de abril de 1961. La cápsula se conserva en un museo.', 'It ended the same day, April 12, 1961. The capsule is kept in a museum.'],
    goal: ['Llevar a una persona al espacio y traerla de vuelta con vida.', 'Take a person to space and bring them back alive.'],
    moments: [
      launch('1961-04-12T06:07:40', ['«¡Poyéjali!», «¡vamos!», dice Yuri Gagarin al despegar de Baikonur.', '“Poyekhali!”, “Let’s go!”, says Yuri Gagarin as he lifts off from Baikonur.'], 'low'),
      m('1961-04-12T06:18:30', 'craft', ['Primera persona en órbita', 'First person in orbit'], ['Con 27 años, ve la Tierra desde fuera. La nave vuela sola: nadie sabe si podrá pilotar sin peso.', 'Aged 27, he sees Earth from outside. The craft flies itself: nobody knows if he could pilot while weightless.'], 'low'),
      m('1961-04-12T07:25:48', 'earth', ['Frena sobre África', 'Braking over Africa'], ['El motor se enciende 42 segundos para volver. El módulo de equipos tarda en soltarse y la cápsula gira durante diez minutos.', 'The engine fires for 42 seconds to come back. The equipment module is slow to separate and the capsule spins for ten minutes.'], 'low'),
      m('1961-04-12T07:53', 'earth', ['Aterrizaje', 'Landing'], ['Se eyecta a 7 km de altura y baja en su propio paracaídas cerca de Engels. Han pasado 108 minutos.', 'He ejects at an altitude of 7 km and comes down under his own parachute near Engels. It has taken 108 minutes.'], 'low'),
    ],
  },
  hubble: {
    id: 'hubble', agency: ['NASA · ESA', 'NASA · ESA'], launch: at('1990-04-24T12:34'), status: 'active', source: 'nasaHubble',
    state: ['Sigue observando con un solo giroscopio. El roce lo va bajando: la NASA busca cómo subir su órbita antes de que caiga, hacia 2033.', 'It keeps observing with a single gyroscope. Drag is lowering it: NASA is looking for a way to raise its orbit before it falls, around 2033.'],
    goal: ['Ver el universo sin el estorbo de la atmósfera.', 'See the universe without the atmosphere in the way.'],
    moments: [
      m('1990-04-25T19:50', 'craft', ['Suelta del Discovery', 'Release from Discovery'], ['El transbordador lo deja en órbita. Pronto se descubre que su espejo está mal pulido.', 'The shuttle leaves it in orbit. It soon turns out its mirror was ground to the wrong shape.'], 'low'),
      m('1993-12-10', 'craft', ['Vuelve a ver bien', 'Its sight is restored'], ['Tras cinco paseos espaciales lleva una óptica que corrige el defecto.', 'After five spacewalks it carries optics that correct the flaw.'], 'low'),
      m('1995-12-18', 'back', ['Campo Profundo', 'Deep Field'], ['Mira diez días a un hueco casi negro del cielo y aparecen unas 3000 galaxias.', 'It stares for ten days at a nearly black patch of sky and some 3,000 galaxies appear.'], 'low'),
      m('2009-05-19', 'craft', ['Última visita', 'Last visit'], ['El Atlantis lo despide con cámaras y giroscopios nuevos. Nadie ha vuelto desde entonces.', 'Atlantis says goodbye after fitting new cameras and gyroscopes. Nobody has been back since.'], 'low'),
      m('2024-06-14', 'craft', ['Con un solo giroscopio', 'On a single gyroscope'], ['Cambia de modo de trabajo para guardar otro de reserva.', 'It switches its way of working to keep another in reserve.'], 'low'),
      today(['Lleva más de 36 años en órbita y ha perdido unos 130 km de altura.', 'It has been in orbit for more than 36 years and has lost about 130 km of altitude.'], 'earth'),
    ],
  },
  iss: {
    id: 'iss', agency: ['NASA · Roscosmos · ESA · JAXA · CSA', 'NASA · Roscosmos · ESA · JAXA · CSA'], launch: at('1998-11-20T06:40'), status: 'active', source: 'nasaIss',
    state: ['Habitada. La tripulación de la Expedición 75 trabaja a bordo.', 'Inhabited. The Expedition 75 crew is working on board.'],
    goal: ['Vivir y hacer ciencia sin peso de forma permanente, entre varios países.', 'Live and do science in weightlessness permanently, among several countries.'],
    moments: [
      launch('1998-11-20T06:50', ['Sube Zaryá, el primer módulo. Dos semanas después se le une Unity.', 'Zarya, the first module, goes up. Two weeks later Unity joins it.'], 'low'),
      m('2000-11-02T09:21', 'craft', ['Primera tripulación', 'First crew'], ['Llegan Bill Shepherd, Yuri Gidzenko y Serguéi Krikaliov. Desde ese día siempre ha habido alguien.', 'Bill Shepherd, Yuri Gidzenko and Sergei Krikalev arrive. There has been someone on board ever since.'], 'low'),
      m('2011-05-27', 'craft', ['Montaje completo', 'Assembly complete'], ['Termina la construcción de la parte estadounidense, tras más de 150 paseos espaciales. Es la forma del modelo que ves.', 'The US segment is finished after more than 150 spacewalks. That is the shape of the model you see.'], 'low'),
      m('2025-11-02', 'earth', ['25 años habitada', '25 years inhabited'], ['Un cuarto de siglo sin quedarse vacía ni un día.', 'A quarter of a century without being empty for a single day.'], 'low'),
      today(['Da la vuelta a la Tierra cada hora y media.', 'It circles the Earth every hour and a half.'], 'earth'),
    ],
  },
  webb: {
    id: 'webb', agency: ['NASA · ESA · CSA', 'NASA · ESA · CSA'], launch: at('2021-12-25T12:20'), status: 'active', source: 'nasaWebb',
    state: ['En plena actividad. Un lanzamiento muy preciso ahorró combustible para unos 20 años.', 'Fully active. A very precise launch saved enough fuel for about 20 years.'],
    goal: ['Captar en infrarrojo las primeras galaxias y el aire de planetas de otras estrellas.', 'Capture in infrared the first galaxies and the air of planets around other stars.'],
    moments: [
      launch('2021-12-25T13:10', ['Sale plegado en un Ariane 5 desde la Guayana Francesa.', 'It leaves folded inside an Ariane 5 from French Guiana.']),
      m('2022-01-04', 'craft', ['Despliega el parasol', 'The sunshield unfolds'], ['Cinco láminas finas como un pelo, del tamaño de una pista de tenis. Detrás hace −230 °C.', 'Five sheets as thin as a hair, the size of a tennis court. Behind them it is −230 °C.']),
      m('2022-01-24T19:00', 'earth', ['Llega a L2', 'It reaches L2'], ['A 1,5 millones de km, gira alrededor de un punto donde siempre tiene el Sol y la Tierra a la espalda.', '1.5 million km away, it loops around a point where the Sun and Earth are always behind it.'], 'halo'),
      m('2022-07-12', 'back', ['Primeras imágenes', 'First images'], ['Un trozo de cielo del tamaño de un grano de arena a un brazo de distancia muestra miles de galaxias.', 'A patch of sky the size of a grain of sand at arm’s length shows thousands of galaxies.']),
      m('2026-01-28', 'back', ['La galaxia más lejana', 'The most distant galaxy'], ['Se confirma MoM-z14: la vemos como era 280 millones de años después del Big Bang.', 'MoM-z14 is confirmed: we see it as it was 280 million years after the Big Bang.']),
      today(['Da una vuelta a L2 cada seis meses y acompaña a la Tierra alrededor del Sol.', 'It loops around L2 every six months and travels with Earth around the Sun.'], 'earth'),
    ],
  },
  apollo11: {
    id: 'apollo11', agency: ['NASA', 'NASA'], launch: at('1969-07-16T13:32'), status: 'ended', source: 'nasaApollo11',
    state: ['Terminó el 24 de julio de 1969. La base del módulo Eagle sigue en el mar de la Tranquilidad.', 'It ended on July 24, 1969. The base of the Eagle module is still in the Sea of Tranquility.'],
    goal: ['Llevar personas a la superficie de la Luna y traerlas de vuelta.', 'Take people to the surface of the Moon and bring them back.'],
    moments: [
      launch('1969-07-16T13:45', ['Armstrong, Aldrin y Collins dan vuelta y media a la Tierra para comprobar la nave.', 'Armstrong, Aldrin and Collins circle the Earth one and a half times to check the craft.']),
      m('1969-07-16T16:23', 'earth', ['Rumbo a la Luna', 'Bound for the Moon'], ['El último motor del Saturno V los lanza a 39 000 km/h.', 'The Saturn V’s last engine sends them off at 39,000 km/h.'], 'leave'),
      m('1969-07-19T17:28', 'moon', ['En órbita de la Luna', 'In lunar orbit'], ['Frenan detrás de la Luna, sin contacto con la Tierra. Darán 30 vueltas.', 'They brake behind the Moon, out of contact with Earth. They will circle it 30 times.'], 'moon'),
      m('1969-07-20T20:17:40', 'craft', ['«El Eagle ha aterrizado»', '“The Eagle has landed”'], ['Armstrong esquiva un cráter lleno de rocas y se posa con poco combustible. Collins sigue en órbita.', 'Armstrong steers past a boulder-filled crater and lands with little fuel left. Collins stays in orbit.']),
      m('1969-07-21T02:56:15', 'craft', ['El primer paso', 'The first step'], ['Unos 600 millones de personas lo ven en directo. Caminan dos horas y media y recogen 21,5 kg de muestras.', 'Some 600 million people watch live. They walk for two and a half hours and collect 21.5 kg of samples.']),
      m('1969-07-21T17:54:10', 'moon', ['Despegue de la Luna', 'Lift-off from the Moon'], ['Tras 21 horas y media en el suelo suben a reunirse con Collins.', 'After 21 and a half hours on the ground they rise to meet Collins.'], 'rise'),
      m('1969-07-22T05:00', 'moon', ['Vuelta a casa', 'Heading home'], ['Encienden el motor detrás de la Luna y salen hacia la Tierra.', 'They fire the engine behind the Moon and set off for Earth.'], 'moon'),
      m('1969-07-24T16:49', 'earth', ['Amerizaje', 'Splashdown'], ['Caen en el Pacífico, a 24 km del portaaviones Hornet. Pasan tres semanas en cuarentena.', 'They come down in the Pacific, 24 km from the carrier Hornet. They spend three weeks in quarantine.'], 'home'),
    ],
  },
  apollo13: {
    id: 'apollo13', agency: ['NASA', 'NASA'], launch: at('1970-04-11T19:13'), status: 'ended', source: 'nasaApollo13',
    state: ['Terminó el 17 de abril de 1970 con los tres tripulantes a salvo.', 'It ended on April 17, 1970 with all three crew members safe.'],
    goal: ['Alunizar en Fra Mauro. Un accidente la convirtió en un rescate.', 'Land at Fra Mauro. An accident turned it into a rescue.'],
    moments: [
      launch('1970-04-11T19:27', ['Salen Jim Lovell, Jack Swigert y Fred Haise. Uno de los motores se apaga antes de tiempo, sin consecuencias.', 'Jim Lovell, Jack Swigert and Fred Haise depart. One engine shuts down early, with no consequences.']),
      m('1970-04-14T03:07:53', 'craft', ['«Houston, hemos tenido un problema»', '“Houston, we’ve had a problem”'], ['A 330 000 km de la Tierra explota un tanque de oxígeno. Se quedan sin aire, agua ni electricidad en la nave principal.', '330,000 km from Earth an oxygen tank explodes. The main craft loses its air, water and electricity.']),
      m('1970-04-15T00:21:35', 'moon', ['Por detrás de la Luna', 'Behind the Moon'], ['El módulo lunar es su bote salvavidas. Rodean la Luna a 254 km y llegan más lejos que nadie hasta 2026: 400 171 km de la Tierra.', 'The lunar module is their lifeboat. They swing round the Moon at 254 km and go farther than anyone until 2026: 400,171 km from Earth.'], 'moon'),
      m('1970-04-15T02:40:39', 'earth', ['El impulso de vuelta', 'The burn home'], ['El motor pensado para alunizar los acelera hacia la Tierra durante más de cuatro minutos.', 'The engine meant for landing speeds them toward Earth for more than four minutes.'], 'leave'),
      m('1970-04-17T18:06:30', 'earth', ['A salvo', 'Safe'], ['Tras cuatro días con frío y casi sin agua, caen en el Pacífico, cerca de Samoa.', 'After four cold days with almost no water, they come down in the Pacific, near Samoa.'], 'home'),
    ],
  },
  artemis1: {
    id: 'artemis1', agency: ['NASA · ESA', 'NASA · ESA'], launch: at('2022-11-16T06:47:44'), status: 'ended', source: 'nasaArtemis1',
    state: ['Terminó el 11 de diciembre de 2022. Abrió el camino a Artemis II.', 'It ended on December 11, 2022. It paved the way for Artemis II.'],
    goal: ['Probar el cohete SLS y la nave Orion alrededor de la Luna, sin tripulación.', 'Test the SLS rocket and the Orion spacecraft around the Moon, without a crew.'],
    moments: [
      launch('2022-11-16T08:55', ['El SLS vuela por primera vez y envía la Orion a la Luna.', 'The SLS flies for the first time and sends Orion to the Moon.']),
      m('2022-11-21T12:57', 'moon', ['Roza la Luna', 'Skimming the Moon'], ['Pasa a unos 130 km de la cara oculta y toma impulso.', 'It passes about 130 km above the far side and gains speed.'], 'moon'),
      m('2022-11-25T21:52', 'earth', ['Una órbita lejana', 'A distant orbit'], ['Empieza a rodear la Luna a unos 70 000 km de altura, en sentido contrario al de la propia Luna.', 'It starts circling the Moon some 70,000 km up, opposite to the Moon’s own motion.'], 'leave'),
      m('2022-11-28T21:05', 'back', ['Lo más lejos', 'The farthest point'], ['A 432 210 km de la Tierra: ninguna nave hecha para personas había llegado tan lejos.', '432,210 km from Earth: no craft built for people had ever gone so far.']),
      m('2022-12-05T16:43', 'moon', ['Segundo paso', 'Second pass'], ['Vuelve a rozar la Luna, a unos 128 km, para salir hacia casa.', 'It skims the Moon again, at about 128 km, to head home.'], 'moon'),
      m('2022-12-11T17:15', 'earth', ['Regreso', 'Return'], ['Entra en la atmósfera a 40 000 km/h y cae en el Pacífico, frente a Baja California.', 'It enters the atmosphere at 40,000 km/h and comes down in the Pacific, off Baja California.'], 'home'),
    ],
  },
  artemis2: {
    id: 'artemis2', agency: ['NASA · CSA · ESA', 'NASA · CSA · ESA'], launch: at('2026-04-01T22:35:12'), status: 'ended', source: 'nasaArtemis2',
    state: ['Terminó el 11 de abril de 2026 (UTC). Artemis III, en órbita de la Tierra, está prevista para 2027, y el alunizaje, para Artemis IV en 2028.', 'It ended on April 11, 2026 (UTC). Artemis III, in Earth orbit, is planned for 2027, and the landing for Artemis IV in 2028.'],
    goal: ['Volver a llevar personas alrededor de la Luna, por primera vez desde 1972.', 'Take people around the Moon again, for the first time since 1972.'],
    moments: [
      launch('2026-04-02T02:02', ['Reid Wiseman, Victor Glover, Christina Koch y Jeremy Hansen pasan un día en una órbita alta probando la Orion.', 'Reid Wiseman, Victor Glover, Christina Koch and Jeremy Hansen spend a day in a high orbit testing Orion.']),
      m('2026-04-02T23:52', 'earth', ['Rumbo a la Luna', 'Bound for the Moon'], ['Seis minutos de motor los ponen en una trayectoria que vuelve sola a la Tierra.', 'Six minutes of engine burn put them on a path that returns to Earth by itself.'], 'leave'),
      m('2026-04-06T23:01', 'moon', ['Alrededor de la Luna', 'Around the Moon'], ['Pasan a 6545 km de la cara oculta. Minutos después están a 406 771 km de la Tierra: nadie ha ido tan lejos.', 'They pass 6,545 km above the far side. Minutes later they are 406,771 km from Earth: nobody has gone farther.'], 'moon'),
      m('2026-04-10T23:46', 'earth', ['Regreso', 'Return'], ['La cápsula entra a 11 km/s y cae en el Pacífico, frente a la costa de California, tras nueve días.', 'The capsule enters at 11 km/s and comes down in the Pacific, off the coast of California, after nine days.'], 'home'),
    ],
  },
  curiosity: {
    id: 'curiosity', agency: ['NASA (JPL)', 'NASA (JPL)'], launch: at('2011-11-26T15:02'), status: 'active', source: 'nasaCuriosity',
    state: ['Sube por el monte Sharp y ha recorrido más de 38 km.', 'It is climbing Mount Sharp and has driven more than 38 km.'],
    goal: ['Averiguar si Marte tuvo alguna vez lo necesario para la vida.', 'Find out whether Mars ever had what life needs.'],
    moments: [
      launch('2011-11-26T15:55', ['Un laboratorio de casi una tonelada sale hacia Marte.', 'A laboratory weighing almost a ton leaves for Mars.']),
      m('2012-08-06T05:17:59', 'craft', ['Aterrizaje en Gale', 'Landing in Gale'], ['Una grúa volante lo baja con cuerdas hasta el suelo. Nunca se había hecho.', 'A flying crane lowers it to the ground on cables. It had never been done.']),
      m('2013-03-12', 'craft', ['Un lago habitable', 'A habitable lake'], ['La primera roca que perfora se formó en agua dulce que habría podido beberse.', 'The first rock it drills formed in fresh water that could have been drunk.']),
      m('2014-09-11', 'craft', ['Al pie del monte Sharp', 'At the foot of Mount Sharp'], ['Llega a la montaña que venía a leer: cada capa cuenta una época de Marte.', 'It reaches the mountain it came to read: each layer tells of an age of Mars.']),
      m('2024-05-30', 'craft', ['Azufre puro', 'Pure sulfur'], ['Al romper una piedra con las ruedas aparecen cristales amarillos de azufre, los primeros vistos en Marte.', 'Cracking a stone with its wheels reveals yellow sulfur crystals, the first seen on Mars.']),
      today(['Lleva más de 14 años en Marte y sigue cuesta arriba.', 'It has been on Mars for more than 14 years and is still heading uphill.'], 'craft'),
    ],
  },
  perseverance: {
    id: 'perseverance', agency: ['NASA (JPL)', 'NASA (JPL)'], launch: at('2020-07-30T11:50'), status: 'active', source: 'nasaPerseverance',
    state: ['Trabaja fuera del cráter Jezero. En diciembre de 2026 recuperó su radio principal tras un fallo de seis semanas.', 'Working outside Jezero crater. In December 2026 it regained its main radio after a six-week fault.'],
    goal: ['Buscar señales de vida antigua y guardar muestras de roca para traerlas algún día.', 'Look for signs of ancient life and store rock samples to be brought back one day.'],
    moments: [
      launch('2020-07-30T12:56', ['Sale con un helicóptero plegado bajo la panza.', 'It leaves with a helicopter folded under its belly.']),
      m('2021-02-18T20:43:51', 'craft', ['Aterrizaje en Jezero', 'Landing in Jezero'], ['Se posa junto al delta de un río que desembocaba en un lago hace más de 3500 millones de años.', 'It lands by the delta of a river that fed a lake more than 3.5 billion years ago.']),
      m('2021-04-20', 'craft', ['Oxígeno en Marte', 'Oxygen on Mars'], ['Su experimento MOXIE saca oxígeno del aire marciano, casi todo dióxido de carbono.', 'Its MOXIE experiment makes oxygen from Martian air, almost all of it carbon dioxide.']),
      m('2021-09-06', 'craft', ['Primera muestra', 'First sample'], ['Guarda en un tubo un trozo de la roca Rochette, fino como un lápiz.', 'It seals in a tube a piece of the rock Rochette, as thin as a pencil.']),
      m('2024-07-21', 'craft', ['Manchas de leopardo', 'Leopard spots'], ['Perfora Cheyava Falls. Sus manchas podrían deberse a microbios antiguos o a la química sin vida: aún no se sabe.', 'It drills Cheyava Falls. Its spots could come from ancient microbes or from lifeless chemistry: it is not yet known.']),
      today(['Desde octubre de 2026 es el vehículo que más ha rodado fuera de la Tierra: más de 45 km.', 'Since October 2026 it is the vehicle that has driven farthest beyond Earth: more than 45 km.'], 'craft'),
    ],
  },
  ingenuity: {
    id: 'ingenuity', agency: ['NASA (JPL)', 'NASA (JPL)'], launch: at('2020-07-30T11:50'), status: 'ended', last: '2024', source: 'nasaIngenuity',
    state: ['No vuela desde el 18 de enero de 2024, cuando se rompió una pala. Sigue posado en Valinor Hills.', 'It has not flown since January 18, 2024, when a blade broke. It still stands at Valinor Hills.'],
    goal: ['Demostrar que se puede volar en un aire cien veces más tenue que el nuestro.', 'Show that it is possible to fly in air a hundred times thinner than ours.'],
    moments: [
      launch('2020-07-30T12:56', ['Viaja a Marte sujeto a la panza de Perseverance.', 'It travels to Mars attached to the belly of Perseverance.']),
      m('2021-04-05', 'craft', ['En el suelo de Marte', 'On the ground of Mars'], ['Perseverance lo deja y se aparta. Con 1,8 kg, tiene que aguantar noches de −90 °C por sí solo.', 'Perseverance sets it down and moves away. At 1.8 kg, it must survive −90 °C nights alone.']),
      m('2021-04-19T07:34', 'craft', ['Primer vuelo', 'First flight'], ['Sube 3 metros durante 39 segundos: el primer vuelo con motor en otro planeta.', 'It rises 3 meters for 39 seconds: the first powered flight on another planet.']),
      m('2022-04-08', 'craft', ['Su vuelo más largo', 'Its longest flight'], ['Recorre 704 metros de una vez. Ya hace de explorador para Perseverance.', 'It covers 704 meters in one go. By now it scouts ahead for Perseverance.']),
      m('2024-01-18', 'craft', ['Último vuelo', 'Last flight'], ['Iban a ser cinco vuelos y fueron 72: más de dos horas en el aire y 17 km.', 'It was meant to fly five times and flew 72: more than two hours in the air and 17 km.']),
      today(['Se quedó donde aterrizó por última vez.', 'It remains where it last landed.'], 'craft'),
    ],
  },
}
