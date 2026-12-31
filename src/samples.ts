export const samples: [string, string, string[]][] = [
  [
    'Python Basics',
    'Programming',
    [
      'Which keyword defines a function in Python?|def|For example, def greet(): starts a function named greet.',
      'Which function counts items in a list?|len()|len([4, 9, 2]) returns 3.',
      'Which ordered collection is immutable in Python?|Tuple|A tuple cannot have its elements reassigned. A list can.',
      'Which structure stores key–value pairs?|Dictionary|For example, student = {"name": "Sam"}.',
      'Which keyword exits the nearest loop immediately?|break|Use continue to skip only the rest of the current iteration.',
      'Which function pairs each item with its index?|enumerate()|Try for i, item in enumerate(items):',
      'Which collection stores unique elements without a guaranteed order?|Set|Converting [2, 2, 5] to a set leaves two elements.',
      'Which keyword starts a block that catches an exception?|except|An except clause follows a try block.',
    ],
  ],
  [
    'SQL Essentials',
    'Databases',
    [
      'Which clause filters rows before grouping?|WHERE|Example — WHERE marks > 60',
      'Which clause filters groups?|HAVING|Example — HAVING COUNT(*) > 2',
      'Which join keeps only matching rows from both tables?|INNER JOIN|Rows without a match are left out.',
      'Which join keeps every row on the left and matches on the right?|LEFT JOIN|Unmatched right-side fields are NULL.',
      'Which clause sorts results?|ORDER BY|Add DESC for descending order.',
      'Which clause groups rows for aggregation?|GROUP BY|Group employees by department, then count them.',
    ],
  ],
  [
    'OOP Principles',
    'Programming',
    [
      'What is a blueprint for creating objects called?|Class|An Employee class describes employees.',
      'What is an instance of a class called?|Object|Two employees can have different names.',
      'How can a child class reuse behaviour from a parent?|Inheritance|Manager could extend Employee.',
      'What bundles methods with data and controls access to it?|Encapsulation|Use a method to validate changes to a private field.',
      'What lets the same method call behave differently for different objects?|Polymorphism|Each shape can implement its own area() method.',
      'What exposes essential operations while hiding implementation details?|Abstraction|You can call send() without knowing how a message travels.',
    ],
  ],
  [
    'Quantitative Aptitude',
    'Aptitude',
    [
      'What is 15% of 200?|30|Add 10% and 5% of 200.',
      'A bike covers 120 km in 3 hours. What is the average speed in km/h?|40|Divide distance by time.',
      'What is the mean of 8, 12 and 16?|12|Divide the sum by three.',
      'Two numbers in the ratio 2 to 3 add to 60. What is the smaller number?|24|Each part is 12. Take two parts.',
      'What is the simple interest on ₹500 at 5% for one year, in rupees?|25|Multiply 500 by 0.05.',
      'How many ways can three different books be ordered?|6|There are 3 × 2 × 1 arrangements.',
    ],
  ],
  [
    'General Knowledge',
    'World',
    [
      'Which planet is known as the Red Planet?|Mars|Iron oxides give it a rusty colour.',
      'Which ocean has the largest area?|Pacific Ocean|It spans the region between the Americas and Asia and Australia.',
      'What is the capital of Australia?|Canberra|It is in the Australian Capital Territory.',
      'Which continent contains the Sahara Desert?|Africa|The Sahara stretches across northern Africa.',
      'Which gas is most abundant in Earth’s atmosphere?|Nitrogen|It makes up about 78% of dry air.',
      'Which element has the chemical symbol Au?|Gold|It comes from the Latin word aurum.',
    ],
  ],
]
