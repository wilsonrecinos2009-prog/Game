import {
  BossDialogueProfile,
  ClassId,
  EndingId,
  EnemyArchetype,
  LoreStone,
  NpcAttitudeTier,
  NpcDef,
  StoryFlags,
} from './types';

export function getNpcStigmaTier(stigma: number): NpcAttitudeTier {
  if (stigma >= 85) return 'consumed';
  if (stigma >= 55) return 'fearful';
  if (stigma >= 25) return 'uneasy';
  return 'serene';
}

export const PROLOGUE_BY_CLASS: Record<ClassId, { headline: string; paragraphs: string[] }> = {
  esp: {
    headline: 'El Desenterrador sin Sombra',
    paragraphs: [
      'No fuiste elegido por profecía alguna. Hace cien inviernos, cuando el sol se detuvo y sangró por primera vez, tu cuerpo quedó sepultado bajo mil espadas oxidadas.',
      'Hoy despiertas con un Fragmento de Alba latiendo en tu pecho y una cicatriz donde solía proyectarse tu sombra. El Eclipse no es un dios: es un reloj roto que congela el destino.',
      'Avanza hacia el Nexo. Habla con los ecos que aún recuerdan su nombre y decide si romperás el tiempo... o si reclamarás la Corona Carmesí.',
    ],
  },
  caz: {
    headline: 'La Hoja que Escapó del Reloj',
    paragraphs: [
      'Cuando el cielo se cerró en un anillo de sangre, los tuyos intentaron huir por los tejados de ceniza. Solo tu silueta logró deslizarse entre dos latidos del Eclipse.',
      'Ahora caminas entre vivos que olvidaron envejecer y muertos que no saben caer. Tu hoja recuerda cada nombre traicionado.',
      'En las ruinas te aguardan otros sobrevivientes marcados. Ayúdalos a recordar quiénes fueron o devora su última chispa para volverte imparable.',
    ],
  },
  pen: {
    headline: 'El Juramento del Hierro Frío',
    paragraphs: [
      'Cargaste una armadura sellada con clavos por un pecado que ya nadie recuerda. Cuando el Eclipse detuvo los siglos, fuiste el único que no soltó su escudo.',
      'Cada paso suena a campana funeraria sobre la ceniza. Las bestias del abismo temen el hierro que no se arrodilla ante el cielo rojo.',
      'Cruza los tres umbrales, descifra las estelas olvidadas y dicta sentencia sobre el Rey que detuvo el amanecer.',
    ],
  },
};

export const NPCS: NpcDef[] = [
  {
    id: 'vael',
    name: 'Vael, el Escudero Ciego',
    role: 'Superviviente del Primer Eclipse',
    x: 470,
    zone: 0,
    color: '#6e5c4f',
    accent: '#c2a05a',
    greeting:
      '«Alto ahí... reconozco ese paso pesado sobre la ceniza. Me arranqué los ojos el día en que el sol se volvió negro para no mirar la Marca. Dime, errante... ¿todavía queda piedad en tu acero, o el hierro ya te devoró por dentro?»',
    afterDawn:
      '«Que el calor del Alba te acompañe, hermano. Recuerda a quienes no pudimos ver el último amanecer.»',
    afterAbyss:
      '«Tu respiración huele a sangre fría... Vete. El Eclipse ya encontró a su próximo verdugo.»',
    stigmaReactions: {
      uneasy: {
        attitudeLabel: 'Inquieto',
        bark: '«¿Hueles eso...? Hierro ardiente en tu sangre.»',
        greetingOverride:
          '«Espera... no necesito ojos para percibir ese hedor a hierro caliente que emana de tu pecho. El Estigma del Eclipse está despertando en ti. Respóndeme antes de que nuble tu juicio: ¿aún conservas piedad, o la marca ya manda sobre tu mano?»',
        afterDawnOverride:
          '«Hermano, siento un latido oscuro bajo tu armadura. Descansa en una hoguera pronto... o deja que calme tu pulso antes de que el Estigma te devore.»',
        afterAbyssOverride:
          '«Sabía que esa marca te pudriría por dentro. Llévate tu hierro corrupto lejos de mis cenizas.»',
      },
      fearful: {
        attitudeLabel: 'Atemorizado',
        bark: '«¡El Estigma arde en ti! ¡Contén la mano!»',
        greetingOverride:
          '«¡Atrás! Aunque me arranqué los ojos, siento cómo esa llaga carmesí quema el aire a tu alrededor. Estás cargado de Estigma... ¡Habla rápido y mantén la hoja envainada, errante!»',
        afterDawnOverride:
          '«¡Por el Alba, estás sangrando oscuridad! No puedes enfrentarte al mundo en este estado; acércate y permite que vende tus heridas para aplacar el Estigma.»',
        afterAbyssOverride:
          '«¡Monstruo! Ya no queda hombre bajo ese manto de sangre... ¡Lárgate antes de que grite!»',
      },
      consumed: {
        attitudeLabel: 'Horrorizado',
        bark: '«¡Aléjate! ¡Escucho al Eclipse rugir en tu pulso!»',
        greetingOverride:
          '«¡No des un paso más! ¡El Eclipse mismo respira dentro de tu pecho! Si quieres hablar conmigo, hazlo desde ahí... ¿o acaso vienes a reclamar lo poco que me queda para alimentar tu maldición?»',
        afterDawnOverride:
          '«¡Tu espíritu está al borde del colapso por el Estigma! Aunque tiemble, todavía reconozco al amigo que me ayudó. Toma mi bendición y limpia esa corrupción ahora mismo.»',
        afterAbyssOverride:
          '«Has dejado de ser un desenterrador... Eres otra bestia del Sol Negro. ¡No me toques!»',
      },
    },
    choices: [
      {
        id: 'vael_heal',
        label: 'Entregar una Poción de sangre y vendar sus heridas',
        hint: 'Pierdes 1 poción · Ganas Talismán de Ceniza (+20% XP) · +1 Humanidad',
        alignment: 'dawn',
        reply:
          '«¿Me das tu propia sangre curativa? Hacía décadas que nadie recordaba qué era la compasión... Toma este talismán. Escucha bien: el Rey no nos traicionó por codicia. Detuvo el tiempo para encerrar algo peor.»',
      },
      {
        id: 'vael_take',
        label: 'Exigir su relicario de oro por la fuerza',
        hint: '+90 Oro y +3 Fuerza permanente · -1 Humanidad (Senda del Abismo)',
        alignment: 'abyss',
        reply:
          '«Así que solo eres otro perro hambriento del abismo... Toma el maldito oro. Que pese sobre tu espada hasta que el cielo te trague.»',
      },
    ],
  },
  {
    id: 'seraphina',
    name: 'Seraphina, la Forjadora sin Sombra',
    role: 'Guardiana de la Colina de las Espadas',
    x: 1850,
    zone: 1,
    color: '#3f4b5e',
    accent: '#8fb4d0',
    greeting:
      '«Clavo una espada por cada compañero cuyo nombre logro recordar. Si el reloj del Eclipse sigue detenido, sus almas se disolverán en niebla. Mi yunque guarda el último fuego blanco del mundo... ¿qué vienes a hacer con él?»',
    afterDawn:
      '«Tu arma lleva ahora un filo que no pertenece a este siglo oscuro. No olvides mi nombre cuando estés frente al trono.»',
    afterAbyss:
      '«El fuego blanco murió en tus manos. Solo queda ceniza y el sonido del martillo roto.»',
    stigmaReactions: {
      uneasy: {
        attitudeLabel: 'Cautelosa',
        bark: '«La llama blanca vacila al sentir tu marca...»',
        greetingOverride:
          '«Mira el yunque: las chispas blancas tiemblan cuando te acercas. Llevas el Estigma del Eclipse adherido a la piel. Ten cuidado con cuánto poder oscuro absorbes... o mi fuego rechazará tu acero.»',
        afterDawnOverride:
          '«Noto hollín carmesí en tu empuñadura. Si el Estigma empieza a pesar demasiado, el fuego blanco aún puede purificar tu acero.»',
        afterAbyssOverride:
          '«No basta con haber robado mis brasas... además apestas a Eclipse. Aléjate del yunque.»',
      },
      fearful: {
        attitudeLabel: 'Tensa',
        bark: '«¡Tu Estigma ennegrece el fuego blanco!»',
        greetingOverride:
          '«¡Detente ahí! Cada paso que das hace chisporrotear mi llama en rojo sangre. Esa carga de Estigma puede corromper hasta el metal más puro. Dime de una vez qué buscas de mi forja.»',
        afterDawnOverride:
          '«¡Tu hoja está supurando corrupción! Ven junto al yunque: usaré la última chispa blanca para limpiar el Estigma de tu cuerpo.»',
        afterAbyssOverride:
          '«¿Lo ves? El abismo que robaste te está consumiendo vivo. No esperes compasión aquí.»',
      },
      consumed: {
        attitudeLabel: 'Desesperada',
        bark: '«¡Aparta esa corrupción del yunque!»',
        greetingOverride:
          '«¡No toques el fuego blanco! Tu Estigma está desatado y distorsiona hasta el aire de la colina. Decide rápido si aún recuerdas quién eres o si solo buscas destruir lo último que queda.»',
        afterDawnOverride:
          '«¡El Estigma te está devorando! Aunque el fuego blanco casi se apague en el intento, acércate y deja que queme la maldición que llevas encima.»',
        afterAbyssOverride:
          '«Eres idéntico a los Apóstoles contra los que forjé estas mil espadas. ¡Fuera de mi vista!»',
      },
    },
    choices: [
      {
        id: 'sera_temper',
        label: 'Jurar recordar su nombre y templar tu arma en el fuego blanco',
        hint: 'Tu arma equipada gana +5 Ataque permanente · +1 Humanidad',
        alignment: 'dawn',
        reply:
          '«Entonces el metal recordará por ambos. Mira cómo canta la hoja con chispas blancas... Si llegas al Altar del Eclipse y reuniste las Crónicas, podrás unir el Alba al Sol Negro.»',
      },
      {
        id: 'sera_consume',
        label: 'Consumir la brasa entera del yunque para fortalecerte',
        hint: '+2 Puntos de Habilidad inmediatos · Herrero +25% caro · -1 Humanidad',
        alignment: 'abyss',
        reply:
          '«¡No! ¡Ese fuego sostenía las memorias de los caídos! El poder es tuyo, monstruo... pero ya no habrá salvación limpia para este mundo.»',
      },
    ],
  },
  {
    id: 'cassian',
    name: 'Cassian, el Eco del Primer Sacrificio',
    role: 'Antiguo Capitán antes del Eclipse',
    x: 6160,
    zone: 4,
    color: '#4c2026',
    accent: '#e04a3a',
    greeting:
      '«Nos volvemos a encontrar al borde del abismo. Fuiste mi mejor espada... y yo firmé tu condena. El Rey Malakor detuvo el tiempo porque la Oscuridad Primordial estaba devorando el mundo desde dentro. Él se ofreció como cerradura viviente.»',
    afterDawn:
      '«Si aún crees que la humanidad merece sufrir con libertad antes que vivir congelada en hierro... entonces acaba con nuestra agonía.»',
    afterAbyss:
      '«La sangre llama a la sangre. Ve a reclamar la corona que yo no tuve el valor de ponerme.»',
    stigmaReactions: {
      uneasy: {
        attitudeLabel: 'Vigilante',
        bark: '«Esa marca carmesí... ya la vi en Malakor.»',
        greetingOverride:
          '«Tus ojos reflejan un brillo rojo conocido... El Estigma ya empezó a morderte la armadura. Igual le ocurrió a Malakor antes de sellarse en el trono. Escucha mi advertencia mientras aún razonas.»',
        afterDawnOverride:
          '«Vigila ese Estigma en tus venas, camarada. Si dejas que te nuble la mente, ni el Alba podrá liberarnos.»',
        afterAbyssOverride:
          '«El Estigma crece con tu odio... Pronto ni siquiera recordarás por qué desenvainaste la espada.»',
      },
      fearful: {
        attitudeLabel: 'Sobresaltado',
        bark: '«¡Te estás transformando frente a mis ojos!»',
        greetingOverride:
          '«Por los antiguos juramentos... ¡esa distorsión roja alrededor de tu silueta es idéntica a la del Señor del Eclipse! ¿Aún queda algo de mi antiguo compañero dentro de esa tormenta de Estigma?»',
        afterDawnOverride:
          '«¡La maldición te consume! Resiste, hermano; apóyate en nuestro viejo juramento y purgaré parte de ese Estigma antes de que enfrentes a Malakor.»',
        afterAbyssOverride:
          '«Así es como termina el rencor: otra silueta envuelta en sangre lista para ocupar el trono vacío.»',
      },
      consumed: {
        attitudeLabel: 'Conmocionado',
        bark: '«¡El Sol Negro late dentro de tu pecho!»',
        greetingOverride:
          '«¡Mirate! El Estigma ha roto casi todo lo humano en ti... La mismísima oscuridad del Nexo responde a tu pulso. ¿Vienes a liberar el reloj o a convertirte en una cerradura peor que Malakor?»',
        afterDawnOverride:
          '«¡No te quiebres ahora, frente a las puertas del Nexo! Toma mi último aliento de juramento y disipa ese Estigma desatado.»',
        afterAbyssOverride:
          '«Ya eres el nuevo Eclipse. Ve y devora al antiguo Rey; no queda nada más que decirnos.»',
      },
    },
    choices: [
      {
        id: 'cassian_forgive',
        label: '«Un mundo congelado no es vida. Liberaré el tiempo.»',
        hint: '+40 Vida máxima y +1 Poción · +1 Humanidad',
        alignment: 'dawn',
        reply:
          '«Sigues siendo más fuerte que todos nosotros. Que tu filo corte las cadenas de este siglo muerto.»',
      },
      {
        id: 'cassian_rage',
        label: '«El sacrificio fue una traición. Pagarás con el trono.»',
        hint: '+15% daño de Abismo permanente · +100 Furia · -1 Humanidad',
        alignment: 'abyss',
        reply:
          '«Entonces arde, estigma viviente. Demuéstrale a Malakor lo que creaste al abandonarnos bajo las espadas.»',
      },
    ],
  },
];

export const LORE_STONES: LoreStone[] = [
  {
    id: 'lore_1',
    title: 'I. El Día en que el Péndulo Sangró',
    zone: 0,
    x: 375,
    y: 142,
    text: '«Ningún demonio descendió del cielo. Fue el propio Astrónomo Real quien clavó una aguja de hierro en el corazón del mediodía para impedir que la Peste Gris consumiera el reino. El precio fue que ningún niño volvió a crecer.»',
  },
  {
    id: 'lore_2',
    title: 'II. Los Desenterradores',
    zone: 0,
    x: 1145,
    y: 118,
    text: '«Quienes murieron justo en el segundo del Eclipse quedaron atrapados entre la carne y la sombra. Algunos despertaron sin reflejo, guiados únicamente por una chispa de Alba incrustada en las costillas.»',
  },
  {
    id: 'lore_3',
    title: 'III. La Colina de los Nombres',
    zone: 1,
    x: 1945,
    y: 112,
    text: '«Cada espadón clavado aquí representa a un caballero que prefirió olvidar su rostro antes que servir como guardia sin mente del Eclipse. El viento entre las hojas aún repite sus juramentos.»',
  },
  {
    id: 'lore_4',
    title: 'IV. El Acero que Muerde al Destino',
    zone: 1,
    x: 2585,
    y: 118,
    text: '«Los herreros descubrieron que el hierro común se quebraba contra la piel de los Apóstoles. Solo las hojas templadas con fuego de memoria —o bañadas en sangre de cientos de combates— pueden herir al Rey.»',
  },
  {
    id: 'lore_5',
    title: 'V. La Liturgia del Agua Negra',
    zone: 2,
    x: 3480,
    y: 112,
    text: '«Cuando la Catedral se hundió bajo las aguas estancadas, Vespera selló los relicarios para preservar las últimas plegarias. Pero el agua reflejaba un sol rojo que jamás se ocultaba.»',
  },
  {
    id: 'lore_6',
    title: 'VI. Los Engranajes del Siglo Muerto',
    zone: 3,
    x: 5040,
    y: 110,
    text: '«Bajo el trono giran ruedas de bronce y péndulos colosales que sostienen la ilusión de un instante eterno. Cada latido del Verdugo Silencioso ajusta el peso de los muertos.»',
  },
  {
    id: 'lore_7',
    title: 'VII. La Confesión de Malakor',
    zone: 4,
    x: 6380,
    y: 110,
    text: '«"Si me convierto en el monstruo que odian, al menos mañana seguirá existiendo aunque esté quieto." Eso dejó grabado el Señor del Eclipse antes de que su armadura se fundiera con su propia carne.»',
  },
  {
    id: 'lore_8',
    title: 'VIII. El Secreto del Alba Sin Sombras',
    zone: 4,
    x: 6740,
    y: 128,
    text: '«Solo quien haya conservado su humanidad ante los sobrevivientes y leído la verdad en el hierro sabrá que el Eclipse no necesita ser destruido ni usurpado: puede ser reconciliado con el primer rayo del alba.»',
  },
];

export const ENDINGS: Record<
  EndingId,
  {
    subtitle: string;
    title: string;
    paragraphs: string[];
    epilogue: string;
  }
> = {
  break: {
    subtitle: 'Final I · La Libertad Cruel',
    title: 'El Reloj de Hierro se Quiebra',
    paragraphs: [
      'Descargas tu hoja sobre el corazón del Eclipse. El anillo carmesí se resquebraja como cristal antiguo y estalla en mil cenizas doradas.',
      'El tiempo vuelve a correr de golpe: las flores marchitas caen, las heridas envejecen, el viento cambia de dirección por primera vez en un siglo. La oscuridad vuelve a acechar, pero el mundo vuelve a ser libre.',
    ],
    epilogue: 'Y tú caminas hacia el horizonte mortal, sabiendo que mañana volverá a amanecer.',
  },
  usurp: {
    subtitle: 'Final II · El Nuevo Sol Negro',
    title: 'La Corona Carmesí',
    paragraphs: [
      'En lugar de destruir el núcleo del Eclipse, hundes tu mano en él y arrancas el trono de ceniza para hacerlo tuyo.',
      'Tu capa se funde con la noche perpetua y el cielo rojo se inclina ante tu voluntad. Has detenido el caos... convirtiéndote en la nueva jaula eterna de la humanidad.',
    ],
    epilogue: 'Algún día, otro desenterrador sin sombra caminará por la Colina de las Espadas para derribarte.',
  },
  dawn: {
    subtitle: 'Final Secreto · El Alba Sin Sombras',
    title: 'Reconciliación del Tiempo',
    paragraphs: [
      'Gracias a la compasión que mostraste a Vael, al juramento con Seraphina y a las Crónicas reunidas, comprendes la verdad del sacrificio de Malakor.',
      'Arrancas el Fragmento de Alba de tu propio pecho y lo fundes con el núcleo del Sol Negro. La corona carmesí no explota: se abre lentamente en un amanecer tibio que libera las almas atrapadas y devuelve el aliento al mundo sin desatar el abismo.',
    ],
    epilogue: 'Por primera vez en cien inviernos, tu sombra vuelve a dibujarse en la tierra.',
  },
};

export const BOSS_DIALOGUE_PROFILES: Partial<Record<EnemyArchetype, BossDialogueProfile>> = {
  'Kael el Renegado': {
    id: 'Kael el Renegado',
    name: 'Kael el Renegado',
    role: 'Maestro Espadachín de la Colina de las Espadas',
    zoneName: 'Colina de las Espadas',
    color: '#3f4756',
    accent: '#ffd060',
    ruinBio:
      'Antiguo instructor de la guardia real que desertó cuando el reloj del Eclipse congeló los campos de batalla. Vela entre miles de espadas clavadas en la hierba cenicienta buscando un acero digno de quebrar su juramento.',
    greeting:
      '«Detente entre las tumbas de acero. Nadie cruza esta colina sin responder con su filo por los nombres que aquí yacen oxidados. Dime antes de cruzar hojas: ¿vienes a honrar a los caídos o solo eres otro carroñero de ceniza?»',
    stigmaGreeting:
      '«Esa bruma roja en tu hoja me resulta familiar... Estás dejando que el Estigma del Sol Negro piense por ti. Desenvaina con claridad, o partiré tu acero antes de que la marca te devore.»',
    dawnGreeting:
      '«Siento el pulso de una chispa del Alba en tu pecho. Hacía un siglo que ningún errante caminaba por estas ruinas sin apestar a traición. Enseñame si tu compasión también sabe cortar.»',
    choices: [
      {
        id: 'kael_honor',
        label: '«Saludo a los caídos. Que hable únicamente el acero limpio.»',
        hint: 'Duelo de honor · +25 Furia inicial · Kael abre sin emboscada repentina',
        stance: 'honor',
        reply:
          '«Bien dicho, errante. Así debe empezar toda batalla entre ruinas: sin trucos ni sombra. ¡En guardia!»',
      },
      {
        id: 'kael_stigma',
        label: '«Tus espadas clavadas solo sirven de abono para mi Estigma.»',
        hint: 'Provocación abisal · +18% Estigma y +40 Furia · Kael enfurecido (+20% Oro/XP)',
        stance: 'stigma',
        reply:
          '«¡Insolente! Entonces probarás cuánto pesa el hierro de cien inviernos sobre esa soberbia carmesí.»',
      },
      {
        id: 'kael_dawn',
        label: '«Descansa tu juramento, Kael. Libero esta colina sin odio.»',
        hint: 'Templanza del Alba · -20% Estigma · +12 Vida y mayor daño de Postura',
        stance: 'dawn',
        reply:
          '«Palabras nobles en un mundo quebrado... Pero un juramento de hierro solo se disuelve cuando uno de los dos cae.»',
      },
    ],
    barks: {
      clash: [
        '«¡Ese sonido! ¡Por fin un acero que responde!»',
        '«¡No cedas ni un paso sobre la ceniza!»',
        '«¡Bien parado! ¡Veamos cuánto resiste tu muñeca!»',
      ],
      phase2: ['«Basta de tanteos... ¡contempla la danza de la Colina!»'],
      suddenCombo: [
        '«¡Demasiado lento! ¡Recibe el vendaval!»',
        '«¡El filo no espera plegarias!»',
      ],
      postureBreak: ['«Tch... ¡qué impacto tan limpio!»'],
      playerHurt: [
        '«Te abriste demasiado en el giro.»',
        '«¿Eso es todo lo que queda de la vieja guardia?»',
      ],
      bloodEclipse: ['«¡El cielo sangra... y nuestras hojas cantan más fuerte!»'],
      defeat: ['«Al fin... alguien recordó cómo sostener una espada... sin odio.»'],
    },
  },
  'Vespera, Dama del Relicario': {
    id: 'Vespera, Dama del Relicario',
    name: 'Vespera, Dama del Relicario',
    role: 'Custodia Ahogada de la Catedral Sumergida',
    zoneName: 'Catedral Sumergida',
    color: '#2c1e33',
    accent: '#b87cd8',
    ruinBio:
      'Suma guardiana de los vitrales sellados cuando las aguas negras inundaron la catedral. Conserva en su relicario las últimas plegarias de la ciudad para que no se pudran en el fango.',
    greeting:
      '«Pisas sobre vitrales rotos y plegarias ahogadas. El agua negra guarda cada suspiro de quienes rezaron bajo el Eclipse... ¿Qué buscas entre estas ruinas sagradas, errante sin sombra?»',
    stigmaGreeting:
      '«¡Tu Estigma enturbia el agua del relicario! Traes la fiebre del Sol Negro hasta el altar sumergido. Purificaré tu sangre aunque tenga que romper cada hueso.»',
    dawnGreeting:
      '«Tus pasos no quiebran el silencio del santuario... Incluso el agua oscura reconoce a quien aún recuerda la piedad. Háblame antes de que el relicario dicte sentencia.»',
    choices: [
      {
        id: 'vespera_honor',
        label: '«Respeto estas reliquias, pero debo abrir paso hacia el Nexo.»',
        hint: 'Parlamento cortés · +25 Furia inicial · Respiro inicial en la apertura',
        stance: 'honor',
        reply:
          '«Si tu acero guarda reverencia por los caídos, entonces el relicario te concederá una muerte digna o el derecho a pasar.»',
      },
      {
        id: 'vespera_stigma',
        label: '«Tus plegarias murieron hace un siglo. Dame la fuerza del vitral.»',
        hint: 'Profanación · +18% Estigma y +40 Furia · +20% Oro y XP al vencer',
        stance: 'stigma',
        reply:
          '«¡Blasfemo! ¡Que los fragmentos del vitral te desgarren la garganta!»',
      },
      {
        id: 'vespera_dawn',
        label: '«Tus muertos merecen descanso, no seguir encadenados al agua.»',
        hint: 'Réquiem del Alba · -20% Estigma · +12 Vida y mayor ruptura de Postura',
        stance: 'dawn',
        reply:
          '«¿Descanso...? Llevo cien inviernos temiendo soltar la llave. Demuéstrame que eres capaz de sostener su memoria.»',
      },
    ],
    barks: {
      clash: [
        '«¡Tu hierro canta contra el vitral!»',
        '«¡Las aguas negras no cederán!»',
      ],
      phase2: ['«¡Que el relicario se quiebre y devore estas ruinas!»'],
      suddenCombo: [
        '«¡Danza entre los cristales rotos!»',
        '«¡Ninguna súplica detendrá mi lanza!»',
      ],
      postureBreak: ['«¡Ah...! El sello... se resquebraja...»'],
      playerHurt: [
        '«Arrodíllate ante la liturgia del abismo.»',
        '«Tu sangre tiñe de rojo las losas.»',
      ],
      bloodEclipse: ['«¡El Eclipse refleja su ojo rojo en el agua estancada!»'],
      defeat: ['«Por fin... el agua vuelve a estar en calma...»'],
    },
  },
  'Verdugo Silencioso': {
    id: 'Verdugo Silencioso',
    name: 'Verdugo Silencioso',
    role: 'Cuchilla del Reloj Detenido en las Catacumbas',
    zoneName: 'Catacumbas del Reloj',
    color: '#2b2726',
    accent: '#e05a47',
    ruinBio:
      'Autómata y carcelero fusionado con los engranajes de bronce bajo el trono. Durante cien inviernos ha ejecutado a todo desertor cuyo pulso amenazaba con reactivar las agujas del mundo.',
    greeting:
      '«...Tic... tac... Tu pulso está fuera de compás, errante. Los engranajes de estas catacumbas rechazan a quien aún respira sin permiso del Reloj. Pronuncia tu última razón antes de la hoja.»',
    stigmaGreeting:
      '«...Anomalía carmesí detectada... El Estigma en tus venas acelera el péndulo hacia la ruptura. Sentencia inmediata.»',
    dawnGreeting:
      '«...Frecuencia del Alba registrada... Hace décadas que no descendía una chispa viva hasta los cimientos oxidados. Habla antes de que caiga la guillotina.»',
    choices: [
      {
        id: 'verdugo_honor',
        label: '«Ajusta tu péndulo: mi acero medirá cada segundo contra el tuyo.»',
        hint: 'Compás marcial · +25 Furia inicial · Apertura sin acometida súbita',
        stance: 'honor',
        reply:
          '«...Compás aceptado. La hoja desciende en tres latidos...»',
      },
      {
        id: 'verdugo_stigma',
        label: '«Haré pedazos tus engranajes con la furia del Sol Negro.»',
        hint: 'Sobrecarga carmesí · +18% Estigma y +40 Furia · +20% Oro y XP al vencer',
        stance: 'stigma',
        reply:
          '«...Sobrepresión abisal. Protocolo de exterminio activado.»',
      },
      {
        id: 'verdugo_dawn',
        label: '«Incluso un reloj roto merece detener su condena.»',
        hint: 'Alivio mecánico · -20% Estigma · +12 Vida y mayor ruptura de Postura',
        stance: 'dawn',
        reply:
          '«...El hierro no conoce el descanso. Pruébalo rompiendo mi guardia.»',
      },
    ],
    barks: {
      clash: [
        '«...Hierro contra hierro. Pulso estable.»',
        '«...Tu resistencia altera el péndulo.»',
      ],
      phase2: ['«...Cadenas rotas. Ejecución a máxima tensión.»'],
      suddenCombo: [
        '«...Sentencia doble. Sin demora.»',
        '«...El reloj no perdona vacilaciones.»',
      ],
      postureBreak: ['«...Engranaje... trabado...»'],
      playerHurt: [
        '«...Atraso en tu guardia. Condena aplicada.»',
        '«...Otro cuerpo para la fosa común.»',
      ],
      bloodEclipse: ['«...Marea carmesí sobre el bronce. El péndulo arde.»'],
      defeat: ['«...Las agujas... al fin... se detienen...»'],
    },
  },
  'Señor del Eclipse': {
    id: 'Señor del Eclipse',
    name: 'Señor del Eclipse, Malakor',
    role: 'Cerradura Viviente del Sol Negro',
    zoneName: 'Nexo del Eclipse',
    color: '#3a0e14',
    accent: '#ff4455',
    ruinBio:
      'El antiguo Rey que clavó la aguja en el corazón del mediodía para encarcelar la Peste Gris. Su armadura se fundió con su carne mientras el mundo entero se petrificaba en ruinas.',
    greeting:
      '«Así que lograste atravesar las cenizas, las espadas clavadas y el bronce muerto... Soy la cerradura que impidió que la noche primordial lo devorara todo. ¿Vienes a juzgar mi pecado... o a cargar con él?»',
    stigmaGreeting:
      '«¡Mírate! Traes el Estigma rugiendo en la armadura como una corona de brasas. Si rompes mis cadenas en ese estado, el Sol Negro te elegirá como su nuevo huésped.»',
    dawnGreeting:
      '«Percibo una llama tibia que ni el hierro ni el siglo lograron apagar... ¿Aún crees, errante, que este mundo roto puede volver a ver un amanecer real?»',
    choices: [
      {
        id: 'malakor_honor',
        label: '«De rey caído a guerrero: resolveremos el destino del tiempo a espada.»',
        hint: 'Juicio de reyes · +25 Furia inicial · Apertura limpia sin combo súbito',
        stance: 'honor',
        reply:
          '«Que así sea. Si puedes abatir a quien sostuvo el cielo rojo durante cien años, el futuro te pertenece.»',
      },
      {
        id: 'malakor_stigma',
        label: '«Tu trono oxidado es mío, Malakor. Aliméntate de mi Estigma.»',
        hint: 'Usurpación carmesí · +18% Estigma y +40 Furia · Frenesí de combate',
        stance: 'stigma',
        reply:
          '«¡Entonces arde conmigo en el centro del Nexo! ¡Muestra si tu ambición soporta el Sol Negro!»',
      },
      {
        id: 'malakor_dawn',
        label: '«Ya cargaste demasiado solo. Liberaré este reloj contigo.»',
        hint: 'Reconciliación · -20% Estigma · +12 Vida y mayor ruptura de Postura',
        stance: 'dawn',
        reply:
          '«¡No pronuncies palabras tan crueles frente al trono! Si existe un amanecer posible... tendrás que arrancármelo de las manos.»',
      },
    ],
    barks: {
      clash: [
        '«¡Incluso la cerradura recuerda el filo!»',
        '«¡Choca tu voluntad contra cien inviernos!»',
      ],
      phase2: ['«¡Contempla el precio de detener el tiempo: mi Forma de Apóstol!»'],
      suddenCombo: [
        '«¡El Sol Negro no concede tregua!»',
        '«¡Desgarra la ceniza!»',
      ],
      postureBreak: ['«¡Mi armadura... cede ante un mortal...!»'],
      playerHurt: [
        '«¿Eso basta para soportar la Corona Carmesí?»',
        '«Tu sombra tiembla bajo el ocaso.»',
      ],
      bloodEclipse: ['«¡El Eclipse entero responde a nuestro duelo!»'],
      defeat: ['«Por fin... el reloj vuelve a girar... No cometas mi mismo error...»'],
    },
  },
};

export function getBossDialogueProfile(archetype: EnemyArchetype): BossDialogueProfile | null {
  return BOSS_DIALOGUE_PROFILES[archetype] || null;
}

export function getNpcAmbientRuinBark(
  npc: NpcDef,
  ctx: {
    stigma: number;
    story: StoryFlags;
    bloodEclipseActive: boolean;
    covenantName: string | null;
  }
): { text: string; tone: 'neutral' | 'crimson' | 'gold' } | null {
  const tier = getNpcStigmaTier(ctx.stigma);
  if (tier !== 'serene') {
    const reaction = npc.stigmaReactions[tier];
    return {
      text: reaction.bark,
      tone: tier === 'consumed' || tier === 'fearful' ? 'crimson' : 'gold',
    };
  }

  const choice = ctx.story.npcChoices[npc.id];
  if (ctx.bloodEclipseActive) {
    if (npc.id === 'vael') {
      return {
        text: '«El aire huele a sangre vieja... El Eclipse de Sangre vuelve rabiosas a las bestias.»',
        tone: 'crimson',
      };
    }
    if (npc.id === 'seraphina') {
      return {
        text: '«Las brasas chirrían bajo el cielo rojo. No bajes la guardia ahí fuera.»',
        tone: 'crimson',
      };
    }
    return {
      text: '«El cielo sangra sobre el Nexo. Malakor te siente más cerca que nunca.»',
      tone: 'crimson',
    };
  }

  if (npc.id === 'vael') {
    if (ctx.story.defeatedMiniBosses.includes('Kael el Renegado')) {
      return {
        text: '«Escuché el eco lejano de una espada quebrarse... Así que venciste a Kael.»',
        tone: 'gold',
      };
    }
    if (choice === 'dawn') {
      return {
        text: '«Tu paso suena más firme desde que compartiste tu sangre, hermano.»',
        tone: 'gold',
      };
    }
    if (choice === 'abyss') {
      return {
        text: '«Aún siento el frío de tu hierro en mis muñecas... Sigue andando.»',
        tone: 'crimson',
      };
    }
    return {
      text: '«Las ruinas susurran nombres olvidados... Acércate si buscas consejo.»',
      tone: 'neutral',
    };
  }

  if (npc.id === 'seraphina') {
    if (ctx.story.defeatedMiniBosses.includes('Vespera, Dama del Relicario')) {
      return {
        text: '«Traes sal y ceniza de la Catedral... Vespera descansó al fin.»',
        tone: 'gold',
      };
    }
    if (ctx.covenantName) {
      return {
        text: `«Tu acero vibra con el eco del ${ctx.covenantName}. Cuida lo que sacrificas.»`,
        tone: 'gold',
      };
    }
    return {
      text: '«Cada espada clavada aquí aguarda que alguien recuerde su historia.»',
      tone: 'neutral',
    };
  }

  if (ctx.story.defeatedMiniBosses.includes('Verdugo Silencioso')) {
    return {
      text: '«El péndulo de abajo dejó de golpear... El trono de Malakor te aguarda.»',
      tone: 'gold',
    };
  }
  return {
    text: '«El viento del Nexo trae el olor del bronce fundido... Habla conmigo antes de subir.»',
    tone: 'neutral',
  };
}

export interface RuinTopicItem {
  id: string;
  question: string;
  reply: string;
}

export function getRuinTopicsForSpeaker(
  speakerId: NpcDef['id'] | EnemyArchetype,
  ctx: {
    playerName: string;
    playerClass: string;
    stigma: number;
    story: StoryFlags;
    covenantName: string | null;
    bloodEclipseActive: boolean;
  }
): RuinTopicItem[] {
  const stigmaNote =
    ctx.stigma >= 75
      ? 'Tu Estigma arde tan fuerte que apenas distingo tu voz de la del Sol Negro.'
      : ctx.stigma >= 35
        ? 'Noto esa cicatriz carmesí latiendo bajo tu armadura.'
        : 'Tu pulso aún se mantiene limpio frente a las cenizas.';
  const loreCount = ctx.story.readLore.length;
  const slainCount = ctx.story.defeatedMiniBosses.length;
  const weatherTail = ctx.bloodEclipseActive
    ? ' Además, este Eclipse de Sangre vuelve más feroces a las sombras allá afuera.'
    : '';

  if (speakerId === 'vael') {
    return [
      {
        id: 'vael_ruins',
        question: '¿Qué recuerdas de estas ruinas y del Reloj?',
        reply: `«Cuando el cielo se detuvo, ${ctx.playerName}, los campanarios se quebraron antes que las espadas. El Rey clavó el péndulo en el mediodía para frenar la Peste Gris, pero nos condenó a caminar entre escombros eternos.»`,
      },
      {
        id: 'vael_threat',
        question: '¿Qué peligro me aguarda más adelante?',
        reply:
          slainCount > 0
            ? `«Ya sobreviviste a ${ctx.story.defeatedMiniBosses.join(', ')}, pero en la Catedral ahogada y las Catacumbas el acero exige parrys precisos.${weatherTail}»`
            : `«Tras el bosque espera Kael entre mil espadas clavadas; no responde a súplicas, solo al choque limpio del acero y al pogo aéreo sobre su guardia.${weatherTail}»`,
      },
      {
        id: 'vael_stigma',
        question: '¿Qué sientes en mi Estigma y en mi pacto?',
        reply: `«${stigmaNote} ${
          ctx.covenantName
            ? `El eco del ${ctx.covenantName} te acompaña, pero recuerda que las hogueras y los aliados del Alba aún pueden purificar la corrupción.`
            : 'Si ofrendas en los Altares de Pacto, vigila lo que entregas a cambio de poder.'
        }»`,
      },
    ];
  }

  if (speakerId === 'seraphina') {
    return [
      {
        id: 'sera_ruins',
        question: '¿Por qué clavas tantas espadas en esta colina?',
        reply: `«Cada hoja guarda el último recuerdo de un compañero que cayó antes de perder el nombre. Llevas descifradas ${loreCount} de 8 crónicas; si reúnes su memoria, el fuego blanco aún tendrá sentido.»`,
      },
      {
        id: 'sera_threat',
        question: '¿Qué acecha en la Catedral y en las profundidades?',
        reply: `«Vespera selló los relicarios bajo el agua negra y rompe el aire en vitrales carmesíes cuando se siente acorralada. Usa los muros agrietados del camino para hallar reliquias antes de bajar.${weatherTail}»`,
      },
      {
        id: 'sera_stigma',
        question: '¿Cómo reacciona tu fuego blanco a mi camino?',
        reply: `«${stigmaNote} ${
          ctx.story.humanity >= 1
            ? 'El yunque canta con claridad cuando te acercas; no pierdas esa compasión frente al Nexo.'
            : 'Las chispas vacilan al oler ceniza fría en tus manos, guerrero; decide pronto qué clase de futuro buscas.'
        }»`,
      },
    ];
  }

  if (speakerId === 'cassian') {
    return [
      {
        id: 'cassian_ruins',
        question: '¿Cómo fue el último día antes del Eclipse?',
        reply: `«Ordené enterrar a los caídos bajo hierro frío mientras Malakor sellaba el trono. Nadie supo si su sacrificio salvó los restos del reino o si nos convirtió en estatuas de ceniza.»`,
      },
      {
        id: 'cassian_threat',
        question: '¿Cómo puedo enfrentar al Señor del Eclipse?',
        reply: `«Malakor cambia de forma conforme se quiebra su armadura y desata ráfagas imposibles de bloquear.${weatherTail} ${
          loreCount >= 5
            ? 'Con tantas crónicas descifradas, ya conoces la verdad oculta en su pecho.'
            : 'Busca las últimas estelas antes de cruzar su umbral.'
        }»`,
      },
      {
        id: 'cassian_stigma',
        question: '¿Qué ves ahora en mi Estigma y en mi juramento?',
        reply: `«${stigmaNote} ${
          ctx.covenantName
            ? `Llevas grabado el ${ctx.covenantName}; úsalo con cabeza antes de que el reloj exija otro prisionero.`
            : `Has llegado hasta la antesala del Nexo como ${ctx.playerClass}: demuestra al fin para qué sobreviviste.`
        }»`,
      },
    ];
  }

  if (speakerId === 'Kael el Renegado') {
    return [
      {
        id: 'kael_topic_1',
        question: '¿Por qué sigues protegiendo estas ruinas?',
        reply:
          '«Porque alguien debe impedir que los carroñeros saqueen las hojas de quienes sí murieron con honor. Cada espada clavada en esta ceniza vale más que diez coronas del Nexo.»',
      },
      {
        id: 'kael_topic_2',
        question: '¿Qué ocurrió realmente el día del Eclipse?',
        reply: `«Vi al cielo congelarse en mitad de una carga real. Desde entonces, ${ctx.playerName}, los cobardes huyeron a esconderse bajo la catedral mientras yo esperaba un verdadero espadachín.»`,
      },
      {
        id: 'kael_topic_3',
        question: '¿Crees que este mundo merece otro amanecer?',
        reply: `«${
          ctx.story.humanity >= 1
            ? 'En ti aún percibo algo más que acero hambriento. Si logras abatirme en duelo limpio, quizá aún quede alguien digno de ver girar el sol.'
            : 'No hablo de esperanzas con quienes cargan hierro frío sin convicción. Demuéstralo chocando tu hoja contra la mía.'
        }»`,
      },
    ];
  }

  if (speakerId === 'Vespera, Dama del Relicario') {
    return [
      {
        id: 'vespera_topic_1',
        question: '¿Por qué custodias un santuario inundado?',
        reply:
          '«El agua negra impide que la Peste Gris consuma las plegarias selladas en los vitrales. Si abro estas puertas sin prueba, cien años de duelo se desharán en polvo.»',
      },
      {
        id: 'vespera_topic_2',
        question: '¿Qué sabes de las crónicas y del agua negra?',
        reply:
          loreCount >= 4
            ? `«Tus manos ya sostuvieron ${loreCount} estelas antiguas... Sabes entonces que el agua solo refleja la herida abierta del Reloj.»`
            : '«Apenas has leído unas pocas piedras del camino. El fondo de esta catedral guarda más memoria que todos los vivos juntos.»',
      },
      {
        id: 'vespera_topic_3',
        question: '¿No deseas liberar por fin estas ruinas?',
        reply: `«${stigmaNote} Quien quiera liberar el relicario debe resistir primero el filo del vitral roto.»`,
      },
    ];
  }

  if (speakerId === 'Verdugo Silencioso') {
    return [
      {
        id: 'verdugo_topic_1',
        question: '¿Qué función cumplen estos engranajes bajo el trono?',
        reply:
          '«...Sostener el segundo inmóvil. Cada vuelta de bronce retiene la marea abisal fuera de la superficie. Tu pulso irrumpe en el mecanismo...»',
      },
      {
        id: 'verdugo_topic_2',
        question: '¿Aún queda algo humano bajo esa máscara de hierro?',
        reply:
          '«...Nombres borrados. Solo resta la hoja, la cadena y el deber de cortar cualquier mano que intente detener el péndulo...»',
      },
      {
        id: 'verdugo_topic_3',
        question: '¿Qué ocurre si logro romper tu guardia?',
        reply: `«...Si el bronce cede ante ${ctx.covenantName ? `tu ${ctx.covenantName}` : 'tu acero'}, el umbral hacia Malakor quedará abierto sin retorno...»`,
      },
    ];
  }

  return [
    {
      id: 'malakor_topic_1',
      question: '¿Por qué detuviste el tiempo condenado al mundo?',
      reply:
        '«Porque la Oscuridad Primordial ya devoraba las ciudades antes del anochecer. Preferí clavar el mundo en hierro quieto antes que verlo desaparecer en una sola noche.»',
    },
    {
      id: 'malakor_topic_2',
      question: '¿Qué piensas de los demás guardianes caídos?',
      reply:
        slainCount >= 3
          ? '«Abatiste a Kael, a Vespera y al Verdugo... Liberaste a mis últimos centinelas de una vigilia insoportable. Ahora solo quedo yo frente al Sol Negro.»'
          : '«Cada guardián sostuvo un fragmento de esta cárcel rota. Que hayas llegado hasta mi salón prueba que la cerradura empieza a ceder.»',
    },
    {
      id: 'malakor_topic_3',
      question: '¿Puede existir un amanecer sin desatar el abismo?',
      reply:
        loreCount >= 6 && ctx.story.humanity >= 2
          ? '«Tus actos de compasión y las crónicas reunidas despiertan un eco que creía imposible... Ven entonces, prueba si el Alba y el Eclipse pueden reconciliarse.»'
          : '«¿Reconciliación? Cien inviernos me enseñaron que el cielo solo entiende el hierro y la sangre. Desenvaina y toma tu decisión.»',
    },
  ];
}

