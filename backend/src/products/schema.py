from pydantic import BaseModel

class ProductSchema(BaseModel):
    product_name:str
    product_quantity:int
    product_prize:int
