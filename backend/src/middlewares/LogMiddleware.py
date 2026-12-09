from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request
import uuid
import time

class LogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response= await call_next(request)
        unique_id=uuid.uuid4()
        print("request sent to:",request.url,"status code turned out to be:",response.status_code,"unique request id:",unique_id)
        return response
      