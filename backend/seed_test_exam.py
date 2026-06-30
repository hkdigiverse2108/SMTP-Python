import asyncio
from datetime import datetime
from app.database import init_db
from app.models.subject import Subject
from app.models.question import Question
from app.models.exam import Exam

async def main():
    print("Initializing database...")
    await init_db()

    # 1. Add Master Subjects
    subjects_to_add = ["Science", "History", "Geography"]
    for s_name in subjects_to_add:
        existing = await Subject.find_one(Subject.name == s_name)
        if not existing:
            sub = Subject(name=s_name, isActive=True)
            await sub.insert()
            print(f"Created Subject: {s_name}")
        else:
            print(f"Subject {s_name} already exists.")

    # 2. Add Test Questions
    print("Creating global test questions...")

    questions_data = [
        # Science - MCQ 1
        {
            "subject": "Science",
            "categoryType": "easy",
            "questionType": "mcq",
            "questionText_en": "What is the chemical symbol for Water?",
            "questionText_gu": "પાણીનું રાસાયણિક સૂત્ર શું છે?",
            "options": [
                {"key": "A", "text_en": "CO2", "text_gu": "CO2"},
                {"key": "B", "text_en": "H2O", "text_gu": "H2O"},
                {"key": "C", "text_en": "NaCl", "text_gu": "NaCl"},
                {"key": "D", "text_en": "O2", "text_gu": "O2"}
            ],
            "correctOption": "B"
        },
        # Science - MCQ 2
        {
            "subject": "Science",
            "categoryType": "medium",
            "questionType": "mcq",
            "questionText_en": "Which planet is known as the Red Planet?",
            "questionText_gu": "કયો ગ્રહ લાલ ગ્રહ તરીકે ઓળખાય છે?",
            "options": [
                {"key": "A", "text_en": "Earth", "text_gu": "પૃથ્વી"},
                {"key": "B", "text_en": "Mars", "text_gu": "મંગળ"},
                {"key": "C", "text_en": "Jupiter", "text_gu": "ગુરુ"},
                {"key": "D", "text_en": "Saturn", "text_gu": "શનિ"}
            ],
            "correctOption": "B"
        },
        # Science - Statement
        {
            "subject": "Science",
            "categoryType": "hard",
            "questionType": "statement",
            "questionText_en": "Consider the following statements regarding photosynthesis:",
            "questionText_gu": "પ્રકાશસંશ્લેષણ અંગે નીચેના વિધાનો ધ્યાનમાં લો:",
            "statements": [
                {"text_en": "Chlorophyll absorbs light in photosynthesis.", "text_gu": "હરિતદ્રવ્ય પ્રકાશસંશ્લેષણમાં પ્રકાશનું શોષણ કરે છે."},
                {"text_en": "Oxygen is consumed during the process.", "text_gu": "પ્રક્રિયા દરમિયાન ઓક્સિજનનો વપરાશ થાય છે."}
            ],
            "options": [
                {"key": "A", "text_en": "Only Statement 1 is correct", "text_gu": "માત્ર વિધાન ૧ સાચું છે"},
                {"key": "B", "text_en": "Only Statement 2 is correct", "text_gu": "માત્ર વિધાન ૨ સાચું છે"},
                {"key": "C", "text_en": "Both statements are correct", "text_gu": "બંને વિધાનો સાચા છે"},
                {"key": "D", "text_en": "Neither statement is correct", "text_gu": "એક પણ વિધાન સાચું નથી"}
            ],
            "correctOption": "A"
        },
        # Science - Pairs
        {
            "subject": "Science",
            "categoryType": "medium",
            "questionType": "pairs",
            "questionText_en": "Match the following organs to their primary systems:",
            "questionText_gu": "નીચેના અંગોને તેમની મુખ્ય તંત્ર સાથે જોડો:",
            "matchColumnL": [
                {"key": "1", "text_en": "Heart", "text_gu": "હૃદય"},
                {"key": "2", "text_en": "Lungs", "text_gu": "ફેફસાં"}
            ],
            "matchColumnR": [
                {"key": "P", "text_en": "Respiratory", "text_gu": "શ્વસનતંત્ર"},
                {"key": "Q", "text_en": "Circulatory", "text_gu": "રુધિરાભિસરણતંત્ર"}
            ],
            "options": [
                {"key": "A", "text_en": "1-P, 2-Q", "text_gu": "1-P, 2-Q"},
                {"key": "B", "text_en": "1-Q, 2-P", "text_gu": "1-Q, 2-P"},
                {"key": "C", "text_en": "1-P, 2-P", "text_gu": "1-P, 2-P"},
                {"key": "D", "text_en": "1-Q, 2-Q", "text_gu": "1-Q, 2-Q"}
            ],
            "correctOption": "B"
        },
        
        # History - MCQ 1
        {
            "subject": "History",
            "categoryType": "easy",
            "questionType": "mcq",
            "questionText_en": "Who is known as the Father of the Nation in India?",
            "questionText_gu": "ભારતમાં રાષ્ટ્રપિતા તરીકે કોણ ઓળખાય છે?",
            "options": [
                {"key": "A", "text_en": "Jawaharlal Nehru", "text_gu": "જવાહરલાલ નેહરુ"},
                {"key": "B", "text_en": "Mahatma Gandhi", "text_gu": "મહાત્મા ગાંધી"},
                {"key": "C", "text_en": "Subhas Chandra Bose", "text_gu": "સુભાષચંદ્ર બોઝ"},
                {"key": "D", "text_en": "Sardar Patel", "text_gu": "સરદાર પટેલ"}
            ],
            "correctOption": "B"
        },
        # History - MCQ 2
        {
            "subject": "History",
            "categoryType": "medium",
            "questionType": "mcq",
            "questionText_en": "In which year did India get Independence?",
            "questionText_gu": "ભારતને કયા વર્ષમાં આઝાદી મળી?",
            "options": [
                {"key": "A", "text_en": "1942", "text_gu": "1942"},
                {"key": "B", "text_en": "1947", "text_gu": "1947"},
                {"key": "C", "text_en": "1950", "text_gu": "1950"},
                {"key": "D", "text_en": "1952", "text_gu": "1952"}
            ],
            "correctOption": "B"
        },
        # History - Statement
        {
            "subject": "History",
            "categoryType": "hard",
            "questionType": "statement",
            "questionText_en": "Consider the following statements regarding the Indus Valley Civilisation:",
            "questionText_gu": "સિંધુ ખીણની સભ્યતા અંગે નીચેના વિધાનો ધ્યાનમાં લો:",
            "statements": [
                {"text_en": "Harappa was the first discovered site.", "text_gu": "હડપ્પા એ શોધાયેલું પ્રથમ સ્થળ હતું."},
                {"text_en": "Iron was widely used by the Harappans.", "text_gu": "હડપ્પનો દ્વારા લોખંડનો વ્યાપક ઉપયોગ થતો હતો."}
            ],
            "options": [
                {"key": "A", "text_en": "Only Statement 1 is correct", "text_gu": "માત્ર વિધાન ૧ સાચું છે"},
                {"key": "B", "text_en": "Only Statement 2 is correct", "text_gu": "માત્ર વિધાન ૨ સાચું છે"},
                {"key": "C", "text_en": "Both statements are correct", "text_gu": "બંને વિધાનો સાચા છે"},
                {"key": "D", "text_en": "Neither statement is correct", "text_gu": "એક પણ વિધાન સાચું નથી"}
            ],
            "correctOption": "A"
        },

        # Geography - MCQ 1
        {
            "subject": "Geography",
            "categoryType": "easy",
            "questionType": "mcq",
            "questionText_en": "Which is the longest river in the world?",
            "questionText_gu": "દુનિયાની સૌથી લાંબી નદી કઈ છે?",
            "options": [
                {"key": "A", "text_en": "Amazon", "text_gu": "એમેઝોન"},
                {"key": "B", "text_en": "Nile", "text_gu": "નાઇલ"},
                {"key": "C", "text_en": "Ganga", "text_gu": "ગંગા"},
                {"key": "D", "text_en": "Yangtze", "text_gu": "યાંગત્ઝે"}
            ],
            "correctOption": "B"
        },
        # Geography - MCQ 2
        {
            "subject": "Geography",
            "categoryType": "medium",
            "questionType": "mcq",
            "questionText_en": "Which is the largest ocean on Earth?",
            "questionText_gu": "પૃથ્વી પરનો સૌથી મોટો મહાસાગર કયો છે?",
            "options": [
                {"key": "A", "text_en": "Atlantic Ocean", "text_gu": "એટલાન્ટિક મહાસાગર"},
                {"key": "B", "text_en": "Indian Ocean", "text_gu": "હિંદ મહાસાગર"},
                {"key": "C", "text_en": "Pacific Ocean", "text_gu": "પેસિફિક મહાસાગર"},
                {"key": "D", "text_en": "Arctic Ocean", "text_gu": "આર્કટિક મહાસાગર"}
            ],
            "correctOption": "C"
        },
        # Geography - Pairs
        {
            "subject": "Geography",
            "categoryType": "hard",
            "questionType": "pairs",
            "questionText_en": "Match the following capitals to countries:",
            "questionText_gu": "નીચેની રાજધાનીઓને દેશો સાથે જોડો:",
            "matchColumnL": [
                {"key": "1", "text_en": "Paris", "text_gu": "પેરિસ"},
                {"key": "2", "text_en": "Tokyo", "text_gu": "ટોક્યો"}
            ],
            "matchColumnR": [
                {"key": "P", "text_en": "Japan", "text_gu": "જાપાન"},
                {"key": "Q", "text_en": "France", "text_gu": "ફ્રાન્સ"}
            ],
            "options": [
                {"key": "A", "text_en": "1-P, 2-Q", "text_gu": "1-P, 2-Q"},
                {"key": "B", "text_en": "1-Q, 2-P", "text_gu": "1-Q, 2-P"},
                {"key": "C", "text_en": "1-P, 2-P", "text_gu": "1-P, 2-P"},
                {"key": "D", "text_en": "1-Q, 2-Q", "text_gu": "1-Q, 2-Q"}
            ],
            "correctOption": "B"
        }
    ]

    for q_data in questions_data:
        # Avoid duplicate questions
        existing_q = await Question.find_one(Question.questionText_en == q_data["questionText_en"])
        if not existing_q:
            q = Question(**q_data, isActive=True)
            await q.insert()
            print(f"Created Question under {q_data['subject']}")
        else:
            print(f"Question '{q_data['questionText_en']}' already exists.")

    # 3. Create competitive mock exam
    exam_title = "GPSC Mega Practice Mock Exam 2026"
    existing_exam = await Exam.find_one(Exam.title == exam_title)
    if not existing_exam:
        exam = Exam(
            title=exam_title,
            type="mock",
            fee=150.0,
            startDate=datetime(2026, 6, 1),
            endDate=datetime(2026, 12, 31),
            totalQuestions=6,
            positiveMark=1.0,
            negativeMark=0.25,
            language="both",
            isResultPublished=False,
            subjectDistribution={"Science": 2, "History": 2, "Geography": 2},
            isActive=True
        )
        await exam.insert()
        print(f"Successfully created Exam: '{exam_title}'")
    else:
        print(f"Exam '{exam_title}' already exists.")

    print("\n--- Seeding completed successfully! ---")

if __name__ == '__main__':
    asyncio.run(main())
