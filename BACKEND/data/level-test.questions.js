const questions = [
    // VOCABULARY — questions de difficulté progressive
    {
        id: "p1", category: "Vocabulary", difficulty: "Easy",
        question: "Which animal can fly?",
        options: ["Cat", "Bird", "Dog", "Rabbit"], correctAnswer: "Bird"
    },
    {
        id: "p2", category: "Vocabulary", difficulty: "Easy",
        question: "What is the opposite of hot?",
        options: ["Big", "Fast", "Cold", "Happy"], correctAnswer: "Cold"
    },
    {
        id: "p3", category: "Vocabulary", difficulty: "Medium",
        question: "Where can you borrow books?",
        options: ["Hospital", "Library", "Restaurant", "Airport"], correctAnswer: "Library"
    },
    {
        id: "p4", category: "Vocabulary", difficulty: "Medium",
        question: "What does hungry mean?",
        options: ["Wanting to sleep", "Wanting to drink", "Wanting to eat", "Wanting to play"],
        correctAnswer: "Wanting to eat"
    },
    {
        id: "p12", category: "Vocabulary", difficulty: "Medium",
        question: "Which word means very small?",
        options: ["Huge", "Tiny", "Loud", "Early"], correctAnswer: "Tiny"
    },
    {
        id: "p13", category: "Vocabulary", difficulty: "Medium",
        question: "A person who teaches children at school is a...",
        options: ["Nurse", "Teacher", "Farmer", "Pilot"], correctAnswer: "Teacher"
    },
    {
        id: "p14", category: "Vocabulary", difficulty: "Advanced",
        question: "What do you wear on your feet inside your shoes?",
        options: ["Gloves", "A scarf", "Socks", "A cap"], correctAnswer: "Socks"
    },
    {
        id: "p15", category: "Vocabulary", difficulty: "Advanced",
        question: "Which place can you visit to see a doctor?",
        options: ["A library", "A cinema", "A clinic", "A station"], correctAnswer: "A clinic"
    },

    // GRAMMAR — temps et accords sans réponses concurrentes
    {
        id: "p5", category: "Grammar", difficulty: "Easy",
        question: "I ___ ten years old.",
        options: ["is", "am", "are", "be"], correctAnswer: "am"
    },
    {
        id: "p6", category: "Grammar", difficulty: "Medium",
        question: "She ___ to school every day.",
        options: ["go", "goes", "going", "gone"], correctAnswer: "goes"
    },
    {
        id: "p7", category: "Grammar", difficulty: "Advanced",
        question: "Yesterday, I ___ football.",
        options: ["play", "plays", "played", "playing"], correctAnswer: "played"
    },
    {
        id: "p8", category: "Grammar", difficulty: "Advanced",
        question: "An elephant is ___ than a cat.",
        options: ["big", "bigger", "biggest", "more big"], correctAnswer: "bigger"
    },
    {
        id: "p16", category: "Grammar", difficulty: "Easy",
        question: "My brother ___ breakfast at 7 every morning.",
        options: ["eat", "eats", "eating", "ate"], correctAnswer: "eats"
    },
    {
        id: "p17", category: "Grammar", difficulty: "Medium",
        question: "Look! The children ___ in the garden.",
        options: ["play", "plays", "are playing", "played"], correctAnswer: "are playing"
    },
    {
        id: "p18", category: "Grammar", difficulty: "Advanced",
        question: "We ___ our grandparents last Sunday.",
        options: ["visit", "visits", "visited", "visiting"], correctAnswer: "visited"
    },
    {
        id: "p19", category: "Grammar", difficulty: "Advanced",
        question: "Tomorrow, I ___ my homework after school.",
        options: ["do", "did", "will do", "doing"], correctAnswer: "will do"
    },

    // READING — courts contextes avec une seule réponse explicite
    {
        id: "p9", category: "Reading", difficulty: "Easy",
        question: "Tom has a red bike. What color is his bike?",
        options: ["Blue", "Green", "Red", "Black"], correctAnswer: "Red"
    },
    {
        id: "p10", category: "Reading", difficulty: "Medium",
        question: "Emma usually walks to school, but today it is raining, so she takes the bus. How does Emma go to school today?",
        options: ["On foot", "By bus", "By train", "By bicycle"], correctAnswer: "By bus"
    },
    {
        id: "p11", category: "Reading", difficulty: "Advanced",
        question: "Adam wanted to play outside, but it was raining. Instead, he stayed at home and read a book. Why did Adam stay at home?",
        options: ["He was hungry", "He was tired", "It was raining", "He had homework"],
        correctAnswer: "It was raining"
    },
    {
        id: "p20", category: "Reading", difficulty: "Easy",
        question: "Sara has two blue notebooks and one red pencil. How many notebooks does she have?",
        options: ["One", "Two", "Three", "Four"], correctAnswer: "Two"
    },
    {
        id: "p21", category: "Reading", difficulty: "Medium",
        question: "The school bus leaves at 8:00. Omar arrives at the stop at 7:50. What is true?",
        options: ["He arrives early", "He misses the bus", "He arrives after 8:00", "He takes a train"],
        correctAnswer: "He arrives early"
    },
    {
        id: "p22", category: "Reading", difficulty: "Medium",
        question: "Lina waters the plants every morning. On Sunday, it rains all day, so she does not use her watering can. Why?",
        options: ["The rain waters the plants", "She has no plants", "She forgets her name", "She is at school"],
        correctAnswer: "The rain waters the plants"
    },
    {
        id: "p23", category: "Reading", difficulty: "Advanced",
        question: "Tom borrowed a book from the library on Monday. He must return it seven days later. When should he return it?",
        options: ["Tuesday", "Friday", "Next Monday", "Next Wednesday"], correctAnswer: "Next Monday"
    },
    {
        id: "p24", category: "Reading", difficulty: "Advanced",
        question: "A fox looked for food near a farm. It found no food, so it went back to the forest before sunset. Where did the fox go?",
        options: ["To the river", "To the forest", "To the school", "To the station"], correctAnswer: "To the forest"
    },

    // VOCABULARY — mots courts et concrets
    {
        id: "p25", category: "Vocabulary", difficulty: "Easy",
        question: "Choose the fruit.",
        options: ["Apple", "Bird", "Chair", "Window"], correctAnswer: "Apple"
    },
    {
        id: "p26", category: "Vocabulary", difficulty: "Easy",
        question: "Choose the animal.",
        options: ["Tiger", "Table", "School", "Cloud"], correctAnswer: "Tiger"
    },
    {
        id: "p27", category: "Vocabulary", difficulty: "Medium",
        question: "Opposite of fast?",
        options: ["Slow", "Strong", "Tall", "Clean"], correctAnswer: "Slow"
    },
    {
        id: "p28", category: "Vocabulary", difficulty: "Medium",
        question: "What does tiny mean?",
        options: ["Very small", "Very loud", "Very late", "Very cold"], correctAnswer: "Very small"
    },
    {
        id: "p29", category: "Vocabulary", difficulty: "Advanced",
        question: "Which word means begin?",
        options: ["Start", "Finish", "Forget", "Carry"], correctAnswer: "Start"
    },
    {
        id: "p30", category: "Vocabulary", difficulty: "Advanced",
        question: "Which word means quiet?",
        options: ["Silent", "Noisy", "Busy", "Early"], correctAnswer: "Silent"
    },

    // GRAMMAR — conjugaison et formes verbales
    {
        id: "p31", category: "Grammar", difficulty: "Easy",
        question: "She ___ happy.",
        options: ["is", "am", "are", "be"], correctAnswer: "is"
    },
    {
        id: "p32", category: "Grammar", difficulty: "Easy",
        question: "They ___ football.",
        options: ["play", "plays", "playing", "played"], correctAnswer: "play"
    },
    {
        id: "p33", category: "Grammar", difficulty: "Medium",
        question: "I ___ reading now.",
        options: ["am", "is", "are", "be"], correctAnswer: "am"
    },
    {
        id: "p34", category: "Grammar", difficulty: "Medium",
        question: "We ___ at home yesterday.",
        options: ["were", "was", "are", "be"], correctAnswer: "were"
    },
    {
        id: "p35", category: "Grammar", difficulty: "Advanced",
        question: "He ___ his homework every day.",
        options: ["does", "do", "did", "doing"], correctAnswer: "does"
    },
    {
        id: "p36", category: "Grammar", difficulty: "Advanced",
        question: "They ___ the museum last week.",
        options: ["visited", "visit", "visits", "visiting"], correctAnswer: "visited"
    }

];

module.exports = questions;
