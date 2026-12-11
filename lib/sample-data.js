// A clearly-labelled SAMPLE course so a new student (or the evaluator) can explore every
// screen before scanning their own papers. Written by hand; no AI output is pretended here.

// The sample papers are hand-written, so they are credited to a clearly fictional institution.
export const SAMPLE_UNIVERSITY = "Sample University";

export const SAMPLE_COURSE = {
  code: "AI-101",
  title: "Introduction to Artificial Intelligence (Sample)",
  instructor: null,
  examType: "final",
};

export const SAMPLE_TOPICS = [
  ["Intelligent Agents", "PEAS, agent types, environment properties (observable, deterministic, episodic)."],
  ["Uninformed Search", "BFS, DFS, uniform-cost and iterative deepening; completeness and complexity."],
  ["Informed Search and A*", "Greedy best-first, A*, heuristics, admissibility and consistency."],
  ["Adversarial Search", "Minimax, alpha-beta pruning, evaluation functions, game trees."],
  [
    "Constraint Satisfaction",
    "Variables, domains, constraints, backtracking, forward checking, arc consistency.",
  ],
  ["Logic and Inference", "Propositional and first-order logic, CNF, resolution, entailment."],
  ["Probability and Bayes Nets", "Conditional probability, Bayes' rule, Bayesian networks, inference."],
  ["Machine Learning Basics", "Supervised learning, decision trees, entropy, overfitting, evaluation."],
];

// [number, text, marks, type, topicIndex]
export const SAMPLE_PAPERS = [
  {
    term: "Fall",
    year: 2022,
    examType: "final",
    heldOn: "2023-01-18",
    questions: [
      [
        "Q1",
        "Define an intelligent agent. Write the PEAS description of an automated taxi driver.",
        6,
        "theory",
        0,
      ],
      [
        "Q2",
        "Compare BFS and DFS in terms of completeness, optimality, time and space complexity.",
        8,
        "theory",
        1,
      ],
      [
        "Q3",
        "Run A* search on the given graph from S to G using the heuristic table and show the order of node expansion. [figure: weighted graph S, A, B, C, G]",
        10,
        "numerical",
        2,
      ],
      [
        "Q4",
        "Apply minimax to the given game tree and find the value of the root. [figure: depth-3 game tree]",
        8,
        "numerical",
        3,
      ],
      ["Q5", "Convert the following sentence to CNF: (P ∧ Q) → (R ∨ ¬S).", 6, "derivation", 5],
      [
        "Q6",
        "Explain the difference between fully observable and partially observable environments with one example each.",
        4,
        "short",
        0,
      ],
    ],
  },
  {
    term: "Spring",
    year: 2023,
    examType: "final",
    heldOn: "2023-06-21",
    questions: [
      ["Q1", "Explain uniform-cost search. When does it behave exactly like BFS?", 6, "theory", 1],
      [
        "Q2(a)",
        "What is an admissible heuristic? Give an admissible heuristic for the 8-puzzle.",
        5,
        "theory",
        2,
      ],
      ["Q2(b)", "Prove that A* with an admissible heuristic is optimal for tree search.", 7, "derivation", 2],
      [
        "Q3",
        "Apply alpha-beta pruning to the given tree. Mark the pruned branches. [figure: game tree with leaf values]",
        10,
        "numerical",
        3,
      ],
      [
        "Q4",
        "Model the map-colouring of five districts of Punjab as a CSP: give variables, domains and constraints.",
        8,
        "design",
        4,
      ],
      ["Q5", "Use resolution to prove that R follows from the given knowledge base.", 6, "derivation", 5],
    ],
  },
  {
    term: "Fall",
    year: 2023,
    examType: "final",
    heldOn: "2024-01-17",
    questions: [
      ["Q1", "What is iterative deepening search and why is it preferred over DFS?", 5, "theory", 1],
      [
        "Q2",
        "Trace A* on the Romania map from Arad to Bucharest using straight-line distance. Show f, g and h at each step.",
        10,
        "numerical",
        2,
      ],
      [
        "Q3",
        "Run minimax with alpha-beta pruning on the given tree. How many leaves are not evaluated?",
        8,
        "numerical",
        3,
      ],
      [
        "Q4",
        "Solve the given CSP using backtracking with forward checking. Show the domains after each assignment.",
        9,
        "numerical",
        4,
      ],
      [
        "Q5",
        "A test for a disease is 95% accurate and 1% of people have the disease. Use Bayes' rule to find P(disease | positive).",
        8,
        "numerical",
        6,
      ],
      [
        "Q6",
        "Write first-order logic sentences for: 'Every student who studies passes' and 'Some student does not study'.",
        6,
        "short",
        5,
      ],
    ],
  },
  {
    term: "Spring",
    year: 2024,
    examType: "final",
    heldOn: "2024-06-19",
    questions: [
      [
        "Q1",
        "What is a consistent heuristic? Show that every consistent heuristic is admissible.",
        7,
        "derivation",
        2,
      ],
      ["Q2", "Explain arc consistency (AC-3) and apply it to the given constraint graph.", 8, "numerical", 4],
      [
        "Q3",
        "Draw a Bayesian network for the burglary-earthquake-alarm example and compute P(alarm).",
        10,
        "numerical",
        6,
      ],
      [
        "Q4",
        "Calculate the entropy and information gain for the 'Outlook' attribute in the given weather dataset.",
        9,
        "numerical",
        7,
      ],
      [
        "Q5",
        "Why does alpha-beta pruning not change the minimax value? What is its best-case complexity?",
        6,
        "theory",
        3,
      ],
      ["Q6", "List the properties of the environment for a chess-playing agent with a clock.", 4, "short", 0],
    ],
  },
  {
    term: "Fall",
    year: 2024,
    examType: "final",
    heldOn: "2025-01-15",
    questions: [
      [
        "Q1",
        "Compare greedy best-first search and A* using an example where greedy fails to find the optimal path.",
        8,
        "theory",
        2,
      ],
      [
        "Q2",
        "Build a decision tree for the given loan dataset using information gain. Show the first two splits.",
        10,
        "numerical",
        7,
      ],
      ["Q3", "Explain overfitting in decision trees and two ways to reduce it.", 5, "theory", 7],
      [
        "Q4",
        "Given the Bayesian network, compute P(Rain | WetGrass = true) by enumeration.",
        9,
        "numerical",
        6,
      ],
      [
        "Q5",
        "Apply minimax to the tic-tac-toe position shown and choose the best move for X. [figure: board]",
        8,
        "numerical",
        3,
      ],
      ["Q6", "Formulate Sudoku as a CSP and explain why the MRV heuristic helps.", 6, "design", 4],
    ],
  },
];

// A few practice questions with attempts, so mastery and "Study next" have data to show.
export const SAMPLE_PRACTICE = [
  {
    topicIndex: 2,
    question:
      "A delivery robot on the UoL campus must travel from Gate 1 to the Robotics Lab. The table gives road costs and straight-line distances. Run A* and give the path found, its cost, and the order in which nodes are expanded. Is straight-line distance admissible here? Justify.",
    questionType: "numerical",
    totalMarks: 10,
    guide: [
      ["Correct f = g + h values at each expansion", 4],
      ["Correct expansion order and final path", 3],
      ["Correct path cost", 1],
      ["Admissibility argued: straight line never overestimates road distance", 2],
    ],
    modelAnswer:
      "Expand nodes in increasing f; record g and h each step; stop when the goal is selected for expansion. Straight-line distance is admissible because no road can be shorter than the straight line.",
    attempts: [
      { score: 6, points: [3, 2, 1, 0] },
      { score: 8.5, points: [3.5, 3, 1, 1] },
    ],
  },
  {
    topicIndex: 4,
    question:
      "Five project groups must each get one of three lab slots (Mon, Wed, Fri). Groups sharing a member cannot share a slot. Formulate this as a CSP and solve it with backtracking and forward checking, using MRV to pick variables.",
    questionType: "design",
    totalMarks: 8,
    guide: [
      ["Variables, domains and constraints stated correctly", 3],
      ["Forward checking shown after each assignment", 3],
      ["MRV used correctly and a valid final assignment", 2],
    ],
    modelAnswer:
      "Variables = groups, domains = {Mon, Wed, Fri}, constraint Gi ≠ Gj for groups sharing a member. Assign the most constrained group first and prune neighbours' domains after each step.",
    attempts: [{ score: 3.5, points: [2, 1, 0.5] }],
  },
];
