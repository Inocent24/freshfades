import os
from typing import Optional

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL: Optional[str] = os.getenv("DATABASE_URL")
PORT: int = int(os.getenv("PORT", "5000"))
