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

const generateMockQuestions = (count, topics) => {
  const selectedTopics = topics.length > 0 ? topics : ['Quantitative', 'Logical', 'Verbal', 'Technical'];
  const questions = [];
  
  for (let i = 0; i < count; i++) {
    const topic = selectedTopics[i % selectedTopics.length];
    
    let questionText = `Which of the following is a key concept in ${topic}?`;
    let correct = `Core Principle of ${topic}`;
    let options = [correct, `Irrelevant point A`, `Irrelevant point B`, `Irrelevant point C`];
    
    if (topic === 'Quantitative' || topic === 'Mathematics') {
      const a = Math.floor(Math.random() * 50) + 10;
      const b = Math.floor(Math.random() * 50) + 10;
      questionText = `What is ${a} + ${b}?`;
      correct = (a + b).toString();
      options = [correct, (a + b + 10).toString(), (a + b - 5).toString(), (a + b + 2).toString()];
    } else if (topic === 'Logical') {
      const start = Math.floor(Math.random() * 10);
      questionText = `Which number comes next: ${start}, ${start+2}, ${start+4}, ${start+6}, ...?`;
      correct = (start+8).toString();
      options = [correct, (start+10).toString(), (start+9).toString(), (start+7).toString()];
    } else if (topic === 'Computers' || topic === 'Technical') {
      const langs = ['Python', 'JavaScript', 'Java', 'C++'];
      const lang = langs[Math.floor(Math.random() * langs.length)];
      questionText = `Which of the following is a feature of ${lang}?`;
      correct = `Programming language feature`;
      options = [correct, `Cooking ingredient`, `Musical instrument`, `Planet name`];
    }
    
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
export const fetchQuestions = async (count, difficulty, topics = ['Quantitative', 'Logical', 'Verbal', 'Technical'], targetExam = 'General Aptitude') => {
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
