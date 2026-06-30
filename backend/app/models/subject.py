from app.models.base import BaseDocument

class Subject(BaseDocument):
    name: str

    class Settings(BaseDocument.Settings):
        name = "subjects"
