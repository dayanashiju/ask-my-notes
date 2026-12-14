
import asyncio
import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY missing from .env")

client = genai.Client(
    api_key=api_key,
    http_options=types.HttpOptions(
        api_version="v1alpha"
    )
)

async def main():
    config = types.LiveConnectConfig(
        response_modalities=["AUDIO"]
    )

    print("Connecting to Gemini Live...")

    async with client.aio.live.connect(
        model="gemini-3.8-live",
        config=config
    ) as session:
        print("SUCCESS! Gemini Live connected.")

asyncio.run(main())
