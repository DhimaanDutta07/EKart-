from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request
import time

class TimeMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        start_time= time.time()
        response= await call_next(request)
        time_taken= time.time() - start_time
        print("execution time taken:",time_taken)
        return response
      