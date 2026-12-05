import type { Files } from '@/components/lesson/try/web/checks';

/** Starting points for a new Code studio project. */
export type Template = { id: string; name: string; text: string; files: Files };

const BLANK_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello!</h1>
  <p>Start writing here.</p>

  <script src="script.js"></script>
</body>
</html>
`;

export const TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: 'Blank web page',
    text: 'An empty page with HTML, CSS and JavaScript files, ready for your own idea.',
    files: {
      'index.html': BLANK_HTML,
      'style.css': `body {
  font-family: Arial, sans-serif;
  margin: 0;
  padding: 24px;
  line-height: 1.6;
}
`,
      'script.js': `// Your JavaScript goes here.
console.log('The page is ready.');
`,
    },
  },
  {
    id: 'about',
    name: 'About me page',
    text: 'A one-page profile: who you are, your skills and how to reach you. Make it yours.',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>About me</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="card">
    <h1>Your Name</h1>
    <p class="role">Learner at Jua Institute</p>
    <p>Write two or three sentences about yourself: where you live, what you are learning and what you want to build.</p>

    <h2>My skills</h2>
    <ul>
      <li>Using a computer and the internet</li>
      <li>HTML and CSS</li>
      <li>Add another skill</li>
    </ul>

    <h2>Contact</h2>
    <p>Email: <a href="mailto:you@example.com">you@example.com</a></p>
  </main>
</body>
</html>
`,
      'style.css': `body {
  font-family: Arial, sans-serif;
  background: #fdf6ea;
  color: #17140f;
  margin: 0;
  padding: 24px;
}

.card {
  max-width: 560px;
  margin: 0 auto;
  background: white;
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

h1 {
  margin-bottom: 0;
}

.role {
  color: #b5762a;
  font-weight: bold;
  margin-top: 4px;
}

h2 {
  border-bottom: 2px solid #e8a93c;
  padding-bottom: 4px;
}
`,
    },
  },
  {
    id: 'shop',
    name: 'Shop price list',
    text: 'A small shop page with prices in shillings and a button that adds up a customer’s bill.',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Our shop</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Our shop</h1>
  <p>Choose how many of each item, then press the button.</p>

  <table>
    <tr><th>Item</th><th>Price (KSh)</th><th>How many</th></tr>
    <tr><td>Sugar, 1 kg</td><td>180</td><td><input type="number" min="0" value="0" data-price="180"></td></tr>
    <tr><td>Maize flour, 2 kg</td><td>210</td><td><input type="number" min="0" value="0" data-price="210"></td></tr>
    <tr><td>Cooking oil, 1 litre</td><td>350</td><td><input type="number" min="0" value="0" data-price="350"></td></tr>
  </table>

  <button id="total-button">Add up the bill</button>
  <p id="total">Total: KSh 0</p>

  <script src="script.js"></script>
</body>
</html>
`,
      'style.css': `body {
  font-family: Arial, sans-serif;
  padding: 24px;
  max-width: 600px;
}

table {
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 16px;
}

th,
td {
  border: 1px solid #ddd;
  padding: 8px;
  text-align: left;
}

th {
  background: #e8a93c;
}

input {
  width: 60px;
}

button {
  background: #17140f;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 10px 16px;
  font-size: 16px;
}

#total {
  font-size: 20px;
  font-weight: bold;
}
`,
      'script.js': `// Find the button and the place to show the total.
const button = document.querySelector('#total-button');
const totalText = document.querySelector('#total');

button.addEventListener('click', function () {
  let total = 0;
  // Each input knows its price (data-price) and how many the customer wants.
  for (const input of document.querySelectorAll('input')) {
    total = total + Number(input.dataset.price) * Number(input.value);
  }
  totalText.textContent = 'Total: KSh ' + total;
  console.log('Bill added up:', total);
});
`,
    },
  },
  {
    id: 'python',
    name: 'Python practice',
    text: 'Write Python, press Run, and see what your program prints, like print("Hello World").',
    files: {
      'main.py': `# Press Run to see what this program prints.
print("Hello World")

# A variable keeps a value.
name = "Amina"
print("Hello,", name)

# Python can do maths.
price = 120
count = 3
print("Total:", price * count, "shillings")

# A loop repeats.
for day in ["Monday", "Tuesday", "Wednesday"]:
    print("Learning on", day)
`,
    },
  },
  {
    id: 'python-input',
    name: 'Python: ask a question',
    text: 'A program that asks for your name and age with input(). Type your answers in the Input box, then Run.',
    files: {
      'main.py': `# input() reads one line from the Input box under the output.
# Type your name on the first line and your age on the second, then press Run.
name = input("What is your name? ")
age = int(input("How old are you? "))

print("Hello,", name)
if age >= 18:
    print("You are an adult.")
else:
    print("In", 18 - age, "years you will be 18.")
`,
    },
  },
  {
    id: 'js',
    name: 'JavaScript practice',
    text: 'Try JavaScript and see the answers in the console, under the editor.',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JavaScript practice</title>
</head>
<body>
  <p>Open the CONSOLE under the editor to see what your script prints.</p>
  <script src="script.js"></script>
</body>
</html>
`,
      'script.js': `// console.log shows a value in the console.
let name = 'Amina';
let age = 19;
console.log('Hello, ' + name);

// Change these numbers, then press Ctrl+S to run again.
let price = 120;
let count = 3;
console.log('Total:', price * count);

// An if decides what to do.
if (age >= 18) {
  console.log(name + ' is an adult.');
} else {
  console.log(name + ' is under 18.');
}

// A loop repeats.
for (let i = 1; i <= 5; i++) {
  console.log('Count:', i);
}
`,
    },
  },
];
