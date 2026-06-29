import asyncio
from app.database import init_db
from app.models.user import User
from app.utils.auth_helper import hash_password

async def seed_data():
    print("Initializing database...")
    await init_db()
    
    # Check if Super Admin already exists
    admin = await User.find_one(User.role == "super_admin", User.isActive == True)
    if not admin:
        print("Creating default Super Admin...")
        admin = User(
            name="Super Admin",
            mobile="9999999999",
            passwordHash=hash_password("admin123"),
            role="super_admin"
        )
        await admin.insert()
        print("Super Admin created successfully!")
        print("Mobile: 9999999999")
        print("Password: admin123")
    else:
        print("Super Admin already exists!")

if __name__ == '__main__':
    asyncio.run(seed_data())
