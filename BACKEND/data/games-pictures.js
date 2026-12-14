'use strict';

// Chaque ligne du tableau correspond à une case de l’atlas pictures.webp (5 × 4).
// Texte alternatif, puis [consigne, traduction] pour chacun des trois niveaux.
const pictures = [
  ['Un lapin blanc', ['Rabbit', 'Lapin'], ['It has two long ears.', 'Il a deux longues oreilles.'], ['I hop away and hide in a burrow when I see danger.', 'Je bondis et je me cache dans un terrier en cas de danger.']],
  ['Un chat roux', ['Cat', 'Chat'], ['It climbs trees and says meow.', 'Il grimpe aux arbres et fait miaou.'], ['I can climb a tree because I have sharp claws. I purr too!', 'Je peux grimper à un arbre grâce à mes griffes pointues. Je ronronne aussi !']],
  ['Un chien', ['Dog', 'Chien'], ['It barks and plays with a ball.', 'Il aboie et joue avec une balle.'], ['I bark to protect the farm when I hear a strange noise.', 'J’aboie pour protéger la ferme quand j’entends un bruit étrange.']],
  ['Un oiseau bleu', ['Bird', 'Oiseau'], ['It flies back to its nest.', 'Il retourne à son nid en volant.'], ['I have feathers and wings. I can fly south for the winter.', 'J’ai des plumes et des ailes. Je peux m’envoler vers le sud pour l’hiver.']],
  ['Un poisson orange', ['Fish', 'Poisson'], ['It swims in a pond and has fins.', 'Il nage dans une mare et a des nageoires.'], ['I need clean water because I breathe through my gills.', 'J’ai besoin d’eau propre car je respire par mes branchies.']],
  ['Un cheval brun', ['Horse', 'Cheval'], ['It lives on a farm and has a mane.', 'Il vit à la ferme et a une crinière.'], ['I am bigger than a dog. I gallop across the field.', 'Je suis plus grand qu’un chien. Je galope dans le champ.']],
  ['Un soleil jaune', ['Sunny', 'Ensoleillé'], ['The sun is shining.', 'Le soleil brille.'], ['The sky will clear up. We will need sunglasses.', 'Le ciel va se dégager. Nous aurons besoin de lunettes de soleil.']],
  ['Un nuage avec des gouttes de pluie', ['Rainy', 'Pluvieux'], ['It is raining.', 'Il pleut.'], ['The forecast says there will be showers after lunch.', 'La météo annonce des averses après le déjeuner.']],
  ['Des feuilles emportées par le vent', ['Windy', 'Venteux'], ['The wind is blowing the leaves.', 'Le vent souffle sur les feuilles.'], ['It will be windier than yesterday. Let’s fly a kite!', 'Il y aura plus de vent qu’hier. Faisons voler un cerf-volant !']],
  ['Un flocon de neige', ['Snow', 'Neige'], ['It is snowing.', 'Il neige.'], ['It is below zero. White flakes are falling from the sky.', 'Il fait moins de zéro degré. Des flocons blancs tombent du ciel.']],
  ['Un parapluie rouge', ['Red umbrella', 'Parapluie rouge'], ['I open it when it rains.', 'Je l’ouvre quand il pleut.'], ['If it rains, I will hold this above my head to stay dry.', 'S’il pleut, je le tiendrai au-dessus de ma tête pour rester au sec.']],
  ['Une écharpe rouge', ['Red scarf', 'Écharpe rouge'], ['I wear it around my neck.', 'Je la porte autour du cou.'], ['It will be colder tonight. I’ll wrap this around my neck.', 'Il fera plus froid ce soir. Je l’enroulerai autour de mon cou.']],
  ['Un manteau jaune à capuche', ['Yellow coat', 'Manteau jaune'], ['My yellow coat has a hood.', 'Mon manteau jaune a une capuche.'], ['I’m going to wear this yellow raincoat because it’s wet outside.', 'Je vais mettre cet imperméable jaune parce qu’il fait humide dehors.']],
  ['Des bottes bleues', ['Blue boots', 'Bottes bleues'], ['My boots keep my feet dry.', 'Mes bottes gardent mes pieds au sec.'], ['If I jump in puddles, these will keep my socks dry.', 'Si je saute dans les flaques, elles garderont mes chaussettes au sec.']],
  ['Un tee-shirt vert', ['Green T-shirt', 'Tee-shirt vert'], ['I wear my green T-shirt on warm days.', 'Je mets mon tee-shirt vert quand il fait bon.'], ['It will be warmer tomorrow, so I’ll wear this green top with short sleeves.', 'Il fera plus chaud demain, donc je mettrai ce haut vert à manches courtes.']],
  ['Un visage qui sourit', ['Happy', 'Heureux'], ['I am happy because my friend is here!', 'Je suis heureux parce que mon ami est là !'], ['I was nervous, but I won the game. Now I can’t stop smiling!', 'J’étais nerveux, mais j’ai gagné. Maintenant, je n’arrête pas de sourire !']],
  ['Un visage en larmes', ['Sad', 'Triste'], ['I feel sad because I lost my toy.', 'Je suis triste parce que j’ai perdu mon jouet.'], ['I felt so sad when my best friend moved away that I cried.', 'J’étais si triste quand mon meilleur ami a déménagé que j’ai pleuré.']],
  ['Un visage rouge aux sourcils froncés', ['Angry', 'En colère'], ['I am angry because that is not fair!', 'Je suis en colère parce que ce n’est pas juste !'], ['Someone broke my toy. I felt angry, so I took a deep breath.', 'Quelqu’un a cassé mon jouet. J’étais en colère, alors j’ai respiré profondément.']],
  ['Un visage effrayé, les mains sur les joues', ['Scared', 'Effrayé'], ['I am scared of the dark.', 'J’ai peur du noir.'], ['I heard a loud noise in the dark. I was scared and called for help.', 'J’ai entendu un grand bruit dans le noir. J’ai eu peur et j’ai appelé à l’aide.']],
  ['Un visage qui bâille', ['Tired', 'Fatigué'], ['I am tired. I need some sleep.', 'Je suis fatigué. J’ai besoin de dormir.'], ['I went to bed late, so I was tired and kept yawning at school.', 'Je me suis couché tard, donc j’étais fatigué et je n’arrêtais pas de bâiller à l’école.']]
];

const forest = [0, 1, 2, 3, 4, 5];
const weather = [6, 7, 8, 9];
const clothes = [10, 11, 12, 13, 14];
const feelings = [15, 16, 17, 18, 19];
const pools = {
  'prairie-soleil': [forest],
  'cascade-cristal': [weather, clothes],
  'sommets-etoiles': [feelings],
  'chateau-nuages': [forest, weather, clothes, feelings]
};

module.exports = { pictures, pools };
