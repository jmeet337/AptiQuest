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
  
  for (let i = 0; i < count; i++) {
    const topic = selectedTopics[i % selectedTopics.length];
    
    // Get bank for this topic, or fallback to Technical if not found
    const bank = MOCK_QUESTIONS_BANK[topic] || MOCK_QUESTIONS_BANK['Technical'];
    
    // Pick a question from the bank sequentially to avoid repeats if possible
    const qData = bank[i % bank.length];
    
    // In case count > bank.length, append a small differentiator so it's technically unique
    const differentiator = Math.floor(i / bank.length) > 0 ? ` (Variant ${Math.floor(i / bank.length) + 1})` : '';
    
    let questionText = qData.q + differentiator;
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
export const fetchQuestions = async (count, difficulty, topics = ['Quantitative', 'Logical', 'Verbal', 'Technical'], targetExam = 'Placement Aptitude') => {
  const selectedTopics = topics.length > 0 ? topics : ['Quantitative', 'Logical', 'Verbal', 'Technical'];
  
  try {
    // Map difficulty if provided, OpenTDB expects 'easy', 'medium', or 'hard'.
    let diffParam = '';
    const diffMap = {
      'beginner': 'easy',
      'easy': 'easy',
      'intermediate': 'medium',
      'moderate': 'medium',
      'medium': 'medium',
      'advanced': 'hard',
      'hard': 'hard'
    };
    
    if (difficulty && difficulty.toLowerCase() !== 'all') {
       const mappedDiff = diffMap[difficulty.toLowerCase()];
       if (mappedDiff) {
         diffParam = `&difficulty=${mappedDiff}`;
       }
    }

    let categoryParam = '';
    
    // Map individual topics to OpenTDB categories
    const topicCategoryMap = {
      'Quantitative': 19, // Mathematics
      'Mathematics': 19, // Mathematics
      'Logical': null, // Mixed/General
      'Verbal': 10, // Books
      'Technical': 18, // Computers
      'Computers': 18, // Computers
      'History': 23, // History
      'Geography': 22, // Geography
      'Politics': 24, // Politics
      'General Knowledge': 9, // General Knowledge
      'Current Affairs': 24, // Using Politics/News related as Current Affairs proxy
      'Science & Nature': 17, // Science & Nature
      'Physics': 17, // Science & Nature (closest)
      'Biology': 17 // Science & Nature (closest)
    };

    if (selectedTopics.length > 0) {
      // Get all valid API categories from the selected topics
      const validCategories = selectedTopics
        .map(topic => topicCategoryMap[topic])
        .filter(cat => cat !== null && cat !== undefined);
        
      if (validCategories.length > 0) {
        // OpenTDB only supports 1 category per request, so pick one randomly from the chosen topics
        const randomCategory = validCategories[Math.floor(Math.random() * validCategories.length)];
        categoryParam = `&category=${randomCategory}`;
      }
    }

    // Get Session token to ensure fresh, daily changing questions
    const token = await getSessionToken();
    const tokenParam = token ? `&token=${token}` : '';
    // Cache buster for daily uniqueness based on date if token fails
    const dateSeed = new Date().toISOString().split('T')[0];

    // OpenTDB maximum amount is 50. If count > 50, fetch 50 and we will generate mocks for the rest.
    const apiAmount = Math.min(count, 50);
    let url = `https://opentdb.com/api.php?amount=${apiAmount}&type=multiple${diffParam}${categoryParam}${tokenParam}&_seed=${dateSeed}`;

    // Fetch from OpenTDB API
    let response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API returned status: ${response.status}`);
    }

    let data = await response.json();
    
    // If token is exhausted (Code 4), reset it and retry
    if (data.response_code === 4 && token) {
      await resetSessionToken(token);
      response = await fetch(url);
      data = await response.json();
    }
    
    if (data.response_code !== 0) {
       // Rate limit or not enough questions for specific difficulty.
      if (data.response_code === 5) {
        console.warn("API rate limit hit. Retrying after 2 seconds...");
        await new Promise(resolve => setTimeout(resolve, 2000));
        const fallbackResponse = await fetch(url);
        const fallbackData = await fallbackResponse.json();
        if (fallbackData.response_code !== 0) throw new Error("Fallback fetch failed.");
        data.results = fallbackData.results;
      } else if (data.response_code === 1) {
        // Not enough questions. Try fetching fewer questions, but keep difficulty strict.
        console.warn("Not enough questions for criteria. Attempting to fetch a smaller amount...");
        const fallbackUrl = `https://opentdb.com/api.php?amount=${Math.min(apiAmount, 10)}&type=multiple${diffParam}${categoryParam}${tokenParam}&_seed=${dateSeed}`;
        const fallbackResponse = await fetch(fallbackUrl);
        const fallbackData = await fallbackResponse.json();
        if (fallbackData.response_code !== 0) throw new Error("Fallback fetch failed.");
        data.results = fallbackData.results;
      } else {
        throw new Error(`API returned response code: ${data.response_code}`);
      }
    }

    let apiQuestions = data.results || [];
    
    // Distribute the fetched API questions across the requested topics
    let allQuestions = apiQuestions.map((q, idx) => {
      const assignedTopic = selectedTopics[idx % selectedTopics.length];
      
      const options = [q.correct_answer, ...q.incorrect_answers].map(decodeHTML);
      const shuffledOptions = shuffleArray(options);

      return {
        id: `${assignedTopic}-${idx}-${Date.now()}`,
        topic: assignedTopic,
        question: decodeHTML(q.question),
        options: shuffledOptions,
        correct_answer: decodeHTML(q.correct_answer)
      };
    });

    // If we didn't get enough questions from the API (due to amount clamp or fallback), generate mocks to fill the gap
    if (allQuestions.length < count) {
      const needed = count - allQuestions.length;
      const mockQuestions = generateMockQuestions(needed, selectedTopics);
      allQuestions = [...allQuestions, ...mockQuestions];
    }

    // Shuffle the final list so topics appear in random order
    return shuffleArray(allQuestions);
  } catch (error) {
    console.error("Error fetching questions from API, falling back to mock data:", error);
    // Guarantee that we ALWAYS return the requested number of questions
    return generateMockQuestions(count, selectedTopics);
  }
};
