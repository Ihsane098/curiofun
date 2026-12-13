'use strict';

// Banque de secours limitée aux notions relues pour le catalogue pédagogique 006 rev2.
// Ajouter une entrée uniquement après validation pédagogique multilingue.
module.exports = {
  "prairie-soleil-explorer-g1-rev2": {
    fr: {
      title: "Le présent simple pour décrire les habitudes des animaux",
      encouragement: "Bonne tentative ! Tu peux repérer le sujet avant de choisir le verbe.",
      identifiedDifficulty: "Confusion entre la base verbale et la forme avec -s, -es ou -ies.",
      explanation: "Avec I, you, we et they, on utilise la base verbale. Avec he, she et it, on ajoute généralement -s. Certains verbes prennent -es (watches) ou changent consonne + y en -ies (flies).",
      rule: "I / You / We / They + base verbale ; He / She / It + -s / -es / -ies",
      tip: "Repère le sujet : a rabbit eats, mais rabbits eat.",
      practiceExplanation: "A bird flies : bird est singulier, donc fly devient flies."
    },
    ar: {
      title: "المضارع البسيط لوصف عادات الحيوانات",
      encouragement: "محاولة جيدة! حدّد الفاعل أولاً ثم اختر شكل الفعل.",
      identifiedDifficulty: "الخلط بين صيغة الفعل الأساسية والنهايات s أو es أو ies.",
      explanation: "نستخدم الفعل الأساسي مع I وyou وwe وthey. ومع he وshe وit نضيف غالباً s. بعض الأفعال تأخذ es مثل watches، أو تتحول فيها y إلى ies مثل flies.",
      rule: "I / You / We / They + الفعل الأساسي؛ He / She / It + s / es / ies",
      tip: "ابحث عن الفاعل: نقول a rabbit eats، لكن rabbits eat.",
      practiceExplanation: "نقول A bird flies لأن bird مفرد، ولذلك تتحول fly إلى flies."
    },
    es: {
      title: "El presente simple para describir hábitos de animales",
      encouragement: "¡Buen intento! Primero identifica el sujeto y después elige el verbo.",
      identifiedDifficulty: "Confundir la forma básica del verbo con las terminaciones -s, -es o -ies.",
      explanation: "Con I, you, we y they usamos la forma básica. Con he, she e it normalmente añadimos -s. Algunos verbos llevan -es (watches) o cambian consonante + y por -ies (flies).",
      rule: "I / You / We / They + verbo base; He / She / It + -s / -es / -ies",
      tip: "Identifica el sujeto: a rabbit eats, pero rabbits eat.",
      practiceExplanation: "A bird flies: bird es singular, por eso fly cambia a flies."
    },
    en: {
      title: "Present simple for animal habits",
      encouragement: "Good try! Find the subject before you choose the verb.",
      identifiedDifficulty: "Mixing the base verb with the -s, -es, or -ies form.",
      explanation: "Use the base verb with I, you, we, and they. With he, she, or it, usually add -s. Some verbs take -es (watches), and consonant + y changes to -ies (flies).",
      rule: "I / You / We / They + base verb; He / She / It + -s / -es / -ies",
      tip: "Check the subject: a rabbit eats, but rabbits eat.",
      practiceExplanation: "A bird flies: bird is singular, so fly changes to flies."
    },
    examples: [
      { en: "Rabbits eat green leaves.", translations: {fr:"Les lapins mangent des feuilles vertes.",ar:"تأكل الأرانب أوراقاً خضراء.",es:"Los conejos comen hojas verdes.",en:"Rabbits eat green leaves."} },
      { en: "A rabbit eats green leaves.", translations: {fr:"Un lapin mange des feuilles vertes.",ar:"يأكل الأرنب أوراقاً خضراء.",es:"Un conejo come hojas verdes.",en:"A rabbit eats green leaves."} },
      { en: "A bird flies over the pond.", translations: {fr:"Un oiseau vole au-dessus de l'étang.",ar:"يطير طائر فوق البركة.",es:"Un pájaro vuela sobre el estanque.",en:"A bird flies over the pond."} }
    ],
    practiceQuestion: {
      question: "A bird ___ over the pond.",
      options: [{id:"A",label:"fly"},{id:"B",label:"flies"},{id:"C",label:"flying"}],
      correctOptionId: "B"
    }
  },

  "prairie-soleil-explorer-v1-rev2": {
    fr: {
      title: "Associer les animaux à leurs habitats",
      encouragement: "Tu progresses ! Relie chaque animal au lieu où il vit.",
      identifiedDifficulty: "Confusion entre le nom d'un animal et le nom de son habitat.",
      explanation: "Un habitat est le lieu où un animal vit. Repère le nom de l'animal, puis associe-le à un lieu adapté : forest, pond, farm, ocean ou nest.",
      rule: "Animal + lives in / lives near + habitat",
      tip: "Mémorise les mots en petites associations : bird—nest, frog—pond, fox—forest.",
      practiceExplanation: "A frog lives near a pond : une grenouille vit près d'un étang."
    },
    ar: {
      title: "ربط الحيوانات بموائلها",
      encouragement: "أنت تتقدم! اربط كل حيوان بالمكان الذي يعيش فيه.",
      identifiedDifficulty: "الخلط بين اسم الحيوان واسم موطنه.",
      explanation: "الموطن هو المكان الذي يعيش فيه الحيوان. حدّد اسم الحيوان ثم اربطه بمكان مناسب مثل forest أو pond أو farm أو ocean أو nest.",
      rule: "Animal + lives in / lives near + habitat",
      tip: "احفظ الكلمات في مجموعات صغيرة: bird—nest، وfrog—pond، وfox—forest.",
      practiceExplanation: "A frog lives near a pond تعني أن الضفدع يعيش قرب بركة."
    },
    es: {
      title: "Relacionar los animales con sus hábitats",
      encouragement: "¡Vas progresando! Relaciona cada animal con el lugar donde vive.",
      identifiedDifficulty: "Confundir el nombre de un animal con el de su hábitat.",
      explanation: "Un hábitat es el lugar donde vive un animal. Identifica el animal y relaciónalo con un lugar adecuado: forest, pond, farm, ocean o nest.",
      rule: "Animal + lives in / lives near + habitat",
      tip: "Aprende pequeñas parejas: bird—nest, frog—pond, fox—forest.",
      practiceExplanation: "A frog lives near a pond significa que una rana vive cerca de un estanque."
    },
    en: {
      title: "Matching animals with their habitats",
      encouragement: "You are making progress! Match each animal to the place where it lives.",
      identifiedDifficulty: "Mixing up an animal name and the name of its habitat.",
      explanation: "A habitat is the place where an animal lives. Identify the animal, then connect it to a suitable place such as a forest, pond, farm, ocean, or nest.",
      rule: "Animal + lives in / lives near + habitat",
      tip: "Learn useful pairs: bird—nest, frog—pond, fox—forest.",
      practiceExplanation: "A frog lives near a pond. This tells us the frog's habitat."
    },
    examples: [
      { en: "A fox lives in the forest.", translations: {fr:"Un renard vit dans la forêt.",ar:"يعيش ثعلب في الغابة.",es:"Un zorro vive en el bosque.",en:"A fox lives in the forest."} },
      { en: "A bird lives in a nest.", translations: {fr:"Un oiseau vit dans un nid.",ar:"يعيش طائر في عش.",es:"Un pájaro vive en un nido.",en:"A bird lives in a nest."} },
      { en: "A frog lives near a pond.", translations: {fr:"Une grenouille vit près d'un étang.",ar:"تعيش ضفدعة قرب بركة.",es:"Una rana vive cerca de un estanque.",en:"A frog lives near a pond."} }
    ],
    practiceQuestion: {
      question: "Where does a bird live?",
      options: [{id:"A",label:"In a nest"},{id:"B",label:"In a classroom"},{id:"C",label:"In a shoe"}],
      correctOptionId: "A"
    }
  },

  "prairie-soleil-explorer-r1-rev2": {
    fr: {
      title: "Repérer le lieu, la nourriture et les habitudes dans un texte",
      encouragement: "Tu peux trouver les indices ! Relis le texte et cherche les détails.",
      identifiedDifficulty: "Difficulté à distinguer le lieu de vie, la nourriture et les habitudes d'un animal.",
      explanation: "Pour comprendre un texte sur un habitat, cherche trois indices : où l'animal vit (place), ce qu'il mange (food) et ce qu'il fait régulièrement (habits). Chaque réponse doit être appuyée par une phrase du texte.",
      rule: "Where does it live? → What does it eat? → What does it do?",
      tip: "Souligne les mots du lieu, de la nourriture et de l'action avant de répondre.",
      practiceExplanation: "Le texte dit que le lapin vit près d'un étang : la réponse B reprend cette information."
    },
    ar: {
      title: "تحديد المكان والطعام والعادات في النص",
      encouragement: "يمكنك العثور على الأدلة! أعد قراءة النص وابحث عن التفاصيل.",
      identifiedDifficulty: "صعوبة التمييز بين مكان عيش الحيوان وطعامه وعاداته.",
      explanation: "لفهم نص عن موطن حيوان، ابحث عن ثلاثة أدلة: أين يعيش، وماذا يأكل، وماذا يفعل عادةً. يجب أن تستند كل إجابة إلى جملة في النص.",
      rule: "Where does it live? → What does it eat? → What does it do?",
      tip: "حدّد كلمات المكان والطعام والفعل قبل الإجابة.",
      practiceExplanation: "يذكر النص أن الأرنب يعيش قرب بركة، لذلك فالإجابة B صحيحة."
    },
    es: {
      title: "Localizar el lugar, la comida y los hábitos en un texto",
      encouragement: "¡Puedes encontrar las pistas! Lee otra vez y busca los detalles.",
      identifiedDifficulty: "Dificultad para distinguir el lugar donde vive el animal, su comida y sus hábitos.",
      explanation: "Para comprender un texto sobre un hábitat, busca tres pistas: dónde vive el animal, qué come y qué hace habitualmente. Cada respuesta debe apoyarse en una frase del texto.",
      rule: "Where does it live? → What does it eat? → What does it do?",
      tip: "Subraya las palabras del lugar, la comida y la acción antes de responder.",
      practiceExplanation: "El texto dice que el conejo vive cerca de un estanque; por eso la respuesta B es correcta."
    },
    en: {
      title: "Finding place, food, and habits in a text",
      encouragement: "You can find the clues! Read again and look for the details.",
      identifiedDifficulty: "Difficulty separating an animal's habitat, food, and habits.",
      explanation: "To understand a text about a habitat, look for three clues: where the animal lives, what it eats, and what it usually does. Support each answer with a sentence from the text.",
      rule: "Where does it live? → What does it eat? → What does it do?",
      tip: "Underline the place, food, and action words before answering.",
      practiceExplanation: "The text says the rabbit lives near a pond, so option B is correct."
    },
    examples: [
      { en: "A rabbit lives near a pond.", translations: {fr:"Un lapin vit près d'un étang.",ar:"يعيش الأرنب قرب بركة.",es:"Un conejo vive cerca de un estanque.",en:"A rabbit lives near a pond."} },
      { en: "It eats green leaves and rests under a tree.", translations: {fr:"Il mange des feuilles vertes et se repose sous un arbre.",ar:"يأكل أوراقاً خضراء ويستريح تحت شجرة.",es:"Come hojas verdes y descansa bajo un árbol.",en:"It eats green leaves and rests under a tree."} }
    ],
    practiceQuestion: {
      question: "Read: A rabbit lives near a pond. It eats green leaves and rests under a tree. Where does the rabbit live?",
      options: [{id:"A",label:"In a nest"},{id:"B",label:"Near a pond"},{id:"C",label:"On a farm"}],
      correctOptionId: "B"
    }
  }
};
