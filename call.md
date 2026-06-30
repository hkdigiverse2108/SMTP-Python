# Project Call Agenda: Updates, Questions & Tasks

This document summarizes the current status of the requested updates, analyzes what is already implemented in the codebase, lists open questions to address during the call, and outlines the action items.

---

## 1. Feature Analysis: Implemented vs. Missing

Before implementing changes, we analyzed the existing backend models (`Exam`, `Question`, `ExamAttempt`) and frontend pages (`Attempt.tsx`, `Exams.tsx`). Here is the current status of each request:

| Feature / Update | Current Status in Codebase | Implementation Status | Notes |
| :--- | :--- | :--- | :--- |
| **1. Exam Slots & Scheduling** | No references to slots, calendars, booking, or slot allocations exist in the codebase. | **On Hold** | No code needs to be modified or removed, as scheduling logic was never written. |
| **2. UI: Simplified Question Layout** | The student question attempt screen (`Attempt.tsx`) renders standard options (A, B, C, D) without any statement-level right/wrong buttons. | **Implemented (Clean)** | The layout is already simplified; no buttons need to be deleted. |
| **3. UI: Option Elimination** | There is no option-elimination or strikeout mechanism on the frontend. Options are either selected or unselected. | **Missing (Need to Build)** | We need to add a "cross-out" or strikeout button next to options on the student's exam interface. |
| **4. Question Formats (Statement & Pairs)** | The backend `Question` model and schemas only support standard MCQ options (`options: [{"key": "A", "text_en": "..."}]`). | **Missing (Need to Build)** | We need to define data schemas for statement-based and match-the-pairs formats and build UI renderers. |
| **5. Subject-Wise Question Distribution** | The `Exam` model only has a single `totalQuestions: int` field. Questions are fetched and shuffled randomly regardless of subject. | **Missing (Need to Build)** | We need to update the database schema, administrative forms, and the exam attempt question selection logic. |

---

## 2. Key Updates & Scope

### 2.1 Exam Slots & Scheduling
* **Status**: **Placed on hold** by client request.
* **Goal**: Avoid implementing slot selection or school-wise booking logic for now. The client wants to gather feedback from schools first.
* **Impact**: No development work will be done on slots. The existing flow (where students register, pay, and take exams directly within the `startDate` to `endDate` window) remains active.

### 2.2 Question Types & UI Changes
* **Goal**:
  1. Ensure the student interface remains clean and simple (statement-level right/wrong buttons are completely avoided).
  2. Implement an **option-elimination** (cross-out) feature in the UI to allow students to visually exclude wrong options during an exam attempt.
  3. Support three question types:
     * **Normal**: Standard MCQ.
     * **Statement-based**: Questions containing statements where options correspond to statement evaluations (e.g., "Statement I is true, Statement II is false").
     * **Pairs**: Match the column (Column A matched to Column B).

### 2.3 Subject-Wise Question Distribution
* **Goal**: Enable admins to define custom allocations of questions per subject for an exam (e.g., in a 100-question exam: 25 for Physics, 25 for Chemistry, 50 for Mathematics).
* **Impact**:
  * The backend must store this distribution mapping (e.g., `subjectDistribution: {"Physics": 25, "Maths": 50, ...}`).
  * When a student starts an exam, the random question retrieval endpoint must fetch the configured number of questions for each subject instead of randomly pulling from the global pool.

---

## 3. Open Questions for the Client

To proceed with the development of the missing items, we need to clarify the following technical and design details during the call:

> [!IMPORTANT]
> **Questions on Question Formats (Statement & Pairs):**
> 1. **Data Structure**: How should Statement-based and Match-the-Pairs questions be stored in the database?
>    * *Proposal for Statements*: We can use the existing `Question` model but store the statements in `questionText` (as a list of strings) and normal options for the evaluations (A, B, C, D).
>    * *Proposal for Pairs*: We need to expand the `Question` model. Should we save column pairs as a list of dictionaries (e.g., `pairs: [{"left": "Item 1", "right": "Matched Item"}]`) and generate shuffled option choices automatically, or will the admin input options manually?
> 2. **Bilingual Support**: Do Statement-based and Match-the-Pairs questions also need full bilingual Gujarati (`_gu`) support? If so, how should matching columns be structured?

> [!IMPORTANT]
> **Questions on Subject-Wise Question Distribution:**
> 1. **Subject List**: Is there a fixed list of subjects (e.g., Physics, Chemistry, Biology, Mathematics) or should admins be allowed to input arbitrary subject names dynamically?
> 2. **Fallback Logic**: If the database doesn't have enough questions for a specific subject to satisfy the custom configuration (e.g., the admin configures 30 Physics questions, but only 20 active Physics questions exist in the bank), what should the system do?
>    * *Option A*: Throw a validation error preventing the exam from starting/saving.
>    * *Option B*: Fall back to pulling from other subjects or general questions.
>    * *Option C*: Alert the admin but allow saving (and fetch whatever is available).
> 3. **Excel/JSON Bulk Upload**: Should the bulk-upload question parser (`/questions/bulk-upload`) validate and handle statement-based, pairs, and subject-wise categorizations?

---

## 4. Action Items & Tasks

### [Task - UI/UX] Option Elimination & Clean Layout
- [ ] Add state logic in `Attempt.tsx` to track eliminated options per question.
- [ ] Render a "cross-out" or "eye-off / strike-through" toggle icon next to each MCQ option.
- [ ] Apply Tailwind class `line-through opacity-50 pointer-events-none` (or similar visual feedback) to options marked as eliminated.
- [ ] Create frontend rendering components for **Statement-based** and **Pairs/Matching** questions.

### [Task - Backend/Logic] Subject-Wise Distribution
- [ ] **Database & Schema Updates**:
  - Update `Exam` model and `ExamCreate`/`ExamUpdate` schemas to include `subjectDistribution` (e.g., `Dict[str, int]`).
- [ ] **Admin UI Panel**:
  - Update `admin/Exams.tsx` form modal to let admins add subjects and input custom question counts.
  - Implement dynamic validation to ensure the sum of subject-wise question allocations matches the `totalQuestions` field.
- [ ] **Attempt Questions Fetcher Logic**:
  - Modify `/attempts/questions/{attempt_id}` in `attempts.py` to retrieve questions according to the exam's `subjectDistribution` config:
    - Iterate through each subject in the distribution.
    - Fetch the specified number of random questions for that subject.
    - Merge, shuffle, and return the final list.

### [Task - Development Status] Slot Booking On-Hold
- [ ] Hold off on modifying student registries, school dashboards, or payment workflows to support slot selection.
- [ ] Keep database models (`Exam`, `ExamAttempt`) free of slot scheduling entities.
