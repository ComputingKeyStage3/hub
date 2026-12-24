/* =====================================================================
   The What and Why of lessons that were on the site before Lesson options
   had anywhere to write them.

   Every lesson has to show both above its Starter, and the slides already
   say them, so these are the words from the slides, found by the number at
   the front of the lesson's title. A lesson with its own What or Why never
   looks here. The builder puts these in the two boxes in Lesson options, and
   the first change to either makes both of them the lesson's own.

   A new lesson does not need a line here. Its words go in Lesson options.
   ===================================================================== */
(function(){
  const WORDS = {
    "7.0.1": ["How to use the computer systems in school and how to stay safe online",
              "To understand the computer systems and know why it is important to be respectful online"],
    "7.0.2": ["How to use the computer systems in school and how to stay safe online",
              "To understand the computer systems and know why it is important to be respectful online"],
    "7.1.1": ["Introduction to writing programs in Scratch",
              "To learn some of the essential code you need to write programs in a visual programming language"],
    "7.1.2": ["Improving the Maze Game in Scratch with movement",
              "To learn some of the essential code you need to write programs in a visual programming language"],
    "7.1.3": ["Looping instructions in Scratch",
              "To understand how to use iteration in a program"],
    "7.1.4": ["Switching between levels and using variables in Scratch",
              "To explore how to store values in a programming language"],
    "7.1.5": ["Create a Driving Game in Scratch",
              "To demonstrate all skills learnt in Scratch"],
    "7.1.6": ["Improve your game, then complete your assessment",
              "To act on your Target and show what you have learnt"],
    "7.2.1": ["Understand the difference between bitmap and vector images",
              "To be able to make a vector image in Adobe Photoshop"],
    "7.2.2": ["To learn how layers can be used to manipulate an image",
              "To be able to select parts of an image and combine them together with another image"],
    "7.2.3": ["How to add text to a graphic and improve it with layer styles",
              "To be able to produce a complete graphic with images and text"],
    "7.2.4": ["How to combine pictures, selections, layers and text into one graphic",
              "To be able to produce an exciting graphic that stands out"],
    "7.2.5": ["Create a festive poster using everything from this unit",
              "To demonstrate understanding of all the graphics skills and techniques learned in this unit"],
    "7.2.6": ["Improve your poster, then complete your assessment",
              "To act on your Target and show what you have learnt"],
    "7.3.1": ["What’s inside of a computer and how they affect the performance",
              "To develop your understanding of how computers work"],
    "8.0.1": ["Welcome back, expectation reminders and how to stay safe online",
              "To understand the classroom expectations and know why it is important to communicate responsibly online"],
    "8.0.2": ["Online scams",
              "To understand how to detect a phishing email and how to prevent becoming a victim"],
    "8.1.1": ["Introduction to writing programs in Python",
              "To begin developing programming skills and knowledge in the text-based Python programming language"],
    "8.1.2": ["Using selection in Python with if, elif, else",
              "To continue developing programming skills and knowledge in the text-based Python programming language"],
    "8.1.3": ["Using condition-controlled iteration in Python with while loops",
              "To continue developing programming skills and knowledge in the text-based Python programming language"],
    "8.1.4": ["Practising all aspects of Python covered in the unit, including input, output, variables, selection, and iteration",
              "To practise the programming skills and knowledge learnt in the text-based Python programming language"],
    "8.1.5": ["Make a multiple choice quiz in Python",
              "To demonstrate all skills learnt in Python"],
    "8.1.6": ["Improve your quiz, then complete your assessment",
              "To act on your Target and show what you have learnt"],
    "8.2.1": ["How to use layers, the Quick Selection Tool and the Magic Wand to build a collage",
              "To be able to create and improve a graphic made from many pictures"],
    "8.2.2": ["How to fill text with a picture and give it a stroke",
              "To be able to use and show the text effects Photoshop can make"],
    "8.2.3": ["How to use colour, blur and the Lomo effect to change the mood of a picture",
              "To develop Photoshop skills using more advanced tools"],
    "8.2.4": ["How to swap a head between a person and an animal",
              "To choose pictures that suit each other and blend them so the join cannot be seen"],
    "8.2.5": ["Create a magazine cover using everything from this unit",
              "To demonstrate understanding of all the graphics skills and techniques learned in this unit"],
    "8.2.6": ["Improve your magazine cover, then complete your assessment",
              "To act on your Target and show what you have learnt"],
    "9.0.1": ["Welcome back, expectation reminders and cyber security",
              "To understand classroom expectations and the threats to computer systems and networks"],
    "9.0.2": ["Identifying different threats to networks and cyber resilience",
              "To understand a range of prevention methods to protect networks from vulnerabilities"],
    "9.1.1": ["Revisiting writing programs in Python, exploring the essentials",
              "To improve programming skills and knowledge in the text-based Python programming language"],
    "9.1.2": ["Iteration using while loops in Python",
              "To improve programming skills and knowledge in the text-based Python programming language"],
    "9.1.3": ["Iteration using for loops in Python",
              "To improve programming skills and knowledge in the text-based Python programming language"],
    "9.1.4": ["Practising all aspects of Python covered, including input, output, variables, selection, and iteration",
              "To practise the programming skills and knowledge learnt in the text-based Python programming language"],
    "9.1.5": ["Build an ordering system for Henry's Diner in Python",
              "To demonstrate all skills learnt in Python"],
    "9.1.6": ["Improve your ordering system, then do your assessment",
              "To act on your Target and show what you have learnt"],
    "9.2.1": ["How to add, move, rotate, scale and colour 3D shapes in Blender to build a model",
              "To be able to build the 3D models we will light and animate later in this unit"],
    "9.2.2": ["How to animate shapes with keyframes, and name and parent the parts of a model",
              "To be able to make the things in our own scene move, for the animation at the end of this unit"],
    "9.2.3": ["How to change shapes in Edit mode with loop cuts and extrude, and colour single faces",
              "To be able to model objects of our own for the scene we animate at the end of this unit"],
    "9.2.4": ["How to model natural shapes with proportional editing and the knife",
              "To be able to make models that look real, ready for the festive animation practical"],
    "9.2.5": ["How to plan, model and animate a short festive scene using everything from this unit",
              "To show what you can do in Blender, marked against the levels in the rubric"],
    "9.2.6": ["Improve your animation, then complete your assessment",
              "To act on your Target and show what you have learnt"]
  };
  /* Lessons with a name and no number. */
  const NAMED = {
    "christmas lesson": ["Computing challenges", "To continue to improve Computing skills"]
  };
  function of(lesson){
    const title = String((lesson && lesson.title) || "").trim();
    const number = /^(\d+\.\d+\.\d+)(?![\d.])/.exec(title);
    const said = number ? WORDS[number[1]] : NAMED[title.toLowerCase()];
    return said ? { what: said[0], why: said[1] } : null;
  }
  window.hubWhatWhy = { of };
})();
