from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("GNEWS_API_KEY")

print("GNEWS_API_KEY configured:" , bool(api_key))
