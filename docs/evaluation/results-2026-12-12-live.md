# Sabaqnama AI evaluation — 2026-12-12

Run on the live app (`GET /api/eval`, https://sabaqnama.vercel.app) at 13:51 PKT (re-run after the final prompt change; the earlier v2 run at 13:45 also scored 30/30), signed in as the developer.

Model: `groq:openai/gpt-oss-120b` · Prompt version: `2026-12-v3` · Time: 3.3 s for all 30 questions in one call

## 1. Topic tagging

| # | Question | Expected | Got | Confidence | ✓ |
|---|---|---|---|---|---|
| 1 | Give the PEAS description of a robot vacuum cleaner. | agents | agents | 1.00 | ✓ |
| 2 | Classify the environment of a self-driving car as fully/partially obse… | agents | agents | 1.00 | ✓ |
| 3 | Differentiate between a simple reflex agent and a model-based reflex a… | agents | agents | 1.00 | ✓ |
| 4 | Why is a utility-based agent preferred over a goal-based agent for a t… | agents | agents | 1.00 | ✓ |
| 5 | Show the order in which BFS visits the nodes of the given tree startin… | uninformed | uninformed | 1.00 | ✓ |
| 6 | Prove that iterative deepening search is complete when the branching f… | uninformed | uninformed | 1.00 | ✓ |
| 7 | What is the space complexity of depth-first search and why is it bette… | uninformed | uninformed | 1.00 | ✓ |
| 8 | Run uniform-cost search on the given weighted graph from S to G and gi… | uninformed | uninformed | 1.00 | ✓ |
| 9 | Using the Manhattan-distance heuristic, perform A* on the given 8-puzz… | informed | informed | 1.00 | ✓ |
| 10 | Explain why greedy best-first search is not optimal, using a small exa… | informed | informed | 1.00 | ✓ |
| 11 | Define a consistent heuristic and show that h(n)=0 is consistent. | informed | informed | 1.00 | ✓ |
| 12 | Design an admissible heuristic for route finding in Lahore using strai… | informed | informed | 1.00 | ✓ |
| 13 | Compute the minimax value at the root of the given game tree. [figure:… | adversarial | adversarial | 1.00 | ✓ |
| 14 | Apply alpha-beta pruning left to right and list the pruned leaves. | adversarial | adversarial | 1.00 | ✓ |
| 15 | What is an evaluation function in a chess program? Give two features i… | adversarial | adversarial | 1.00 | ✓ |
| 16 | How does move ordering affect the efficiency of alpha-beta pruning? | adversarial | adversarial | 1.00 | ✓ |
| 17 | Formulate the 8-queens problem as a CSP: variables, domains and constr… | csp | csp | 1.00 | ✓ |
| 18 | Apply AC-3 to the given constraint graph and show the domains after ea… | csp | csp | 1.00 | ✓ |
| 19 | Explain the minimum remaining values and least constraining value heur… | csp | csp | 1.00 | ✓ |
| 20 | Schedule five exams into three slots so that no student has two exams … | csp | csp | 1.00 | ✓ |
| 21 | Convert ¬(A ∨ B) → (C ∧ D) into conjunctive normal form. | logic | logic | 1.00 | ✓ |
| 22 | Translate into first-order logic: 'All robots that are charged can mov… | logic | logic | 1.00 | ✓ |
| 23 | Use resolution refutation to prove Q from {P → Q, P}. | logic | logic | 1.00 | ✓ |
| 24 | What is the difference between entailment and inference? Explain sound… | logic | logic | 1.00 | ✓ |
| 25 | A bag has 3 red and 2 blue balls. Two are drawn without replacement. F… | bayes | bayes | 1.00 | ✓ |
| 26 | Draw the Bayesian network for Cloudy, Sprinkler, Rain and WetGrass and… | bayes | bayes | 1.00 | ✓ |
| 27 | Explain conditional independence in a Bayesian network with an example… | bayes | bayes | 1.00 | ✓ |
| 28 | Compute the information gain of splitting the given dataset on 'Humidi… | ml | ml | 1.00 | ✓ |
| 29 | Distinguish between training error and test error. What does a large g… | ml | ml | 1.00 | ✓ |
| 30 | Explain k-fold cross-validation and why it is used. | ml | ml | 1.00 | ✓ |

**Accuracy: 30/30 = 100.0%**

## 2. Paper extraction (real photos)

_Not measured: no photographed papers with hand-written expected answers are in `evals/extraction/` yet._
