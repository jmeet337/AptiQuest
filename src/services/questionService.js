// Fetch questions dynamically from Open Trivia Database API (OpenTDB)
// Categories mapping approximation since OpenTDB categories don't perfectly map to Aptitude topics.
// To avoid rate limiting (1 request per 5 seconds), we fetch random questions and distribute them across requested topics.

// Shuffle an array using Fisher-Yates algorithm
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Helper to decode HTML entities returned by the OpenTDB API (e.g. &quot; -> ")
const decodeHTML = (html) => {
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
};

// Manage OpenTDB Session Token to guarantee fresh questions every time
const getSessionToken = async () => {
  try {
    let token = localStorage.getItem('opentdb_session_token');
    if (!token) {
      const res = await fetch('https://opentdb.com/api_token.php?command=request');
      const data = await res.json();
      if (data.response_code === 0) {
        token = data.token;
        localStorage.setItem('opentdb_session_token', token);
      }
    }
    return token;
  } catch (err) {
    console.error('Failed to get session token', err);
    return null;
  }
};

const resetSessionToken = async (token) => {
  try {
    await fetch(`https://opentdb.com/api_token.php?command=reset&token=${token}`);
  } catch (err) {
    console.error('Failed to reset session token', err);
  }
};

const MOCK_QUESTIONS_BANK = {
  'Quantitative': [
    { q: 'What is 15% of 80?', c: '12', i: ['10', '15', '18'] },
    { q: 'If a train travels 60 miles in 1.5 hours, what is its average speed?', c: '40 mph', i: ['45 mph', '50 mph', '60 mph'] },
    { q: 'What is the square root of 144?', c: '12', i: ['10', '14', '16'] },
    { q: 'Solve for x: 2x + 5 = 17', c: '6', i: ['5', '7', '8'] },
    { q: 'What is the probability of rolling a 4 on a standard six-sided die?', c: '1/6', i: ['1/3', '1/2', '1/4'] }
  ],
  'Mathematics': [
    { q: 'What is the value of Pi to two decimal places?', c: '3.14', i: ['3.12', '3.16', '3.18'] },
    { q: 'What is the area of a circle with radius 5? (use π=3.14)', c: '78.5', i: ['31.4', '15.7', '100'] }
  ],
  'Logical': [
    { q: 'Which number comes next in the sequence: 2, 6, 12, 20, 30, ...?', c: '42', i: ['40', '44', '48'] },
    { q: 'If all bloops are razzies and all razzies are lazzies, then are all bloops lazzies?', c: 'Yes', i: ['No', 'Maybe', 'Cannot be determined'] },
    { q: 'Find the odd one out: Apple, Banana, Carrot, Orange', c: 'Carrot', i: ['Apple', 'Banana', 'Orange'] },
    { q: 'Which number comes next: 1, 1, 2, 3, 5, 8, ...?', c: '13', i: ['11', '12', '14'] },
    { q: 'If A is taller than B, and B is taller than C, who is the shortest?', c: 'C', i: ['A', 'B', 'Cannot be determined'] }
  ],
  'Computers': [
    { q: 'Which of the following is a key feature of C++?', c: 'Manual memory management using pointers', i: ['Garbage collection by default', 'Interpreted execution', 'Dynamic typing'] },
    { q: 'What does HTTP stand for?', c: 'HyperText Transfer Protocol', i: ['HighText Transfer Protocol', 'HyperText Transmission Process', 'HyperLink Transfer Protocol'] },
    { q: 'Which data structure uses LIFO (Last In First Out)?', c: 'Stack', i: ['Queue', 'Linked List', 'Tree'] },
    { q: 'What is the primary function of an operating system?', c: 'To manage hardware and software resources', i: ['To compile code', 'To browse the internet', 'To protect from viruses'] },
    { q: 'Which language is primarily used for styling web pages?', c: 'CSS', i: ['HTML', 'JavaScript', 'Python'] }
  ],
  'Verbal': [
    { q: 'What is the closest synonym for the word "Benevolent"?', c: 'Kind-hearted', i: ['Cruel', 'Greedy', 'Apathetic'] },
    { q: 'Identify the correct spelling.', c: 'Accommodate', i: ['Accomodate', 'Acommodate', 'Acomodate'] },
    { q: 'What is the antonym of "Obscure"?', c: 'Clear', i: ['Hidden', 'Dark', 'Complicated'] },
    { q: 'Choose the word that best completes the sentence: The new policy was implemented to ___ the negative effects of the economic downturn.', c: 'Mitigate', i: ['Aggravate', 'Exacerbate', 'Promote'] },
    { q: 'What does the idiom "bite the bullet" mean?', c: 'To endure a painful experience', i: ['To chew on metal', 'To avoid a problem', 'To speak aggressively'] }
  ],
  'Technical': [
    { q: 'What does SQL stand for?', c: 'Structured Query Language', i: ['Simple Query Language', 'Standard Question Language', 'System Query Logic'] },
    { q: 'Which of the following is a NoSQL database?', c: 'MongoDB', i: ['PostgreSQL', 'MySQL', 'Oracle'] },
    { q: 'What is the purpose of Git?', c: 'Version control', i: ['Web hosting', 'Database management', 'Code compilation'] },
    { q: 'Which HTTP method is typically used to create a new resource?', c: 'POST', i: ['GET', 'PUT', 'DELETE'] },
    { q: 'What is a REST API?', c: 'An architectural style for web services', i: ['A programming language', 'A database engine', 'A web browser'] }
  ],
  'General Knowledge': [
    { q: 'What is the capital of France?', c: 'Paris', i: ['London', 'Berlin', 'Madrid'] },
    { q: 'Who wrote "Hamlet"?', c: 'William Shakespeare', i: ['Charles Dickens', 'Mark Twain', 'Jane Austen'] }
  ]
};

const generateMockQuestions = (count, topics) => {
  const selectedTopics = topics.length > 0 ? topics : ['Quantitative', 'Logical', 'Verbal', 'Technical'];
  const questions = [];
  
  // Track how many questions we've pulled from each bank to avoid repeats
  const topicIndices = {};
  selectedTopics.forEach(t => topicIndices[t] = 0);

  // Shuffle the banks once so the order is random but non-repeating
  const shuffledBanks = {};
  selectedTopics.forEach(t => {
    shuffledBanks[t] = shuffleArray(MOCK_QUESTIONS_BANK[t] || MOCK_QUESTIONS_BANK['Technical']);
  });

  for (let i = 0; i < count; i++) {
    const topic = selectedTopics[i % selectedTopics.length];
    const bank = shuffledBanks[topic];
    const currentIndex = topicIndices[topic];
    
    let qData;
    
    // If we haven't exhausted the bank, use a unique question from it
    if (currentIndex < bank.length) {
      qData = bank[currentIndex];
      topicIndices[topic]++;
    } else {
      // If bank is exhausted, generate a dynamic infinite question so it never repeats
      if (topic === 'Quantitative' || topic === 'Mathematics') {
        const a = Math.floor(Math.random() * 50) + 10 + i;
        const b = Math.floor(Math.random() * 10) + 2;
        const c = a * b;
        qData = { q: `What is ${a} multiplied by ${b}?`, c: c.toString(), i: [(c + a).toString(), (c - b).toString(), (c + 10).toString()] };
      } else if (topic === 'Logical') {
        const start = Math.floor(Math.random() * 10) + 1 + i;
        const step = Math.floor(Math.random() * 5) + 2;
        qData = { q: `Find the next number in the series: ${start}, ${start + step}, ${start + step * 2}, ${start + step * 3}, ...?`, c: (start + step * 4).toString(), i: [(start + step * 5).toString(), (start + step * 4 + 1).toString(), (start + step * 3 + step).toString()] };
      } else {
        // Fallback for verbal/technical - generate permutations
        const concepts = ['Data Structures', 'Algorithms', 'Networking', 'Databases', 'Operating Systems', 'Web Development', 'Cloud Computing', 'Machine Learning'];
        const concept = concepts[i % concepts.length];
        qData = {
          q: `Which of the following is a key concept in ${concept}? (ID: ${i})`,
          c: `Core principle of ${concept}`,
          i: [`An outdated concept`, `A hardware component`, `A UI design pattern`]
        };
      }
    }
    
    let questionText = qData.q;
    let correct = qData.c;
    let options = [qData.c, ...qData.i];
    
    questions.push({
      id: `mock-${topic}-${i}-${Date.now()}`,
      topic: topic,
      question: questionText,
      options: shuffleArray(options),
      correct_answer: correct
    });
  }
  
  return shuffleArray(questions);
};

/**
 * Fetch questions from OpenTDB API.
 * Distributes questions equally across all selected topics.
 * @param {number} count - Total number of questions (10, 20, 50, 100)
 * @param {string} difficulty - Difficulty level (easy, medium, hard)
 * @param {string[]} topics - Array of selected topics
 * @returns {Array} Array of standardized question objects
 */
export const fetchQuestions = async (count, difficulty, topics = ['Quantitative', 'Logical', 'Verbal', 'Technical'], targetExam = 'MCA') => {
  const selectedTopics = topics.length > 0 ? topics : ['Quantitative', 'Logical', 'Verbal', 'Technical'];
  
  // We use the mock bank exclusively to guarantee that every question 
  // strictly aligns with the selected domain/stream's specific topics.
  // The OpenTDB API is limited to general trivia and cannot accurately 
  // provide domain-specific aptitude questions (like Logical, Quantitative) 
  // without mislabeling them due to rate-limit constraints.
  
  return new Promise((resolve) => {
    // Simulate network delay for realistic UX
    setTimeout(() => {
      resolve(generateMockQuestions(count, selectedTopics));
    }, 800);
  });
};
