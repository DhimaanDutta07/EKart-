from fastapi import APIRouter
from src.users.controllers import UserFunctions,Dependencies,AdminFunctions
from src.users.schema import LoginSchema,RegisterSchema
from fastapi import Depends
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.users.model import UserModel


UserRouter=APIRouter(prefix="/user")

@UserRouter.post("/register")
def register_user(user:RegisterSchema,db:Session=Depends(get_db)):
    return UserFunctions.Register(user,db)


@UserRouter.post("/login")
def login_user(user:LoginSchema,db:Session=Depends(get_db)):
    return UserFunctions.Login(user,db)

@UserRouter.post("/make_admin/{email}")
def make_user_admin(email:str,db:Session=Depends(get_db)):
    return AdminFunctions.make_admin(email,db)

@UserRouter.get("/")
def get_users(db:Session=Depends(get_db),user:UserModel=Depends(Dependencies.is_authorized)):
    return AdminFunctions.get_users(db)
