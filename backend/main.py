
from fastapi import FastAPI
from contextlib import asynccontextmanager

from src.database.database import engine
from src.users.router import UserRouter
from src.products.router import ProductRouter
from src.orders.router import OrderRouter

from src.users.model import UserModel
from src.products.model import ProductModel
from src.orders.model import OrdersModel

from fastapi.middleware.cors import CORSMiddleware
from src.middlewares.TimeMiddleware import TimeMiddleware
from src.middlewares.LogMiddleware import LogMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("APPLICATION STARTING")

    try:
        with engine.connect() as connection:
            print("DATABASE CONNECTED")

        yield

    finally:
        print("APPLICATION STOPPING")
        engine.dispose()
        print("DATABASE DISCONNECTED")


app = FastAPI(lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://ekart-ekart-frontend.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(TimeMiddleware)
app.add_middleware(LogMiddleware)


app.include_router(UserRouter)
app.include_router(ProductRouter)
app.include_router(OrderRouter)
