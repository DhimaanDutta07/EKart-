from sqlalchemy.orm import Session
from src.products.model import ProductModel
from fastapi import HTTPException
from src.users.model import UserModel
from src.orders.schema import OrderCreateSchema
from src.products.model import ProductModel
from src.orders.model import OrdersModel
from sqlalchemy import func


class OrderFunctions():
    def create_order(order_details:OrderCreateSchema,db:Session,user:UserModel):
        product=db.query(ProductModel).filter(ProductModel.product_name==order_details.product_name).first()
        if not product:
            raise HTTPException(404,details="product not found")
        
        if order_details.quantity > product.product_quantity:
            raise HTTPException(401,detail="out of stock")
        
        total_price= order_details.quantity * product.product_prize
        
        new_order=OrdersModel(user_id=user.id,product_id=product.id,quantity=order_details.quantity,total_price=total_price)

        product.product_quantity=product.product_quantity-order_details.quantity

        db.add(new_order)
        db.commit()
        db.refresh(new_order)

        return new_order, "order placed sucessfully"
    

    def cancel_order(id:int,db:Session,user:UserModel):
        order=db.query(OrdersModel).filter(OrdersModel.id==id).first()

        if not order.user_id==user.id:
            raise HTTPException(401,details="you are not allowed to delete this order")

        if not order:
            raise HTTPException(404,details="order not found")
        
        product=db.query(ProductModel).filter(ProductModel.id==order.product_id).first()

        product.product_quantity= product.product_quantity + order.quantity

        db.delete(order)
        db.commit()

        return order,"order cancelled sucessfully"
    


class OrderAdminFunctions():

    def check_orders(db:Session):
        orders=db.query(OrdersModel).all()
        return orders
    
    def check_revenue(db:Session):
        amount=db.query(func.sum(OrdersModel.total_price)).scalar()
        return {
        "total_revenue": amount
    }
    



        

