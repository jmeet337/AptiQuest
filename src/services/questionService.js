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

// ============================================================
// EXPANDED QUESTION BANK
// Each question has unique, diverse options so that no two
// questions share the same option pattern.
// ============================================================

const MOCK_QUESTIONS_BANK = {
  'Quantitative': [
    { q: 'What is 15% of 80?', c: '12', i: ['8', '15.5', '20'] },
    { q: 'If a train travels 60 miles in 1.5 hours, what is its average speed?', c: '40 mph', i: ['36 mph', '45 mph', '50 mph'] },
    { q: 'What is the square root of 144?', c: '12', i: ['11', '13', '14.4'] },
    { q: 'Solve for x: 2x + 5 = 17', c: '6', i: ['4', '5.5', '7'] },
    { q: 'What is the probability of rolling a 4 on a standard six-sided die?', c: '1/6', i: ['1/4', '1/3', '2/6'] },
    { q: 'A shopkeeper marks up an item by 25% and then offers a 10% discount. What is the effective profit percentage?', c: '12.5%', i: ['15%', '10%', '17.5%'] },
    { q: 'If the ratio of boys to girls in a class is 3:5, and there are 40 students total, how many boys are there?', c: '15', i: ['12', '18', '20'] },
    { q: 'A car covers the first half of a journey at 40 km/h and the second half at 60 km/h. What is the average speed for the entire journey?', c: '48 km/h', i: ['50 km/h', '45 km/h', '52 km/h'] },
    { q: 'What is the compound interest on ₹10,000 at 10% per annum for 2 years?', c: '₹2,100', i: ['₹2,000', '₹2,200', '₹1,900'] },
    { q: 'If a pipe can fill a tank in 6 hours and another can empty it in 8 hours, how long will it take to fill the tank when both are open?', c: '24 hours', i: ['12 hours', '14 hours', '48 hours'] },
    { q: 'A man walks at 5 km/h for 6 hours and then at 4 km/h for 5 hours. What is the total distance covered?', c: '50 km', i: ['45 km', '55 km', '48 km'] },
    { q: 'What is 3/8 expressed as a percentage?', c: '37.5%', i: ['33.3%', '38%', '35%'] },
    { q: 'If the perimeter of a square is 48 cm, what is the area of the square?', c: '144 cm²', i: ['96 cm²', '192 cm²', '128 cm²'] },
    { q: 'A number when divided by 5 gives a remainder of 3. What is the remainder when the square of that number is divided by 5?', c: '4', i: ['1', '3', '2'] },
    { q: 'If 6 workers can complete a task in 12 days, how many days will 9 workers take to finish the same task?', c: '8 days', i: ['6 days', '10 days', '7 days'] },
    { q: 'Two numbers are in the ratio 4:7. If their sum is 77, what is the larger number?', c: '49', i: ['44', '56', '28'] },
    { q: 'What is the LCM of 12, 18, and 24?', c: '72', i: ['36', '48', '96'] },
    { q: 'If the selling price of 10 articles equals the cost price of 12 articles, what is the profit percentage?', c: '20%', i: ['12%', '16.67%', '25%'] },
    { q: 'A boat travels 24 km upstream in 6 hours and 24 km downstream in 4 hours. What is the speed of the stream?', c: '1 km/h', i: ['2 km/h', '0.5 km/h', '1.5 km/h'] },
    { q: 'What is the value of 0.3 × 0.03 × 0.003?', c: '0.0000027', i: ['0.000027', '0.00027', '0.027'] },
  ],
  'Mathematics': [
    { q: 'What is the value of Pi to two decimal places?', c: '3.14', i: ['3.12', '3.16', '3.41'] },
    { q: 'What is the area of a circle with radius 5? (use π=3.14)', c: '78.5', i: ['31.4', '157', '62.8'] },
    { q: 'What is the derivative of x³ with respect to x?', c: '3x²', i: ['x²', '2x³', '3x'] },
    { q: 'What is the integral of 2x dx?', c: 'x² + C', i: ['2x² + C', 'x + C', '2 + C'] },
    { q: 'In a right triangle with legs 3 and 4, what is the hypotenuse?', c: '5', i: ['6', '7', '4.5'] },
    { q: 'What is the sum of interior angles of a hexagon?', c: '720°', i: ['540°', '900°', '1080°'] },
    { q: 'What is the value of sin(90°)?', c: '1', i: ['0', '0.5', '√2/2'] },
    { q: 'What is the determinant of the 2x2 matrix [[3,1],[2,4]]?', c: '10', i: ['14', '8', '5'] },
    { q: 'If log₁₀(100) = x, what is x?', c: '2', i: ['10', '1', '100'] },
    { q: 'What is the slope of the line y = 3x - 7?', c: '3', i: ['-7', '-3', '7'] },
    { q: 'What is 7! (7 factorial)?', c: '5040', i: ['720', '40320', '2520'] },
    { q: 'How many diagonals does a regular pentagon have?', c: '5', i: ['7', '10', '3'] },
    { q: 'What is the volume of a cube with side length 4 cm?', c: '64 cm³', i: ['48 cm³', '96 cm³', '16 cm³'] },
    { q: 'What is the nth term formula of an arithmetic progression?', c: 'a + (n-1)d', i: ['a × rⁿ', 'a + nd', 'n(a+d)/2'] },
    { q: 'If a matrix A is 3×2 and matrix B is 2×5, what is the size of AB?', c: '3×5', i: ['2×3', '5×2', '3×2'] },
  ],
  'Logical': [
    { q: 'Which number comes next in the sequence: 2, 6, 12, 20, 30, ...?', c: '42', i: ['36', '38', '44'] },
    { q: 'If all bloops are razzies and all razzies are lazzies, then are all bloops lazzies?', c: 'Yes', i: ['No', 'Maybe', 'Cannot be determined'] },
    { q: 'Find the odd one out: Apple, Banana, Carrot, Orange', c: 'Carrot', i: ['Apple', 'Banana', 'Orange'] },
    { q: 'Which number comes next: 1, 1, 2, 3, 5, 8, ...?', c: '13', i: ['10', '11', '15'] },
    { q: 'If A is taller than B, and B is taller than C, who is the shortest?', c: 'C', i: ['A', 'B', 'Cannot be determined'] },
    { q: 'If CLOUD is coded as DMPVE, how is STORM coded?', c: 'TUSQN', i: ['TUPSN', 'SUQPN', 'UTSQN'] },
    { q: 'Complete the analogy: Doctor is to Hospital as Teacher is to ___', c: 'School', i: ['Classroom', 'Library', 'Office'] },
    { q: 'A clock shows 3:15. What is the angle between the hour and minute hands?', c: '7.5°', i: ['0°', '15°', '90°'] },
    { q: 'If you rearrange the letters "CIFAIPC", what common word do you get?', c: 'PACIFIC', i: ['CAPITAL', 'FICTION', 'TYPICAL'] },
    { q: 'How many triangles are in a figure made of a triangle divided into 4 smaller triangles?', c: '5', i: ['4', '6', '8'] },
    { q: 'If the day before yesterday was Thursday, what day is it today?', c: 'Saturday', i: ['Friday', 'Sunday', 'Monday'] },
    { q: 'In a row of people, Rajesh is 12th from the left and 8th from the right. How many people are in the row?', c: '19', i: ['18', '20', '21'] },
    { q: 'Find the missing number: 3, 9, 27, 81, ___', c: '243', i: ['162', '108', '324'] },
    { q: 'Statement: Some cats are dogs. All dogs are birds. Conclusion: Some cats are birds.', c: 'The conclusion follows', i: ['The conclusion does not follow', 'Data is insufficient', 'Both conclusions are wrong'] },
    { q: 'If MOUSE is written as PRXVH, how is CHAIR written?', c: 'FKDLU', i: ['FKDLS', 'EJCKT', 'GLDMV'] },
    { q: 'A father is 4 times as old as his son. In 20 years, he will be twice as old. How old is the son now?', c: '10 years', i: ['8 years', '12 years', '15 years'] },
    { q: 'Which word does NOT belong: Tulip, Rose, Sparrow, Lily?', c: 'Sparrow', i: ['Tulip', 'Rose', 'Lily'] },
    { q: 'Pointing to a photograph, a man says "She is the daughter of my grandmother\'s only son." How is the girl related to the man?', c: 'Sister', i: ['Daughter', 'Cousin', 'Niece'] },
    { q: 'What comes next: Z, X, V, T, R, ___?', c: 'P', i: ['Q', 'O', 'S'] },
    { q: 'If 5 + 3 = 28, 9 + 1 = 810, and 8 + 6 = 214, what is 7 + 3?', c: '410', i: ['310', '73', '103'] },
  ],
  'Computers': [
    { q: 'Which of the following is a key feature of C++?', c: 'Manual memory management using pointers', i: ['Garbage collection by default', 'Interpreted execution', 'No support for classes'] },
    { q: 'What does HTTP stand for?', c: 'HyperText Transfer Protocol', i: ['High Throughput Transfer Protocol', 'HyperText Transmission Process', 'Hyper Terminal Transfer Program'] },
    { q: 'Which data structure uses LIFO (Last In First Out)?', c: 'Stack', i: ['Queue', 'Hash Table', 'Binary Heap'] },
    { q: 'What is the primary function of an operating system?', c: 'To manage hardware and software resources', i: ['To compile source code', 'To encrypt network traffic', 'To render web pages'] },
    { q: 'Which language is primarily used for styling web pages?', c: 'CSS', i: ['HTML', 'SQL', 'Ruby'] },
    { q: 'What does RAM stand for?', c: 'Random Access Memory', i: ['Read Access Module', 'Rapid Application Memory', 'Runtime Allocation Manager'] },
    { q: 'Which sorting algorithm has the best average-case time complexity?', c: 'Merge Sort — O(n log n)', i: ['Bubble Sort — O(n²)', 'Selection Sort — O(n²)', 'Insertion Sort — O(n²)'] },
    { q: 'What is the full form of CPU?', c: 'Central Processing Unit', i: ['Computer Processing Utility', 'Central Program Uploader', 'Core Processing Unit'] },
    { q: 'Which layer of the OSI model handles routing?', c: 'Network Layer', i: ['Data Link Layer', 'Transport Layer', 'Session Layer'] },
    { q: 'What does DNS resolve?', c: 'Domain names to IP addresses', i: ['IP addresses to MAC addresses', 'Port numbers to protocols', 'Hostnames to email servers'] },
    { q: 'In binary, what is the decimal value of 1101?', c: '13', i: ['11', '14', '15'] },
    { q: 'Which of the following is NOT a programming paradigm?', c: 'Transactional programming', i: ['Object-oriented programming', 'Functional programming', 'Procedural programming'] },
    { q: 'What is the default port number for HTTPS?', c: '443', i: ['80', '8080', '21'] },
    { q: 'Which type of memory is non-volatile?', c: 'ROM', i: ['RAM', 'Cache', 'Register'] },
    { q: 'What is a deadlock in operating systems?', c: 'A situation where processes wait indefinitely for resources held by each other', i: ['A type of memory leak', 'A CPU scheduling error', 'A file system corruption issue'] },
    { q: 'What is the primary purpose of an index in a database?', c: 'To speed up data retrieval operations', i: ['To enforce data integrity', 'To compress stored data', 'To encrypt sensitive columns'] },
    { q: 'Which protocol is used for sending emails?', c: 'SMTP', i: ['FTP', 'HTTP', 'SNMP'] },
    { q: 'What is the time complexity of binary search?', c: 'O(log n)', i: ['O(n)', 'O(n²)', 'O(1)'] },
    { q: 'What does the "virtual" keyword do in C++?', c: 'Enables runtime polymorphism', i: ['Allocates memory on the heap', 'Declares a constant variable', 'Restricts access to derived classes'] },
    { q: 'Which of the following is an example of a compiled language?', c: 'C', i: ['Python', 'JavaScript', 'Ruby'] },
  ],
  'Verbal': [
    { q: 'What is the closest synonym for the word "Benevolent"?', c: 'Kind-hearted', i: ['Malicious', 'Indifferent', 'Selfish'] },
    { q: 'Identify the correct spelling.', c: 'Accommodate', i: ['Accomodate', 'Acommodate', 'Acomodate'] },
    { q: 'What is the antonym of "Obscure"?', c: 'Clear', i: ['Hidden', 'Murky', 'Vague'] },
    { q: 'Choose the word that best completes the sentence: The new policy was implemented to ___ the negative effects of the economic downturn.', c: 'Mitigate', i: ['Amplify', 'Exacerbate', 'Perpetuate'] },
    { q: 'What does the idiom "bite the bullet" mean?', c: 'To endure a painful experience', i: ['To act recklessly', 'To remain silent', 'To accept blame unfairly'] },
    { q: 'Choose the correct sentence:', c: 'She and I went to the store.', i: ['Me and her went to the store.', 'Her and I went to the store.', 'She and me went to the store.'] },
    { q: 'What is the meaning of "ubiquitous"?', c: 'Found everywhere', i: ['Extremely rare', 'Very dangerous', 'Highly intelligent'] },
    { q: 'Identify the figure of speech: "The wind howled through the night."', c: 'Personification', i: ['Simile', 'Hyperbole', 'Alliteration'] },
    { q: 'What is the plural of "criterion"?', c: 'Criteria', i: ['Criterions', 'Criterias', 'Criterian'] },
    { q: 'Choose the synonym for "Ephemeral":', c: 'Transient', i: ['Eternal', 'Significant', 'Substantial'] },
    { q: 'What does "juxtapose" mean?', c: 'To place side by side for comparison', i: ['To separate into parts', 'To arrange in order', 'To remove from context'] },
    { q: 'Identify the error: "Neither the students nor the teacher were present."', c: '"were" should be "was"', i: ['No error', '"nor" should be "or"', '"the" is unnecessary'] },
    { q: 'What is the antonym of "Prolific"?', c: 'Unproductive', i: ['Creative', 'Abundant', 'Fertile'] },
    { q: 'What type of word is "quickly"?', c: 'Adverb', i: ['Adjective', 'Verb', 'Noun'] },
    { q: 'Complete the analogy: Pen is to Writer as Brush is to ___', c: 'Painter', i: ['Canvas', 'Color', 'Museum'] },
    { q: 'What is the meaning of the prefix "anti-"?', c: 'Against', i: ['Before', 'After', 'Beyond'] },
    { q: 'Which sentence uses the correct form of "there/their/they\'re"?', c: 'They\'re going to their house over there.', i: ['Their going to they\'re house over there.', 'There going to their house over they\'re.', 'They\'re going to there house over their.'] },
    { q: 'What does "pragmatic" mean?', c: 'Dealing with things practically', i: ['Extremely emotional', 'Overly dramatic', 'Theoretically focused'] },
    { q: 'Choose the word that is most nearly opposite in meaning to "Verbose":', c: 'Concise', i: ['Wordy', 'Eloquent', 'Detailed'] },
    { q: 'Which sentence is grammatically correct?', c: 'The data suggest a positive trend.', i: ['The data suggests a positive trend.', 'The datas suggest a positive trend.', 'The datum suggest a positive trend.'] },
  ],
  'Technical': [
    { q: 'What does SQL stand for?', c: 'Structured Query Language', i: ['Sequential Query Logic', 'Standard Question Language', 'System Query Layer'] },
    { q: 'Which of the following is a NoSQL database?', c: 'MongoDB', i: ['PostgreSQL', 'MySQL', 'SQLite'] },
    { q: 'What is the purpose of Git?', c: 'Version control', i: ['Web hosting', 'Continuous integration', 'Code compilation'] },
    { q: 'Which HTTP method is typically used to create a new resource?', c: 'POST', i: ['GET', 'PATCH', 'HEAD'] },
    { q: 'What is a REST API?', c: 'An architectural style for web services', i: ['A testing framework', 'A database engine', 'A deployment tool'] },
    { q: 'What does the "D" in SOLID principles stand for?', c: 'Dependency Inversion Principle', i: ['Data Abstraction Principle', 'Dynamic Binding Principle', 'Design Pattern Principle'] },
    { q: 'Which of the following is a container orchestration platform?', c: 'Kubernetes', i: ['Jenkins', 'Ansible', 'Terraform'] },
    { q: 'What is the purpose of a load balancer?', c: 'To distribute network traffic across multiple servers', i: ['To encrypt data in transit', 'To compile code faster', 'To manage database schemas'] },
    { q: 'What does CI/CD stand for?', c: 'Continuous Integration / Continuous Delivery', i: ['Code Inspection / Code Deployment', 'Central Integration / Central Distribution', 'Compiled Integration / Compiled Delivery'] },
    { q: 'Which design pattern ensures a class has only one instance?', c: 'Singleton', i: ['Factory', 'Observer', 'Adapter'] },
    { q: 'What is Docker primarily used for?', c: 'Containerization of applications', i: ['Version control', 'Cloud storage', 'Network monitoring'] },
    { q: 'Which of these is an Infrastructure as Code (IaC) tool?', c: 'Terraform', i: ['React', 'Flask', 'Express'] },
    { q: 'What is the purpose of a firewall?', c: 'To monitor and control incoming and outgoing network traffic', i: ['To speed up internet connections', 'To host web applications', 'To compress network packets'] },
    { q: 'What is the difference between SQL JOIN types? An INNER JOIN returns:', c: 'Only rows with matching values in both tables', i: ['All rows from both tables', 'All rows from the left table only', 'Only unmatched rows'] },
    { q: 'What does the acronym API stand for?', c: 'Application Programming Interface', i: ['Advanced Protocol Integration', 'Automated Process Instruction', 'Application Process Indicator'] },
    { q: 'Which HTTP status code indicates "Not Found"?', c: '404', i: ['403', '500', '302'] },
    { q: 'What is the primary advantage of microservices architecture?', c: 'Independent deployment and scaling of services', i: ['Simpler codebase management', 'Lower network overhead', 'Reduced need for testing'] },
    { q: 'What is a JWT used for?', c: 'Securely transmitting information as a JSON object', i: ['Compressing API responses', 'Formatting database queries', 'Encrypting file systems'] },
    { q: 'Which cloud service model provides virtual machines?', c: 'IaaS (Infrastructure as a Service)', i: ['SaaS (Software as a Service)', 'PaaS (Platform as a Service)', 'FaaS (Function as a Service)'] },
    { q: 'What is the purpose of an ORM (Object-Relational Mapping)?', c: 'To map database tables to programming language objects', i: ['To optimize SQL query execution', 'To encrypt database connections', 'To monitor database performance'] },
  ],
  'General Knowledge': [
    { q: 'What is the capital of France?', c: 'Paris', i: ['Lyon', 'Marseille', 'Bordeaux'] },
    { q: 'Who wrote "Hamlet"?', c: 'William Shakespeare', i: ['Christopher Marlowe', 'Ben Jonson', 'John Milton'] },
    { q: 'Which planet is known as the Red Planet?', c: 'Mars', i: ['Jupiter', 'Venus', 'Saturn'] },
    { q: 'What is the largest ocean on Earth?', c: 'Pacific Ocean', i: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'] },
    { q: 'Who painted the Mona Lisa?', c: 'Leonardo da Vinci', i: ['Michelangelo', 'Raphael', 'Donatello'] },
    { q: 'What is the chemical symbol for Gold?', c: 'Au', i: ['Ag', 'Fe', 'Go'] },
    { q: 'In which year did World War II end?', c: '1945', i: ['1943', '1944', '1946'] },
    { q: 'What is the smallest prime number?', c: '2', i: ['1', '3', '0'] },
    { q: 'Which organ in the human body produces insulin?', c: 'Pancreas', i: ['Liver', 'Kidney', 'Spleen'] },
    { q: 'What is the currency of Japan?', c: 'Yen', i: ['Won', 'Yuan', 'Ringgit'] },
    { q: 'Who developed the theory of relativity?', c: 'Albert Einstein', i: ['Isaac Newton', 'Niels Bohr', 'Max Planck'] },
    { q: 'What is the boiling point of water at sea level in Celsius?', c: '100°C', i: ['90°C', '110°C', '120°C'] },
    { q: 'Which country has the longest coastline in the world?', c: 'Canada', i: ['Indonesia', 'Russia', 'Australia'] },
    { q: 'What is the hardest natural substance?', c: 'Diamond', i: ['Quartz', 'Sapphire', 'Topaz'] },
    { q: 'Who is known as the Father of Computers?', c: 'Charles Babbage', i: ['Alan Turing', 'John von Neumann', 'Ada Lovelace'] },
  ],
};

// ============================================================
// DYNAMIC QUESTION GENERATORS
// When the static bank is exhausted, these generators create
// new questions with randomized, non-repetitive distractors.
// ============================================================

// Helper: Pick N random unique elements from an array
const pickRandom = (arr, n) => {
  const shuffled = shuffleArray(arr);
  return shuffled.slice(0, n);
};

// Helper: Generate plausible wrong answers for a numeric answer
const generateNumericDistractors = (correct, seed) => {
  const strategies = [
    // Strategy 1: Small offsets
    () => {
      const offsets = shuffleArray([-3, -2, -1, 1, 2, 3, 4, 5]);
      return offsets.slice(0, 3).map(o => correct + o).filter(v => v > 0 && v !== correct);
    },
    // Strategy 2: Percentage-based offsets
    () => {
      const percents = shuffleArray([0.8, 0.9, 1.1, 1.2, 1.25, 0.75, 1.5, 0.5]);
      return percents.slice(0, 3).map(p => Math.round(correct * p)).filter(v => v > 0 && v !== correct);
    },
    // Strategy 3: Common mistake patterns
    () => {
      const mistakes = [
        correct + 10,
        correct - 10,
        correct * 2,
        Math.floor(correct / 2),
        correct + Math.floor(correct * 0.15),
        correct - Math.floor(correct * 0.15),
      ].filter(v => v > 0 && v !== correct);
      return shuffleArray(mistakes).slice(0, 3);
    },
  ];

  const strategy = strategies[seed % strategies.length];
  let distractors = strategy();
  
  // Ensure we have exactly 3 unique distractors
  const unique = [...new Set(distractors)].filter(d => d !== correct);
  while (unique.length < 3) {
    unique.push(correct + unique.length + Math.floor(Math.random() * 5) + 1);
  }
  return unique.slice(0, 3).map(String);
};

const generateDynamicQuestion = (topic, index) => {
  if (topic === 'Quantitative' || topic === 'Mathematics') {
    const templates = [
      () => {
        const a = 10 + ((index * 7 + 3) % 40);
        const b = 2 + ((index * 3 + 1) % 9);
        const c = a * b;
        return { q: `What is ${a} × ${b}?`, c: c.toString(), i: generateNumericDistractors(c, index) };
      },
      () => {
        const p = 10 + ((index * 11 + 5) % 40);
        const whole = 100 + ((index * 13 + 7) % 400);
        const answer = (p / 100) * whole;
        return { q: `What is ${p}% of ${whole}?`, c: answer.toString(), i: generateNumericDistractors(answer, index + 1) };
      },
      () => {
        const a = 20 + ((index * 9 + 2) % 80);
        const b = 3 + ((index * 5 + 1) % 7);
        const sum = a + b;
        return { q: `If the sum of two numbers is ${sum} and one number is ${a}, what is the other number?`, c: b.toString(), i: generateNumericDistractors(b, index + 2) };
      },
      () => {
        const base = 2 + ((index * 4 + 3) % 10);
        const height = 3 + ((index * 6 + 1) % 12);
        const area = (base * height) / 2;
        return { q: `What is the area of a triangle with base ${base} cm and height ${height} cm?`, c: `${area} cm²`, i: [`${base * height} cm²`, `${area + base} cm²`, `${Math.round(area * 1.5)} cm²`] };
      },
      () => {
        const speed = 30 + ((index * 8 + 5) % 60);
        const time = 2 + ((index * 3 + 2) % 5);
        const distance = speed * time;
        return { q: `A vehicle travels at ${speed} km/h for ${time} hours. What distance does it cover?`, c: `${distance} km`, i: [`${distance + speed} km`, `${distance - time * 5} km`, `${Math.round(distance * 0.8)} km`] };
      },
    ];
    return templates[index % templates.length]();
  }

  if (topic === 'Logical') {
    const templates = [
      () => {
        const start = 2 + ((index * 5 + 3) % 15);
        const step = 3 + ((index * 7 + 1) % 8);
        const seq = [start, start + step, start + step * 2, start + step * 3];
        const answer = start + step * 4;
        return { q: `Find the next number: ${seq.join(', ')}, ___?`, c: answer.toString(), i: generateNumericDistractors(answer, index + 3) };
      },
      () => {
        const start = 1 + ((index * 3 + 2) % 5);
        const ratio = 2 + ((index * 2 + 1) % 3);
        const seq = [start, start * ratio, start * ratio * ratio];
        const answer = start * Math.pow(ratio, 3);
        return { q: `What comes next in the geometric sequence: ${seq.join(', ')}, ___?`, c: answer.toString(), i: generateNumericDistractors(answer, index + 4) };
      },
      () => {
        const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const dayIdx = (index * 3 + 2) % 7;
        const answer = daysOfWeek[(dayIdx + 3) % 7];
        const wrongDays = daysOfWeek.filter(d => d !== answer);
        const wrongs = pickRandom(wrongDays, 3);
        return { q: `If today is ${daysOfWeek[dayIdx]}, what day will it be 3 days from now?`, c: answer, i: wrongs };
      },
      () => {
        const items = [
          { set: ['Knife', 'Fork', 'Spoon', 'Hammer'], odd: 'Hammer' },
          { set: ['Dog', 'Cat', 'Eagle', 'Rabbit'], odd: 'Eagle' },
          { set: ['Mars', 'Venus', 'Moon', 'Jupiter'], odd: 'Moon' },
          { set: ['Violin', 'Guitar', 'Flute', 'Drums'], odd: 'Drums' },
          { set: ['Sedan', 'Coupe', 'Motorcycle', 'Hatchback'], odd: 'Motorcycle' },
        ];
        const item = items[index % items.length];
        return { q: `Find the odd one out: ${shuffleArray(item.set).join(', ')}`, c: item.odd, i: item.set.filter(x => x !== item.odd) };
      },
    ];
    return templates[index % templates.length]();
  }

  if (topic === 'Verbal') {
    const templates = [
      {
        q: 'Choose the synonym for "Eloquent":',
        c: 'Articulate',
        i: ['Clumsy', 'Inaudible', 'Monotonous'],
      },
      {
        q: 'What is the antonym of "Frugal"?',
        c: 'Extravagant',
        i: ['Thrifty', 'Economical', 'Modest'],
      },
      {
        q: 'What does "ambiguous" mean?',
        c: 'Open to more than one interpretation',
        i: ['Clearly defined', 'Universally accepted', 'Scientifically proven'],
      },
      {
        q: 'Choose the correctly punctuated sentence:',
        c: "It's a beautiful day, isn't it?",
        i: ["Its a beautiful day, isnt it?", "Its' a beautiful day, isn't it?", "It's a beautiful day isn't it."],
      },
      {
        q: 'What type of figure of speech is "as brave as a lion"?',
        c: 'Simile',
        i: ['Metaphor', 'Onomatopoeia', 'Irony'],
      },
    ];
    return templates[index % templates.length];
  }

  if (topic === 'Computers' || topic === 'Technical') {
    const templates = [
      {
        q: 'What is the purpose of a cache in computer systems?',
        c: 'To store frequently accessed data for faster retrieval',
        i: ['To permanently store all program data', 'To handle network packet routing', 'To manage user authentication'],
      },
      {
        q: 'Which protocol is used for secure web browsing?',
        c: 'HTTPS',
        i: ['FTP', 'TELNET', 'IMAP'],
      },
      {
        q: 'What is polymorphism in OOP?',
        c: 'The ability of objects to take on multiple forms',
        i: ['A method for encrypting data', 'A technique for database normalization', 'A way to compress files'],
      },
      {
        q: 'What is the output of 5 + "5" in JavaScript?',
        c: '"55"',
        i: ['10', '55', 'Error'],
      },
      {
        q: 'Which data structure would you use for a breadth-first search?',
        c: 'Queue',
        i: ['Stack', 'Linked List', 'Binary Tree'],
      },
      {
        q: 'What is the difference between TCP and UDP?',
        c: 'TCP is connection-oriented; UDP is connectionless',
        i: ['TCP is faster; UDP is slower', 'TCP uses less bandwidth; UDP uses more', 'TCP is for emails; UDP is for web browsing'],
      },
      {
        q: 'What is normalization in databases?',
        c: 'Organizing data to reduce redundancy',
        i: ['Encrypting sensitive records', 'Compressing table sizes', 'Indexing primary keys'],
      },
    ];
    return templates[index % templates.length];
  }

  // Fallback for General Knowledge and other topics
  const fallbackTemplates = [
    {
      q: 'Which gas makes up the majority of Earth\'s atmosphere?',
      c: 'Nitrogen',
      i: ['Oxygen', 'Carbon Dioxide', 'Argon'],
    },
    {
      q: 'What is the speed of light approximately?',
      c: '3 × 10⁸ m/s',
      i: ['3 × 10⁶ m/s', '3 × 10¹⁰ m/s', '3 × 10⁵ m/s'],
    },
    {
      q: 'Which vitamin is produced when the skin is exposed to sunlight?',
      c: 'Vitamin D',
      i: ['Vitamin A', 'Vitamin B12', 'Vitamin C'],
    },
    {
      q: 'What is the capital of Australia?',
      c: 'Canberra',
      i: ['Sydney', 'Melbourne', 'Brisbane'],
    },
    {
      q: 'Who discovered penicillin?',
      c: 'Alexander Fleming',
      i: ['Louis Pasteur', 'Robert Koch', 'Edward Jenner'],
    },
  ];
  return fallbackTemplates[index % fallbackTemplates.length];
};

const generateMockQuestions = (count, topics) => {
  const selectedTopics = topics.length > 0 ? topics : ['Quantitative', 'Logical', 'Verbal', 'Technical'];
  const questions = [];
  
  // Track how many questions we've pulled from each bank to avoid repeats
  const topicIndices = {};
  selectedTopics.forEach(t => topicIndices[t] = 0);

  // Track how many dynamic questions we've generated per topic (for varied templates)
  const dynamicCounters = {};
  selectedTopics.forEach(t => dynamicCounters[t] = 0);

  // Shuffle the banks once so the order is random but non-repeating
  const shuffledBanks = {};
  selectedTopics.forEach(t => {
    shuffledBanks[t] = shuffleArray(MOCK_QUESTIONS_BANK[t] || MOCK_QUESTIONS_BANK['Technical']);
  });

  // Track used question texts to avoid duplicates
  const usedQuestions = new Set();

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
      // Generate dynamic question with a unique seed
      const dynIndex = dynamicCounters[topic];
      dynamicCounters[topic]++;
      qData = generateDynamicQuestion(topic, dynIndex + currentIndex + i);
    }

    // Skip exact duplicate questions
    if (usedQuestions.has(qData.q)) {
      // Force a new dynamic question with a shifted seed
      qData = generateDynamicQuestion(topic, i * 7 + dynamicCounters[topic] * 3 + 100);
      dynamicCounters[topic]++;
    }
    usedQuestions.add(qData.q);
    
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
