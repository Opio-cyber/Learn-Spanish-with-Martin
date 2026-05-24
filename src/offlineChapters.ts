export interface LessonContent {
  title: string;
  explanation: string;
  vocabulary: Array<{
    spanish: string;
    english: string;
    pronunciation: string;
    context: string;
  }>;
  numbersOrMoneyFocus?: string;
  multipleChoice: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  structuredQuestions: Array<{
    id: string;
    question: string;
    instruction: string;
    referenceAnswer: string;
  }>;
  listeningChallenge: {
    voiceMessageSpanish: string;
    englishTranslation: string;
    hint: string;
  };
  speakingChallenge: {
    targetSpanish: string;
    englishMeaning: string;
    pronunciationPhonetic: string;
  };
}

export const OFFLINE_LESSONS: Record<number, LessonContent> = {
  1: {
    title: "Chapter 1: Greetings & Simple Greetings",
    explanation: "¡Hola, mi amigo! Welcome to your very first step in your journey to fluent Spanish. I am **Martin**, your AI Spanish coach, and I'm thrilled to be here with you! Today, we are learning how to greet people. In Spanish-speaking cultures, greetings are vibrant, warm, and highly social. \n\nThe standard, universal greeting is **¡Hola!** (Hello/Hi). Remember that the 'H' is always silent in Spanish, so it sounds like *oh-lah*. Let's master the common questions to ask how someone is doing, like **¿Cómo estás?** (How are you?) for casual situations.",
    vocabulary: [
      { spanish: "¡Hola!", english: "Hello!", pronunciation: "oh-lah", context: "The universal greeting. Use it anytime, anywhere!" },
      { spanish: "Buenos días", english: "Good morning", pronunciation: "bweh-nohs dee-ahs", context: "Used from sunrise until noon." },
      { spanish: "Buenas tardes", english: "Good afternoon", pronunciation: "bweh-nahs tar-dehs", context: "Used from noon until sunset." },
      { spanish: "¿Cómo estás?", english: "How are you? (informal)", pronunciation: "coh-moh ehs-tahs", context: "Common way to ask friends or peers how they are." },
      { spanish: "Muy bien, gracias", english: "Very well, thank you", pronunciation: "mwee byehn, grah-syahs", context: "A quick, polite response." }
    ],
    numbersOrMoneyFocus: "Cultural Tip: In Spanish-speaking countries, eye contact and a warm smile are essential. When greeting teachers or professionals, you can use the formal '¿Cómo está usted?' instead.",
    multipleChoice: [
      {
        question: "How do you pronounce the 'H' in '¡Hola!'?",
        options: ["You pronounce it like a hard English 'H'", "It is completely silent", "It sounds like a Spanish 'J'", "It sounds like a 'W'"],
        correctIndex: 1,
        explanation: "In standard Spanish, the letter 'H' is always completely silent. Therefore, '¡Hola!' is pronounced 'oh-lah'."
      },
      {
        question: "Which greeting is most appropriate for 3:00 PM?",
        options: ["Buenos días", "Buenas noches", "Buenas tardes", "Hola señorita"],
        correctIndex: 2,
        explanation: "'Buenas tardes' is used for 'Good afternoon' (typically from noon until nightfall)."
      },
      {
        question: "How do you politely reply 'Very well, thank you'?",
        options: ["Hola amigo", "Muy bien, gracias", "Mal, de nada", "Sí por favor"],
        correctIndex: 1,
        explanation: "'Muy bien' means very well/good, and 'gracias' means thank you."
      }
    ],
    structuredQuestions: [
      {
        id: "structured_1_1",
        question: "Translate this greeting: 'Good morning'",
        instruction: "Type the exact Spanish equivalent. Be careful with spelling and spaces!",
        referenceAnswer: "Buenos días"
      },
      {
        id: "structured_1_2",
        question: "How do you say 'Hello' in Spanish?",
        instruction: "Type the word without exclamation marks.",
        referenceAnswer: "Hola"
      }
    ],
    listeningChallenge: {
      voiceMessageSpanish: "Buenos días, ¿cómo estás hoy?",
      englishTranslation: "Good morning, how are you today?",
      hint: "Remember that 'Buenos días' is morning and 'cómo estás hoy' is how are you today"
    },
    speakingChallenge: {
      targetSpanish: "Muy bien, gracias",
      englishMeaning: "Very well, thank you",
      pronunciationPhonetic: "Mwee byehn, grah-syahs"
    }
  },
  3: {
    title: "Chapter 3: Counting 1 to 10",
    explanation: "Let's count! Numbers are the absolute backbone of language learning. Whether you are ordering tapas (una tapa, dos tapas) or listing your phone number, you need these ten building blocks. Let's practice saying them. Feel free to click on each pronunciation button block to hear me speak!",
    vocabulary: [
      { spanish: "uno", english: "one", pronunciation: "oo-noh", context: "Becomes 'un' before singular masculine nouns, e.g., 'un amigo'." },
      { spanish: "dos", english: "two", pronunciation: "dohs", context: "Constant sound." },
      { spanish: "tres", english: "three", pronunciation: "trehss", context: "Pronounced with a short retroflexed 'tr'." },
      { spanish: "cuatro", english: "four", pronunciation: "cwah-troh", context: "Flows smoothly." },
      { spanish: "cinco", english: "five", pronunciation: "seen-coh", context: "In Spain, often pronounced as 'theen-coh' (ceceo)." },
      { spanish: "seis", english: "six", pronunciation: "sayss", context: "One syllable, dipthong." },
      { spanish: "siete", english: "seven", pronunciation: "syeh-teh", context: "Soft transitions." },
      { spanish: "ocho", english: "eight", pronunciation: "oh-choh", context: "Fun to say!" },
      { spanish: "nueve", english: "nine", pronunciation: "nweh-veh", context: "The 'v' has a soft, almost 'b' sound." },
      { spanish: "diez", english: "ten", pronunciation: "dyehs", context: "Changes to 'dieci-' when combining (e.g., diecinueve)." }
    ],
    numbersOrMoneyFocus: "How to count: 1 (uno), 2 (dos), 3 (tres), 4 (cuatro), 5 (cinco), 6 (seis), 7 (siete), 8 (ocho), 9 (nueve), 10 (diez). Practice counting items around you! For example: 'tres gatos' (three cats) or 'cinco libros' (five books).",
    multipleChoice: [
      {
        question: "Which of the following numbers matches 'seven'?",
        options: ["Siete", "Cuatro", "Nueve", "Cinco"],
        correctIndex: 0,
        explanation: "'Siete' represents the number 7."
      },
      {
        question: "How do you count backwards from three to one?",
        options: ["uno, dos, tres", "tres, dos, uno", "cinco, cuatro, tres", "diez, ocho, seis"],
        correctIndex: 1,
        explanation: "'Tres, dos, uno' is the countdown sequence."
      }
    ],
    structuredQuestions: [
      {
        id: "structured_3_1",
        question: "What is 5 + 4 in Spanish words?",
        instruction: "Write the Spanish word for the result (5 + 4 = 9).",
        referenceAnswer: "nueve"
      },
      {
        id: "structured_3_2",
        question: "Translate: 'two dogs'",
        instruction: "Use 'dos' and the word 'perros'.",
        referenceAnswer: "dos perros"
      }
    ],
    listeningChallenge: {
      voiceMessageSpanish: "Tengo cinco gatos y siete perros en mi casa.",
      englishTranslation: "I have five cats and seven dogs in my house.",
      hint: "Watch out for 'cinco' (5) and 'siete' (7) to count the animals."
    },
    speakingChallenge: {
      targetSpanish: "Tres, dos, uno",
      englishMeaning: "Three, two, one",
      pronunciationPhonetic: "Trehss, dohs, oo-noh"
    }
  },
  4: {
    title: "Chapter 4: Simple Currencies & Counting Coins",
    explanation: "Cash rules, amigo! In this chapter, we explore how to think about and spend money in Spanish. We talk about **dinero** (money), **monedas** (coins), and **billetes** (bills/paper notes). Let's learn standard shopping terms and currencies like **euros** or **pesos**.",
    vocabulary: [
      { spanish: "dinero", english: "money", pronunciation: "dee-neh-roh", context: "General term for money." },
      { spanish: "un euro", english: "one euro", pronunciation: "oon eh-oo-roh", context: "Official currency in Spain." },
      { spanish: "un peso", english: "one peso", pronunciation: "oon peh-soh", context: "Currency for Mexico, Colombia, Argentina..." },
      { spanish: "cuenta", english: "bill / check", pronunciation: "cwen-tah", context: "Use '¡La cuenta, por favor!' at a restaurant." },
      { spanish: "moneda", english: "coin / currency", pronunciation: "moh-neh-dah", context: "Can mean physical coins or currency type." }
    ],
    numbersOrMoneyFocus: "When asking for prices: use '¿Cuánto cuesta?' (How much does it cost?) or '¿Cuánto es?' (How much is it?). If paying, you can say: 'En efectivo' (In cash) or 'Con tarjeta' (With card). Example: '¿Cuánto cuesta un café?' (How much is a coffee?) - 'Cuesta dos euros' (It costs two euros).",
    multipleChoice: [
      {
        question: "What does '¿Cuánto cuesta?' mean?",
        options: ["Where is the bank?", "Can I pay by card?", "How much does it cost?", "Do you have change?"],
        correctIndex: 2,
        explanation: "'¿Cuánto cuesta?' asks for the cost or price of an item."
      },
      {
        question: "How do you say 'with card' in Spanish?",
        options: ["En efectivo", "De nada", "Con billete", "Con tarjeta"],
        correctIndex: 3,
        explanation: "'Tarjeta' is card, so 'con tarjeta' means with card."
      }
    ],
    structuredQuestions: [
      {
        id: "structured_4_1",
        question: "Translate: 'six pesos'",
        instruction: "Use your numbers from earlier and 'pesos'.",
        referenceAnswer: "seis pesos"
      },
      {
        id: "structured_4_2",
        question: "How do you ask for the check/bill in Spanish politely?",
        instruction: "Write: 'The check, please'",
        referenceAnswer: "La cuenta, por favor"
      }
    ],
    listeningChallenge: {
      voiceMessageSpanish: "La cuenta cuesta cincuenta pesos en efectivo.",
      englishTranslation: "The bill costs fifty pesos in cash.",
      hint: "Remember that 'La cuenta' means the bill, 'cincuenta' is fifty, and 'efectivo' is cash."
    },
    speakingChallenge: {
      targetSpanish: "La cuenta, por favor",
      englishMeaning: "The bill, please",
      pronunciationPhonetic: "Lah cwen-tah, por fah-vor"
    }
  }
};
