/* Revision notes, read by revise.html.

   Each section is a short run of notes on one idea, and a unit (units.js)
   is a list of section ids. Units that teach the same thing share sections
   rather than keeping two copies that drift apart: 7.4 and 8.4 Web Design,
   and 8.5 and 9.5 Modelling Data, were taught from the same organiser.

   A note is { t: title, h: html }. The html uses a handful of classes that
   revise.html styles: rn-eg (a worked example), rn-tip (a hint), rn-out
   (what some HTML looks like in a browser), rn-table, and <pre> for code.
   Each unit's knowledge organiser is the one page version of its notes, so
   everything on the organiser is somewhere in here, said at more length. */
(function(){
const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
/* Code is written plainly below and escaped here, so a note can show HTML
   tags without every < being spelled &lt; by hand. */
const code = (s, lang) => '<pre class="rn-code' + (lang ? " " + lang : "") + '">' + esc(s.replace(/^\n/, "")) + '</pre>';
/* An example of HTML: the code, then what a browser draws from it. */
const show = (s) => code(s) + '<div class="rn-out"><span class="rn-out-label">In the browser</span>' + s + '</div>';
const table = (head, rows) => '<table class="rn-table">' + (head ? '<thead><tr>' + head.map(h => '<th>' + h + '</th>').join("") + '</tr></thead>' : "") +
  '<tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join("") + '</tr>').join("") + '</tbody></table>';
const pic = (src, alt, caption) => '<figure class="rn-fig"><img src="' + src + '" alt="' + alt + '" loading="lazy">' + (caption ? '<figcaption>' + caption + '</figcaption>' : "") + '</figure>';
const c = (s) => '<code>' + esc(s) + '</code>';

window.REVISE_NOTES = {

/* ---------------- Web design ---------------- */
"html-basics": { title: "HTML Basics", notes: [
  { t: "What is HTML?", h:
    `<p><b>HTML</b> stands for <b>Hypertext Markup Language</b>. It is the language every web page is written in. A browser such as Chrome or Edge reads the HTML and draws the page.</p>
     <p>Web pages are saved with the file extension ${c(".html")}, for example ${c("index.html")}.</p>` },
  { t: "Tags", h:
    `<p>HTML is made of <b>tags</b>. Tags are the building blocks of a web page, and every tag is wrapped in angle brackets ${c("< >")}.</p>
     <p>Most tags come in pairs: an <b>opening tag</b> and a <b>closing tag</b>. The closing tag has a forward slash in it.</p>
     ${show("<h1>My Holiday</h1>")}
     ${table(["Part", "What it is"], [[c("<h1>"), "Opening tag: the heading starts here"], ["My Holiday", "The content the visitor sees"], [c("</h1>"), "Closing tag: the heading ends here"]])}
     <div class="rn-tip">Forget the closing tag and everything after it carries on being a heading.</div>` },
  { t: "Nesting", h:
    `<p>Tags can go inside other tags. This is called <b>nesting</b>. Close them in the opposite order to the one you opened them in, like boxes inside boxes.</p>
     ${show("<p>This is <b><i>bold and italic</i></b> text.</p>")}` }
]},

"html-structure": { title: "Structure of a Page", notes: [
  { t: "The four main tags", h:
    `<p>Every web page has the same skeleton.</p>
     ${code(`
<html>
  <head>
    <title>My Holiday</title>
  </head>
  <body>
    <h1>My Holiday</h1>
    <p>We went to the beach.</p>
  </body>
</html>`)}
     ${table(["Tag", "What it does"], [
       [c("<html>"), "The container for all the other tags"],
       [c("<head>"), "Holds <b>metadata</b>: information about the page that is not shown on it"],
       [c("<title>"), "Inside the head. The words shown on the browser tab"],
       [c("<body>"), "Holds all the content that is shown on the page"]])}` },
  { t: "Indenting", h:
    `<p>Each tag that sits inside another is pushed in with spaces. This is called <b>indenting</b>. The browser does not need it, but it shows at a glance which tags are inside which, and makes a missing closing tag much easier to spot.</p>` },
  { t: "Metadata", h:
    `<p><b>Metadata</b> is data that describes other data. In a web page it lives in the ${c("<head>")}: the title, who wrote the page, and what it is about. Search engines read it to know what the page holds.</p>` }
]},

"html-text": { title: "Headings, Paragraphs and Formatting", notes: [
  { t: "Headings", h:
    `<p>There are six sizes of heading. ${c("<h1>")} is the largest and ${c("<h6>")} is the smallest. Use ${c("<h1>")} for the main title of the page.</p>
     ${show("<h1>Heading 1</h1><h3>Heading 3</h3><h6>Heading 6</h6>")}` },
  { t: "Paragraphs and lines", h:
    `<p>${c("<p>")} makes a <b>paragraph</b>. Each paragraph starts on a new line with a gap above it.</p>
     <p>${c("<hr>")} draws a <b>horizontal rule</b>, a line across the page. It has no closing tag.</p>
     ${show("<p>First paragraph.</p><hr><p>Second paragraph.</p>")}` },
  { t: "Bold and italic", h:
    `${table(["Tag", "Does", "Example"], [[c("<b>"), "Bold", "<b>bold</b>"], [c("<i>"), "Italic", "<i>italic</i>"]])}
     ${show("<p>Remember to <b>save</b> your work <i>often</i>.</p>")}` }
]},

"html-images": { title: "Images", notes: [
  { t: "The img tag", h:
    `<p>Images are added with the ${c("<img>")} tag. It has <b>no closing tag</b>.</p>
     ${code(`<img src="beach.jpg" width="50%">`)}
     ${table(["Attribute", "What it sets"], [[c("src"), "The <b>source</b>: the address or file name of the image"], [c("width"), "How wide it is. Often a percentage of the page, such as 100%"]])}` },
  { t: "Attributes", h:
    `<p>An <b>attribute</b> is extra information written inside an opening tag. It is always ${c(`name="value"`)}, with the value in quotation marks.</p>
     <div class="rn-tip">If an image does not appear, check the file name in ${c("src")} is spelled exactly right, including .jpg or .png.</div>` }
]},

"html-links": { title: "Links", notes: [
  { t: "The a tag", h:
    `<p><b>Hyperlink</b> is another word for a link. Links are added with the ${c("<a>")} tag. Hyperlinks are how web pages are joined together.</p>
     ${show(`<a href="https://www.bbc.co.uk">BBC News</a>`)}
     ${table(["Attribute", "What it does"], [[c("href"), "The destination: the address the link goes to, in quotation marks"], [c(`target="_blank"`), "Opens the link in a new tab"]])}` },
  { t: "Links on their own line", h:
    `<p>${c("<a>")} does not start a new line, so two links sit side by side. Put each one in a ${c("<p>")}, or separate them with ${c("<hr>")}.</p>
     ${show(`<p><a href="home.html">Home</a></p><p><a href="games.html">Games</a></p>`)}` }
]},

"html-multipage": { title: "Multi-page Websites", notes: [
  { t: "Linking your own pages", h:
    `<p>A website is lots of pages linked together. To link to another page on the same website, put its file name in the ${c("href")}.</p>
     ${code(`<a href="menu.html">Café Menu</a>`)}
     <p>A row of links to every page is usually put in a ${c("<nav>")} tag, short for <b>navigation</b>, at the top of each page.</p>
     ${code(`
<nav>
  <a href="index.html">Home</a>
  <a href="menu.html">Menu</a>
  <a href="contact.html">Contact</a>
</nav>`)}` }
]},

"html-lists": { title: "Lists", notes: [
  { t: "Two kinds of list", h:
    `${table(["Tag", "Kind of list", "Shows"], [[c("<ul>"), "Unordered", "Bullet points"], [c("<ol>"), "Ordered", "Numbers"]])}
     <p>Every item in either kind of list goes in its own ${c("<li>")} tag, short for <b>list item</b>.</p>` },
  { t: "Examples", h:
    `<div class="rn-two">${show("<ul><li>Bread</li><li>Milk</li><li>Eggs</li></ul>")}${show("<ol><li>Open Notepad</li><li>Type the code</li><li>Save as .html</li></ol>")}</div>` }
]},

"html-styling": { title: "Styling", notes: [
  { t: "The style attribute", h:
    `<p>The ${c("style")} attribute can be added to almost any tag to change how it looks.</p>
     ${show(`<h1 style="color:blue;">Hello</h1>`)}
     <p>Give more than one style by separating them with semicolons.</p>
     ${show(`<p style="color:white; background-color:purple; text-align:center;">Welcome</p>`)}` },
  { t: "Styling properties", h:
    table(["Property", "What it changes", "Example"], [
      [c("color"), "The text colour", c("color:red;")],
      [c("background-color"), "The colour behind", c("background-color:yellow;")],
      [c("font-size"), "The size of the text", c("font-size:30px;")],
      [c("font-family"), "The font", c("font-family:Arial;")],
      [c("text-align"), "Left, center or right", c("text-align:center;")],
      [c("font-style"), "Another way to make text italic", c("font-style:italic;")],
      [c("font-weight"), "Bold, with more control than &lt;b&gt;", c("font-weight:bold;")]]) +
    `<div class="rn-tip">Styling uses American spelling: ${c("color")} and ${c("center")}. ${c("colour")} does nothing.</div>` }
]},

"css-rules": { title: "CSS", notes: [
  { t: "CSS rules", h:
    `<p><b>CSS</b> rules style a whole page at once instead of one tag at a time. They are written in a ${c("<style>")} tag in the head.</p>
     ${code(`
<style>
  h1 { color: navy; text-align: center; }
  p  { font-family: Arial; }
</style>`)}
     <p>Every rule has the same shape: ${c("selector { property: value; }")}. The selector says which tags the rule is for.</p>` },
  { t: "Styling one element with an id", h:
    `<p>Give a tag an ${c("id")} and a rule can style just that one, using a ${c("#")}.</p>
     ${code(`
<p id="offer">Half price today!</p>

<style>
  #offer { color: red; font-weight: bold; }
</style>`)}` }
]},

"javascript": { title: "JavaScript", notes: [
  { t: "What JavaScript does", h:
    `<p><b>JavaScript</b> is a programming language that makes web pages <b>interactive</b>: things happen when the visitor clicks or types.</p>
     <p>JavaScript goes in a ${c("<script>")} tag, placed at the bottom of the ${c("<body>")} so the page has loaded before it runs.</p>` },
  { t: "Variables, objects and functions", h:
    table(["Idea", "What it is", "Example"], [
      ["Variable", "Stores and labels one piece of data", c(`let score = 0;`)],
      ["Object", "Stores and labels a collection of variables", c(`let pet = { name: "Rex", age: 3 };`)],
      ["Function", "A block of code that does one job when it is called", c(`function hello() { ... }`)]]) },
  { t: "Buttons", h:
    `<p>${c("<button>")} makes something to click. Its ${c("onclick")} attribute says which function to run. JavaScript finds a tag on the page by its ${c("id")}.</p>
     ${code(`
<p id="msg">Press the button</p>
<button onclick="hello()">Click me</button>

<script>
  function hello() {
    document.getElementById("msg").innerHTML = "Hello!";
  }
</script>`)}` }
]},

/* ---------------- Spreadsheets ---------------- */
"ss-basics": { title: "What is a Spreadsheet?", notes: [
  { t: "Spreadsheets", h:
    `<p>A <b>spreadsheet</b> is a computer program, such as Microsoft Excel or Google Sheets, used for storing data, running calculations and <b>modelling</b> data (trying out "what if?").</p>
     <p>It is a grid of <b>columns</b>, labelled with letters (A, B, C...), and <b>rows</b>, labelled with numbers (1, 2, 3...).</p>` },
  { t: "Parts of a spreadsheet", h:
    `<table class="rn-sheet"><tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr>
      <tr><th>1</th><td><b>Item</b></td><td><b>Price</b></td><td><b>Qty</b></td><td><b>Total</b></td></tr>
      <tr><th>2</th><td>Pen</td><td>£0.50</td><td class="hl">4</td><td>£2.00</td></tr>
      <tr><th>3</th><td>Ruler</td><td>£1.20</td><td>2</td><td>£2.40</td></tr></table>
     ${table(["Word", "Meaning", "In the picture"], [
       ["Cell", "The box where a column and a row meet. Data is stored in cells", "Each box"],
       ["Active cell", "The cell that is selected, with an outline round it", "C2"],
       ["Cell reference", "A cell's address: column letter, then row number", c("C2")],
       ["Cell range", "A group of cells, named by the first and last cell", c("B2:B3")]])}` },
  { t: "The fill handle", h:
    `<p>The <b>fill handle</b> is the small square at the <b>bottom right</b> of the active cell. Drag it to copy a cell into the cells next to it, or to carry on a series such as 1, 2, 3 or Mon, Tue, Wed.</p>` }
]},

"ss-data": { title: "Data and Data Types", notes: [
  { t: "Data and information", h:
    `${table(["", "Meaning", "Example"], [["<b>Data</b>", "Raw facts and figures with no context", c("12, 15, 9")], ["<b>Information</b>", "Data that has been given context and meaning", "Sam scored 12 out of 15"]])}` },
  { t: "The seven data types", h:
    table(["Data type", "Stores", "Example"], [
      ["String (text)", "Letters, numbers and symbols", c(`"Hello 123!"`)],
      ["Integer", "Whole numbers only", c("314, -11")],
      ["Real / Float", "Decimal numbers", c("12.1")],
      ["Currency", "Money, with its symbol", c("£2.56")],
      ["Boolean", "Only two possible values", "True/False, Yes/No, On/Off"],
      ["Date/Time", "A date or a time", c("27/04/2026")],
      ["Character", "One letter or symbol", c("F, !")]]) }
]},

"ss-formulas": { title: "Formulas", notes: [
  { t: "Writing a formula", h:
    `<p>A <b>formula</b> is a calculation done on data in the spreadsheet. Every formula starts with an <b>equals sign</b> ${c("=")}.</p>
     ${table(["Operator", "Does"], [[c("+"), "Add"], [c("-"), "Subtract"], [c("*"), "Multiply"], [c("/"), "Divide"]])}
     <div class="rn-eg"><b>Example</b>: in D2, ${c("=B2*C2")} works out the total for pens: £0.50 × 4 = £2.00.</div>
     <p>Use cell references rather than typing the numbers in. Then when the data changes, the answer updates by itself.</p>` },
  { t: "Absolute cell references", h:
    `<p>When a formula is copied with the fill handle, its cell references move along with it. That is usually what you want.</p>
     <p>A <b>dollar sign</b> ${c("$")} stops a reference moving. This is an <b>absolute cell reference</b>.</p>
     <div class="rn-eg">VAT is in cell F1. ${c("=D2*$F$1")} copied down becomes ${c("=D3*$F$1")}, ${c("=D4*$F$1")}... Every row still uses F1.</div>` }
]},

"ss-functions": { title: "Functions", notes: [
  { t: "What a function is", h:
    `<p>A <b>function</b> is a ready-made formula for a common calculation. It starts with ${c("=")}, then the function's name, then the cells it works on in brackets.</p>
     ${code("=SUM(B2:B9)")}` },
  { t: "The basic four", h:
    table(["Function", "Gives", "Example"], [
      [c("SUM"), "All the values added together", c("=SUM(B2:B9)")],
      [c("AVERAGE"), "The average (mean)", c("=AVERAGE(B2:B9)")],
      [c("MAX"), "The largest value", c("=MAX(B2:B9)")],
      [c("MIN"), "The smallest value", c("=MIN(B2:B9)")]]) +
    `<div class="rn-eg">Marks 4, 7 and 10 in B2:B4. SUM gives 21, AVERAGE 7, MAX 10, MIN 4.</div>` }
]},

"ss-if-count": { title: "IF and COUNT", notes: [
  { t: "IF", h:
    `<p>${c("IF")} checks a condition and gives one result if it is TRUE and another if it is FALSE.</p>
     ${code(`=IF(B2>=50, "Pass", "Fail")`)}
     ${table(["Part", "Here"], [["The condition", c("B2>=50")], ["If TRUE", c(`"Pass"`)], ["If FALSE", c(`"Fail"`)]])}` },
  { t: "The COUNT family", h:
    table(["Function", "Counts"], [
      [c("COUNT"), "Only cells that contain numbers"],
      [c("COUNTA"), "Cells that contain anything (not blank)"],
      [c("COUNTIF"), "Only cells that meet a condition, e.g. " + c(`=COUNTIF(C2:C30,"Yes")`)]]) }
]},

"ss-and-or": { title: "AND, OR and REPT", notes: [
  { t: "AND and OR inside IF", h:
    table(["Function", "TRUE when", "Example"], [
      [c("AND"), "<b>Every</b> condition is true", c(`=IF(AND(B2>=50,C2="Yes"),"Merit","")`)],
      [c("OR"), "<b>At least one</b> condition is true", c(`=IF(OR(B2>90,C2>90),"Star","")`)]]) },
  { t: "REPT", h:
    `<p>${c("REPT")} repeats text a number of times. It is handy for a quick bar chart inside a cell.</p>
     ${code(`=REPT("★", B2)`)}<div class="rn-eg">If B2 holds 4, the cell shows ★★★★.</div>` }
]},

"ss-vlookup": { title: "VLOOKUP and Sorting", notes: [
  { t: "VLOOKUP", h:
    `<p>${c("VLOOKUP")} finds a value in the <b>first column</b> of a table and gives back a value from another column on the same row.</p>
     ${code("=VLOOKUP(lookup_value, range, column_number)")}
     <table class="rn-sheet"><tr><th></th><th>A</th><th>B</th><th>C</th></tr><tr><th>1</th><td>Code</td><td>Item</td><td>Price</td></tr><tr><th>2</th><td>101</td><td>Pen</td><td>£0.50</td></tr><tr><th>3</th><td>102</td><td>Ruler</td><td>£1.20</td></tr></table>
     <div class="rn-eg">${c("=VLOOKUP(102, A2:C3, 3)")} looks for 102 in column A and gives the 3rd column: <b>£1.20</b>.</div>
     <div class="rn-tip">The data must be sorted by its first column for VLOOKUP to work properly.</div>` },
  { t: "Sorting", h:
    table(["Order", "Letters", "Numbers"], [["Ascending", "A to Z", "0 to 9, smallest first"], ["Descending", "Z to A", "9 to 0, largest first"]]) }
]},

"ss-validation-charts": { title: "Validation, Formatting and Charts", notes: [
  { t: "Data validation", h:
    `<p><b>Data validation</b> controls what can be typed into a cell. It cuts down mistakes and keeps the data consistent. A common kind is a <b>drop-down list</b>. In Excel it is on the <b>Data</b> tab.</p>
     <div class="rn-tip">Validation checks data is <b>appropriate</b> (sensible). It cannot check it is correct: a typed age of 13 passes even if the person is 12.</div>` },
  { t: "Conditional formatting", h:
    `<p><b>Formatting</b> changes how a cell looks. <b>Conditional formatting</b> changes it automatically depending on the value inside, for example turning a cell red when stock drops below 10.</p>` },
  { t: "Charts and graphs", h:
    `<p>Charts show data visually, so patterns are easy to see.</p>
     ${table(["Chart", "Best for"], [["Pie chart", "The parts that make up a whole"], ["Bar chart", "Comparing groups"], ["Line graph", "How something changes over time"], ["Scatter graph", "Whether two things are linked"]])}` }
]},

/* ---------------- Artificial intelligence ---------------- */
"ai-what": { title: "What is AI?", notes: [
  { t: "Artificial intelligence", h:
    `<p><b>Artificial Intelligence (AI)</b> lets a computer seem as if it thinks or acts like a human. The final goal of AI research is a computer that can think entirely like a human.</p>
     <p>AI is already all around us: voice assistants, film recommendations, face unlock on a phone, and spam filters.</p>` },
  { t: "History and the Turing Test", h:
    `<p>AI as a field began in the <b>1950s</b>. <b>Alan Turing</b> designed a test for it, now called <b>The Turing Test</b>.</p>
     <ol><li>A human <b>interrogator</b> asks questions to two hidden participants: a computer and a human.</li><li>They read both sets of answers.</li><li>If the interrogator cannot tell which is the computer, it is said to have artificial intelligence.</li></ol>` }
]},

"ai-models": { title: "AI Models and Machine Learning", notes: [
  { t: "Models", h:
    `<p>An AI program is called a <b>model</b>, sometimes a <b>neural network</b>. A model is developed by giving it massive amounts of data so it can recognise patterns. This is called <b>training</b> the model.</p>
     <p>A <b>classification</b> model sorts data into groups, or classes: is this a photo of a dog or a cat?</p>` },
  { t: "Machine learning", h:
    `<p><b>Machine learning</b> is the kind of AI that learns from data, or from a rewards system, rather than following rules a person wrote down for every case.</p>` },
  { t: "Generative AI", h:
    `<p><b>Generative AI</b> models are trained to create new images, music, video and writing.</p>
     <p>It is controversial: people worry it could replace human creativity, and it can be biased.</p>` }
]},

"ai-training": { title: "Data, Training and Bias", notes: [
  { t: "Training and testing data", h:
    `${table(["Word", "Meaning"], [["Dataset", "All the data used to make a model"], ["Training data", "Most of the dataset: the model learns from it"], ["Testing data", "The rest: used afterwards to check how accurate the model is"]])}
     <div class="rn-eg">A model is shown 9,000 labelled photos of cats and dogs to learn from, then tested on 1,000 it has never seen. If it gets 950 right, it is 95% accurate.</div>` },
  { t: "Bias", h:
    `<p><b>Bias</b> is when a model's output unfairly favours some things over others.</p>
     ${table(["Kind", "Caused by"], [["Data bias", "Inaccurate or unbalanced data used in training"], ["Societal bias", "Training data that reflects unfairness in society, such as stereotypes"]])}` }
]},

"ai-pros-cons": { title: "Advantages and Disadvantages", notes: [
  { t: "Weighing it up", h:
    table(["Advantages", "Disadvantages"], [
      ["Quick and efficient, especially at repetitive tasks", "Can be biased or wrong if trained on bad data"],
      ["Always available, needs no breaks", "Not truly intelligent: it follows patterns"],
      ["Personalises things, like Netflix recommendations", "Needs massive amounts of data to be accurate"],
      ["Useful in healthcare, education, transport and games", "Expected to replace around 300 million jobs by 2030"]]) }
]},

"ai-responsible": { title: "Using AI Responsibly", notes: [
  { t: "The FAST Track Principles", h:
    `<p>AI is a tool, and it must be used responsibly. The Alan Turing Institute's <b>FAST Track Principles</b> say what that means.</p>
     ${table(["", "Principle", "Means"], [
       ["<b>F</b>", "Fair", "Treats everyone equally, whatever their race, gender or background"],
       ["<b>A</b>", "Accountable", "Its makers take responsibility and can explain what went wrong"],
       ["<b>S</b>", "Sustainable", "Safe and reliable for a long time, harming no one and not the environment"],
       ["<b>T</b>", "Transparent", "Open about how it makes decisions, so people can trust it and spot mistakes"]])}` }
]},

/* ---------------- Python ---------------- */
"py-basics": { title: "Python Basics", notes: [
  { t: "print and input", h:
    `<p>${c("print()")} shows something on the screen. ${c("input()")} asks a question and waits for the user to type an answer.</p>
     ${code(`print("Hello, world!")\nname = input("Your name? ")\nprint("Hello", name)`, "py")}
     <div class="rn-out rn-term"><span class="rn-out-label">Output</span>Hello, world!<br>Your name? <u>Ava</u><br>Hello Ava</div>
     <ul><li>Text always goes inside quote marks.</li><li>A comma in ${c("print()")} joins things with a space.</li></ul>` }
]},

"py-variables": { title: "Variables", notes: [
  { t: "Storing values", h:
    `<p>A <b>variable</b> is a box with a name that stores a value. One ${c("=")} puts a value into it.</p>
     ${code(`score = 0\nanswer1 = input("Answer: ")\nscore = score + 1`, "py")}
     <p>${c("score = score + 1")} takes what is in the box, adds one and puts it back. This keeps a running total.</p>
     <div class="rn-tip">Use clear names with no spaces, like ${c("high_score")}. ${c("x2")} tells nobody anything.</div>` },
  { t: "Text and numbers", h:
    `<p>${c("input()")} always gives back <b>text</b>, even when a number is typed. ${c("int()")} turns it into a whole number so you can do maths with it.</p>
     ${code(`age = int(input("How old are you? "))\nprint(age + 1)`, "py")}
     ${table(["Code", "Gives", "Why"], [[c("3 + 4"), "7", "Two numbers are added"], [c(`"3" + "4"`), "34", "Two pieces of text are joined"]])}` },
  { t: "Mathematical operators", h:
    table(["Operator", "Does"], [[c("+"), "Add"], [c("-"), "Subtract"], [c("*"), "Multiply"], [c("/"), "Divide"]]) }
]},

"py-constructs": { title: "Programming Constructs", notes: [
  { t: "Sequence, selection and iteration", h:
    `<p>Every program is built from three <b>constructs</b>.</p>
     ${table(["Construct", "Means", "In Python"], [["Sequence", "Lines run in order, one after another", "Every program"], ["Selection", "Making a choice", c("if, elif, else")], ["Iteration", "Repeating", c("while, for")]])}` }
]},

"py-selection": { title: "Selection: if, elif and else", notes: [
  { t: "Making a choice", h:
    code(`answer1 = input("Your answer: ")\nif answer1 == "B":\n    print("Correct!")\nelif answer1 == "A":\n    print("So close! It was B.")\nelse:\n    print("Not this time, it was B.")`, "py") +
    `<ul><li>Every ${c("if")}, ${c("elif")} and ${c("else")} line ends with a colon ${c(":")}</li>
     <li>The lines that belong to it are <b>indented</b>, usually 4 spaces.</li>
     <li>Only one part runs. ${c("else")} catches everything else.</li></ul>` },
  { t: "= and ==", h:
    `${table(["", "Means", "Example"], [[c("="), "Store a value", c("score = 10")], [c("=="), "Are these equal? (a question)", c(`if score == 10:`)]])}` }
]},

"py-comparing": { title: "Comparing Values", notes: [
  { t: "Comparison operators", h:
    `<p>Used in ${c("if")}, ${c("elif")} and ${c("while")} lines.</p>` +
    table(["Operator", "Means", "Example that is True"], [
      [c("=="), "is equal to", c("5 == 5")], [c("!="), "is not equal to", c("5 != 3")],
      [c(">"), "is greater than", c("7 > 2")], [c("<"), "is less than", c("2 < 7")],
      [c(">="), "is greater than or equal to", c("5 >= 5")], [c("<="), "is less than or equal to", c("4 <= 5")]]) }
]},

"py-while": { title: "Iteration: while loops", notes: [
  { t: "Repeating while something is true", h:
    `<p>A ${c("while")} loop repeats the lines indented under it for as long as its condition is true.</p>
     ${code(`answer = input("What is 5 + 5? ")\nwhile answer != "10":\n    print("Not quite, try again!")\n    answer = input("What is 5 + 5? ")\nprint("Correct!")`, "py")}
     <div class="rn-tip">Something inside the loop must change, or it never stops.</div>
     ${pic("images/python/while-loop-password.svg", "A while loop that keeps asking for a password")}` },
  { t: "Counting down", h:
    `${code(`x = 5\nwhile x > 0:\n    print(x)\n    x -= 1`, "py")}
     <p>This prints 5 4 3 2 1. ${c("x -= 1")} is a short way of writing ${c("x = x - 1")}.</p>
     <p>To play a game again: ${c(`while play == "yes":`)}</p>` }
]},

"py-for": { title: "Iteration: for loops", notes: [
  { t: "Repeating a set number of times", h:
    `<p>A ${c("for")} loop repeats a set number of times. ${c("range()")} says how many.</p>
     ${code(`for i in range(3):\n    print(i)`, "py")}
     <div class="rn-out rn-term"><span class="rn-out-label">Output</span>0<br>1<br>2</div>
     <p>${c("range(3)")} gives 0, 1 and 2: it starts at 0 and stops <b>before</b> 3. ${c("range(1, 4)")} gives 1, 2 and 3.</p>
     ${pic("images/python/for-loop-total.svg", "A for loop adding up a total")}` },
  { t: "for or while?", h:
    table(["Loop", "Use when", "Example"], [[c("for"), "You know how many times", "Print the 7 times table"], [c("while"), "It depends on what happens", "Keep asking until the password is right"]]) }
]},

"py-functions": { title: "Functions", notes: [
  { t: "Making your own command", h:
    `<p>A <b>function</b> is a named block of code you can run whenever you need it. ${c("def")} makes one.</p>
     ${code(`def greet(name):\n    print("Hi", name)\n\ngreet("Sam")\ngreet("Ali")`, "py")}
     <p>The value in the brackets is passed in as an <b>argument</b>. Each time it is called, ${c("name")} holds a different one.</p>
     <div class="rn-tip">${c("def")}, the name, brackets and a colon: ${c("def greet():")}</div>` }
]},

"py-errors": { title: "Syntax Errors", notes: [
  { t: "Breaking the rules", h:
    `<p>A <b>syntax error</b> breaks the rules of Python, so the program will not run. The error message says which line the problem is on.</p>
     ${table(["Mistake", "Wrong", "Right"], [
       ["Missing colon", c(`if score > 3`), c(`if score > 3:`)],
       ["= instead of ==", c(`if name = "Sam":`), c(`if name == "Sam":`)],
       ["Missing quote mark", c(`print("Hello)`), c(`print("Hello")`)],
       ["Missing bracket", c(`print("Hello"`), c(`print("Hello")`)],
       ["Not indented", c(`if x > 1:\nprint(x)`), c(`if x > 1:\n    print(x)`)],
       ["Capital letter", c(`Print("Hi")`), c(`print("Hi")`)]])}
     ${pic("images/python/syntax-error-colon.svg", "A syntax error caused by a missing colon")}` }
]},

/* ---------------- Digital graphics ---------------- */
"ps-layers": { title: "Collage and Layers", notes: [
  { t: "Layers", h:
    `<p>A <b>collage</b> is lots of cut-out pictures arranged on one background. Every picture goes on its own <b>layer</b>, so it can be moved, resized or hidden without touching the others.</p>
     <p>Layers are like sheets of see-through plastic stacked up. A layer higher in the list sits <b>in front</b> of the ones below.</p>
     ${pic("images/photoshop/layers-shapes.svg", "The Layers panel with layers stacked in order")}` },
  { t: "Resizing", h:
    `<ol><li>Click the picture's layer.</li><li>Press ${c("Ctrl + T")} (Free Transform).</li><li>Hold <b>Shift</b> while dragging a corner, to keep its shape.</li><li>Press <b>Enter</b>.</li></ol>` },
  { t: "Opacity", h:
    `<p><b>Opacity</b> is how see-through a layer is. Lower it to make a picture <b>translucent</b>, so what is behind shows through.</p>` }
]},

"ps-selection": { title: "Selection Tools", notes: [
  { t: "Choosing the right tool", h:
    table(["Tool", "Best for"], [
      ["Quick Selection", "Painting over a person on a busy background"],
      ["Magic Wand", "One click picks all of one plain colour"],
      ["Polygonal Lasso", "Straight edges: click from corner to corner"],
      ["Elliptical Marquee", "An oval or a circle"]]) +
    `<div class="rn-tip">Hold <b>Alt</b> to take an area away from a selection. ${c("Ctrl + D")} deselects.</div>
     ${pic("images/photoshop/toolbar.png", "The Photoshop toolbar")}` },
  { t: "Tidy up with the Eraser", h:
    `<p>A cut-out often keeps a little of its old background round the edge. Zoom in and rub it away with the <b>Eraser</b> (${c("E")}).</p>
     <p>Change the brush size with ${c("[")} (smaller) and ${c("]")} (bigger).</p>
     <div class="rn-tip">Click the right layer first, or you rub out the wrong picture.</div>` }
]},

"ps-text": { title: "Text Effects", notes: [
  { t: "Clipping masks", h:
    `<p>A <b>clipping mask</b> shows a picture only where the layer under it has something on it. Use it to fill a word with a picture.</p>
     <ol><li>Type a big, chunky word.</li><li>Put the picture's layer just above it.</li><li>Right click the picture's layer.</li><li>Choose <b>Create Clipping Mask</b>.</li></ol>
     <p>Move the picture and a different part shows through the letters.</p>
     ${pic("images/photoshop/layers-clipping.svg", "A picture clipped to a text layer")}` },
  { t: "Layer styles", h:
    `<p>A <b>Stroke</b> draws an outline round every letter so the word stands out. Right click the text layer, then <b>Blending Options</b>.</p>
     <p>Other layer styles: <b>Bevel &amp; Emboss</b> and <b>Drop Shadow</b>.</p>
     ${pic("images/photoshop/layer-styles.svg", "Layer styles in Blending Options")}` }
]},

"ps-effects": { title: "Enhancing Effects", notes: [
  { t: "Four effects", h:
    table(["Effect", "How"], [
      ["<b>Desaturate</b>: take the colour out", "Image, Adjustments, Desaturate"],
      ["<b>Colour pop</b>: one thing in colour, the rest grey", "Copy the layer, desaturate the copy, erase the copy where the colour should show"],
      ["<b>Blur the background</b>", "Select what stays sharp, Select Inverse, then Filter, Blur, Gaussian Blur"],
      ["<b>Lomo</b>: dark soft edges pull your eye in", "New layer, select an oval, Select Inverse, fill black, then blur"]]) +
    pic("images/photoshop/layers-colour-pop.svg", "The layers for a colour pop effect") },
  { t: "Head swaps", h:
    `<p>The <b>Clone Stamp</b> (${c("S")}) paints with a copy of another part of a picture.</p>
     <ol><li>Hold <b>Alt</b> and click the face to copy from.</li><li>Let go, then paint it on.</li></ol>
     <div class="rn-tip">It looks real when both faces point the same way, in similar light, at a similar size.</div>` }
]},

"ps-images": { title: "Bitmap and Vector", notes: [
  { t: "Two kinds of image", h:
    table(["", "Bitmap", "Vector"], [
      ["Made of", "Tiny squares called <b>pixels</b>", "Shapes, lines and maths"],
      ["When resized", "<b>Loses quality</b> and goes blocky", "Stays sharp"],
      ["Good for", "Photos", "Logos and icons"]]) +
    pic("images/photoshop/star-vector-bitmap.svg", "A vector star and a bitmap star enlarged") }
]},

"ps-keys": { title: "Keys to Know", notes: [
  { t: "Shortcuts", h:
    table(["Keys", "Does"], [
      [c("Ctrl + N"), "New file"], [c("Ctrl + T"), "Resize (Free Transform)"], [c("Ctrl + D"), "Deselect"], [c("Ctrl + Alt + Z"), "Undo"],
      [c("W"), "Selection tools"], [c("E"), "Eraser"], [c("[ ]"), "Brush size"], [c("S"), "Clone Stamp"], [c("T"), "Type tool"],
      [c("Ctrl + Alt + G"), "Clipping mask"], [c("Ctrl + Shift + N"), "New layer"], [c("Ctrl + Shift + U"), "Desaturate"], [c("Ctrl + Shift + I"), "Select Inverse"]]) }
]},

/* ---------------- Blender ---------------- */
"bl-basics": { title: "Blender Basics", notes: [
  { t: "Meshes and the view", h:
    `<p>A <b>mesh</b> is a simple 3D shape, such as a cube, a sphere or a cone. Add one with ${c("Shift + A")}.</p>
     <p>Turn the view by holding the <b>middle mouse button</b> and moving the mouse. 3D space has three <b>axes</b>: <b>X</b>, <b>Y</b> and <b>Z</b>.</p>` },
  { t: "Move, rotate and scale", h:
    table(["Key", "Does"], [[c("G"), "Move (grab)"], [c("R"), "<b>Rotate</b>: turn it round an axis"], [c("S"), "<b>Scale</b>: change its size and proportions"]]) +
    `<p>Drag one of the coloured arrows to move along one axis only.</p>` },
  { t: "Materials", h:
    `<p>In Blender a colour is a <b>material</b>. Materials change the way an object looks. The Material tab, the red ball, is at the bottom right.</p>
     <p>One material can go on lots of shapes: change it once and they all change. ${c("Shift + D")} copies a shape and keeps its material.</p>
     ${pic("images/blender/properties-tabs.svg", "The Properties tabs, with the Material tab")}` }
]},

"bl-polygons": { title: "Polygons", notes: [
  { t: "What 3D models are made of", h:
    `<p>A <b>polygon</b> is the basic flat shape that every 3D model is built from. More polygons means more detail, and more work for the computer. A detailed character can be <b>thousands</b> of them.</p>
     <figure class="rn-fig"><svg viewBox="0 0 320 190" width="320" role="img" aria-label="A cube with a vertex, an edge and a face labelled" style="max-width:100%;background:#fff;border-radius:8px"><path d="M110 60l60-28 60 28-60 28z" fill="#cfd8e3" stroke="#334" stroke-width="2"/><path d="M110 60v70l60 28V88z" fill="#93a5bd" stroke="#334" stroke-width="2"/><path d="M230 60v70l-60 28V88z" fill="#f4a261" stroke="#334" stroke-width="2"/><path d="M110 60v70" stroke="#e63946" stroke-width="5"/><circle cx="170" cy="32" r="6" fill="#1d4ed8"/><path d="M176 30l58-14" stroke="#1d4ed8" stroke-width="2"/><text x="238" y="20" font-family="sans-serif" font-size="15" font-weight="700" fill="#1d4ed8">Vertex</text><path d="M106 95H56" stroke="#e63946" stroke-width="2"/><text x="14" y="100" font-family="sans-serif" font-size="15" font-weight="700" fill="#e63946">Edge</text><path d="M205 112h60" stroke="#b45309" stroke-width="2"/><text x="270" y="117" font-family="sans-serif" font-size="15" font-weight="700" fill="#b45309">Face</text></svg></figure>
     ${table(["Part", "Is"], [["Vertex", "A corner, where edges join. More than one are <b>vertices</b>"], ["Edge", "A line between two vertices"], ["Face", "A flat surface, or side"]])}
     <div class="rn-eg">A cube has 8 vertices, 12 edges and 6 faces.</div>` }
]},

"bl-animation": { title: "Keyframe Animation", notes: [
  { t: "Frames and keyframes", h:
    `<p>A <b>frame</b> is one picture. Lots of frames shown quickly make something look as if it moves. More frames each second means smaller jumps, so it looks smoother.</p>
     <p>A <b>keyframe</b> is an important frame you set. The computer fills in the frames between, which is called <b>tweening</b>.</p>
     <div class="rn-eg">Frames needed = seconds × frames a second. A 3 second clip at 24 frames a second needs 3 × 24 = <b>72</b> frames.</div>` },
  { t: "Making a keyframe animation", h:
    `<ol><li>Frame 1: click the shape, press ${c("I")}.</li><li>Drag the timeline along.</li><li>Move the shape.</li><li>Press ${c("I")} again.</li><li>Press ${c("Space")} to play.</li></ol>
     <p>Too fast? Slide the last keyframe further along.</p>
     ${pic("images/blender/timeline-snowball.svg", "Keyframes on the timeline")}` },
  { t: "Stop motion", h:
    `<p><b>Stop-motion</b> animation photographs a scene many times, moving things a little between each photo, then plays the photos one after another. It often uses around 12 frames a second; a film uses 24 or more.</p>` },
  { t: "Why use animation?", h:
    `<ul><li>It can show things that do not exist in real life, like magic spells and cartoons.</li><li>It needs no cameras or film sets.</li><li>Scenes can be changed as often as needed.</li></ul>
     <p><b>Rendering</b> is exporting the finished project, such as a video, a 2D design or a 3D model.</p>` }
]},

"bl-modelling": { title: "Modelling and Lighting", notes: [
  { t: "Edit mode", h:
    `<p><b>Edit mode</b> (${c("Tab")}) changes the shape itself. Press ${c("1")}, ${c("2")} or ${c("3")} to work with points, edges or faces. ${c("A")} selects all of it.</p>
     ${table(["Tool", "Does"], [
       ["Extrude (" + c("E") + ")", "Pulls a new piece out of a face"],
       ["Loop cut (" + c("Ctrl + R") + ")", "Splits a shape into more sections to work with"],
       ["Knife (" + c("K") + ")", "Click to draw a cut, " + c("Enter") + " to cut, " + c("Esc") + " to throw it away"],
       ["Proportional editing (" + c("O") + ")", "Points nearby move too, so a bend is smooth. Roll the mouse wheel to set how far"],
       ["Snapping", "Lines objects and mesh parts up with others"]])}` },
  { t: "Colouring faces", h:
    `<p>Pick the faces, click a colour slot, press <b>Assign</b>.</p>
     <div class="rn-eg">A pointed nose: ${c("Tab")}, pick the top face, ${c("E")} and pull, then ${c("S")} to shrink it.</div>` },
  { t: "Lighting", h:
    `<p><b>Lighting</b> changes how a scene looks and feels. Different lights set a different mood or tone: bright and warm for happy, dim and blue for spooky.</p>` }
]},

"bl-parenting": { title: "Names and Parenting", notes: [
  { t: "Parents and children", h:
    `<p>A <b>child</b> object moves, turns and grows with its <b>parent</b>. In the Outliner at the top right, hold <b>Shift</b> and drag the child onto its parent.</p>
     ${pic("images/blender/outliner-snowman.svg", "A snowman's parts parented in the Outliner")}
     <div class="rn-eg">Body, then Head under it, then Hat under that. Turn the Body and all three turn, so you only animate the top parent.</div>` }
]},

"bl-keys": { title: "Keys to Know", notes: [
  { t: "Shortcuts", h:
    table(["Keys", "Does"], [
      [c("Shift + A"), "Add a shape"], [c("X"), "Delete"], [c("Shift + D"), "Copy a shape"], [c("F2"), "Rename"], [c("Ctrl + Z"), "Undo"],
      [c("I"), "Add a keyframe"], [c("Space"), "Play and stop"], [c("Tab"), "Edit mode"], [c("1 2 3"), "Points, edges, faces"],
      [c("E"), "Extrude"], [c("Ctrl + R"), "Loop cut"], [c("O"), "Proportional editing"], [c("K"), "Knife"]]) }
]}
};
})();
