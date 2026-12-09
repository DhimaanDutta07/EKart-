from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.database.database import get_db
from src.orders.controllers import OrderFunctions,OrderAdminFunctions
from src.orders.model import OrdersModel
from src.users.model import UserModel
from src.users.controllers import Dependencies
from src.orders.schema import OrderCreateSchema

OrderRouter = APIRouter(prefix="/order", tags=["orders"])

@OrderRouter.post("/create_order")
def create_orders(order_details:OrderCreateSchema,db:Session=Depends(get_db),user:UserModel=Depends(Dependencies.is_authenticated)):
    return OrderFunctions.create_order(order_details,db,user)

@OrderRouter.post("/cancel_order")
def cancel(id:int,db:Session=Depends(get_db),user:UserModel=Depends(Dependencies.is_authenticated)):
    return OrderFunctions.cancel_order(id,db,user)


@OrderRouter.get("/get_orders")
def orders(db:Session=Depends(get_db),user:UserModel=Depends(Dependencies.is_authorized)):
    return OrderAdminFunctions.check_orders(db)


@OrderRouter.get("/check_revenue")
def orders(db:Session=Depends(get_db),user:UserModel=Depends(Dependencies.is_authorized)):
    return OrderAdminFunctions.check_revenue(db)




