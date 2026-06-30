# Implementation Goals: Subject Distribution & Question Formats

This document outlines the design and plan for updating the Competitive Exam Platform to support **option elimination**, **subject-wise question distribution (with fallback)**, and **new question formats** (Statement-based and Match-the-Pairs).

---

## 1. Database Model & Schema Changes

To support these updates, we will extend the existing Beanie and Pydantic schemas in a backwards-compatible manner.

### 1.1 Exam Model (`backend/app/models/exam.py`)

We will add `subjectDistribution` to map dynamic subject names to their allocated question counts.

```python
class Exam(BaseDocument):
    title: str
    type: str  # mock | main
    fee: float = 0.0
    startDate: datetime
    endDate: datetime
    totalQuestions: int
    positiveMark: float = 1.0
    negativeMark: float = 0.0
    language: str = "en"  # en | gu | both
    isResultPublished: bool = False
    # NEW FIELD
    subjectDistribution: Optional[Dict[str, int]] = None  # e.g., {"Maths": 40, "Science": 30, "English": 30}
```

### 1.2 Question Model (`backend/app/models/question.py`)

We will expand the model to support `"statement"` and `"pairs"` types alongside the standard `"mcq"` type.

```python
class Question(BaseDocument):
    examId: PydanticObjectId
    subject: str
    categoryType: str  # easy | medium | hard
    # NEW FIELDS
    questionType: str = "mcq"  # mcq | statement | pairs

    # Text of the question (e.g. description or matching instructions)
    questionText_en: str
    questionText_gu: Optional[str] = None

    # For Statement-based questions (list of statements)
    statements: Optional[List[Dict[str, str]]] = None
    # [{"text_en": "Statement 1 description", "text_gu": "ગુજરાતી વર્ણન"}]

    # For Match-the-Pairs questions (Column L and Column R)
    matchColumnL: Optional[List[Dict[str, str]]] = None
    # [{"key": "1", "text_en": "Hydrogen", "text_gu": "હાઇડ્રોજન"}]
    matchColumnR: Optional[List[Dict[str, str]]] = None
    # [{"key": "P", "text_en": "H", "text_gu": "H"}]

    # Existing fields for options and answers
    options: List[Dict[str, str]]  # [{"key": "A", "text_en": "1-P, 2-Q", "text_gu": "1-P, 2-Q"}]
    correctOption: str  # A | B | C | D
```

---

## 2. Core Logical Algorithms

### 2.1 Subject-Wise Distribution & Fallback Algorithm

When a student starts an exam attempt, `/attempts/questions/{attempt_id}` needs to retrieve questions matching the subject configuration. If a subject does not contain enough questions, the deficit is distributed among the remaining subjects.

**Algorithm details:**

1. Retrieve the `Exam` configuration and its `subjectDistribution`.
2. Fetch **all** active questions for the given `examId`: `all_questions = await Question.find(Question.examId == exam.id, Question.isActive == True).to_list()`.
3. Group the retrieved questions by subject: `questions_by_subject: Dict[str, List[Question]]`.
4. If no `subjectDistribution` is configured, fall back to standard random retrieval up to `totalQuestions`.
5. If configured:
   - Initialize a list of `selected_questions = []`.
   - For each subject and its configured `allocated_count` in `subjectDistribution`:
     - Get the available question pool for that subject.
     - If `len(pool) <= allocated_count`:
       - Add all questions in `pool` to `selected_questions`.
       - Clear that subject's pool (0 remaining).
     - If `len(pool) > allocated_count`:
       - Randomly sample `allocated_count` questions from `pool`.
       - Add them to `selected_questions`.
       - Remove the sampled questions from the subject's pool, leaving the rest as "unused".
6. Calculate `deficit = exam.totalQuestions - len(selected_questions)`.
7. If `deficit > 0`:
   - Gather all remaining unused questions from all subjects into a single fallback pool.
   - Shuffle this fallback pool.
   - Take the first `deficit` questions and add them to `selected_questions`.
8. Shuffle the final `selected_questions` list and return it (sanitized) to the student.

---

## 3. UI/UX Designs

### 3.1 Option Elimination in Exam interface (`Attempt.tsx`)

- **State**: Track eliminated option keys per question: `eliminatedOptions: Record[string, Set<string>]`.
- **Controls**: Render a small cross icon (`X` or `EyeOff`) next to each option item.
- **Toggling**:
  - Clicking the option text selects it as the answer (and removes it from the eliminated set if it was there).
  - Clicking the cross icon toggles its elimination status.
- **Styling**: Eliminated options will display with `line-through opacity-40 bg-slate-50 border-slate-100 pointer-events-none`.

### 3.2 Question Rendering Styles

- **Normal**: Renders `questionText` + `options`.
- **Statement-based**:
  - Renders `questionText` (instructions).
  - Renders a numbered list of statements:
    1. _Statement I_
    2. _Statement II_
  - Renders standard MCQ options evaluating these statements below them.
- **Match-the-Pairs**:
  - Renders `questionText` (instructions).
  - Renders a side-by-side two-column table/grid:
    - Left Column: List of items (1, 2, 3...)
    - Right Column: List of items (P, Q, R...)
  - Renders options evaluating matching combinations (e.g. `(A) 1-Q, 2-R, 3-P`) below them.

---

## 4. Bulk Upload Formats

The bulk upload endpoint (`/questions/bulk-upload`) will accept a JSON array (or parsed CSV) containing details of the new formats.

### 4.1 JSON Upload Template

```json
[
  {
    "subject": "Physics",
    "categoryType": "easy",
    "questionType": "mcq",
    "questionText_en": "What is the unit of force?",
    "options": [
      { "key": "A", "text_en": "Newton" },
      { "key": "B", "text_en": "Joule" }
    ],
    "correctOption": "A"
  },
  {
    "subject": "Chemistry",
    "categoryType": "medium",
    "questionType": "statement",
    "questionText_en": "Consider the following statements regarding Ozone:",
    "statements": [
      { "text_en": "Ozone is triatomic oxygen." },
      { "text_en": "Ozone layer lies in Stratosphere." }
    ],
    "options": [
      { "key": "A", "text_en": "Both statements are correct" },
      { "key": "B", "text_en": "Only Statement 1 is correct" }
    ],
    "correctOption": "A"
  },
  {
    "subject": "Biology",
    "categoryType": "hard",
    "questionType": "pairs",
    "questionText_en": "Match the following organs with their systems:",
    "matchColumnL": [
      { "key": "1", "text_en": "Heart" },
      { "key": "2", "text_en": "Kidney" }
    ],
    "matchColumnR": [
      { "key": "P", "text_en": "Excretory System" },
      { "key": "Q", "text_en": "Circulatory System" }
    ],
    "options": [
      { "key": "A", "text_en": "1-Q, 2-P" },
      { "key": "B", "text_en": "1-P, 2-Q" }
    ],
    "correctOption": "A"
  }
]
```

---

## 5. Tasks & Action Items

### 5.1 Backend Updates

- [ ] Update `Exam` and `Question` models in `/backend/app/models/`.
- [ ] Update creation/update schemas in `/backend/app/schemas/schemas.py`.
- [ ] Implement the dynamic fallback redistribution algorithm in `/backend/app/routers/attempts.py`.
- [ ] Update bulk question upload parse logic in `/backend/app/routers/questions.py` to handle `statements`, `matchColumnL`, and `matchColumnR`.

### 5.2 Frontend Updates

- [ ] Update Exam Creation / Edit modals in `admin/Exams.tsx` to configure subject distribution dynamically, validating that the sum equals `totalQuestions`.
- [ ] Update Question Creation form in `admin/Questions.tsx` to support Statement and Pairing inputs depending on the selected `questionType`.
- [ ] Update `Attempt.tsx` to handle Option Elimination toggling and styles.
- [ ] Update `Attempt.tsx` to render Statement lists and Pair-matching columns dynamically based on `questionType`.
