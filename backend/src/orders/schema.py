from pydantic import BaseModel

class OrderCreateSchema(BaseModel):
    product_name:str
    quantity:int



