
# voice.py - Browser <-> FastAPI <-> Gemini Live

import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from google.genai import types

from live_config import gemini, MODEL, CONFIG, answer_tool_call

router = APIRouter()


@router.websocket("/voice")
async def voice(ws: WebSocket):

    await ws.accept()

    tasks = []

    try:
        async with gemini.aio.live.connect(
            model=MODEL,
            config=CONFIG
        ) as session:

            print("Gemini Live connected to browser")

            # Browser microphone -> Gemini
            async def browser_to_gemini():

                while True:

                    pcm = await ws.receive_bytes()

                    await session.send_realtime_input(
                        audio=types.Blob(
                            data=pcm,
                            mime_type="audio/pcm;rate=16000"
                        )
                    )

            # Gemini -> Browser speaker
            async def gemini_to_browser():

                while True:

                    async for response in session.receive():

                        # Handle AI tool calls
                        if response.tool_call:
                            await answer_tool_call(
                                session,
                                response.tool_call
                            )

                        content = response.server_content

                        if not content:
                            continue

                        # Handle interruptions
                        if content.interrupted:

                            await ws.send_text(
                                json.dumps({
                                    "type": "interrupted"
                                })
                            )

                        # Send generated audio to browser
                        if content.model_turn:

                            for part in content.model_turn.parts:

                                if part.inline_data:

                                    await ws.send_bytes(
                                        part.inline_data.data
                                    )

                        # Send live captions
                        if content.output_transcription:

                            text = content.output_transcription.text

                            if text:

                                await ws.send_text(
                                    json.dumps({
                                        "type": "caption",
                                        "text": text
                                    })
                                )

                        # Notify completed response
                        if content.turn_complete:

                            await ws.send_text(
                                json.dumps({
                                    "type": "done"
                                })
                            )

            # Run both communication directions
            tasks = [
                asyncio.create_task(browser_to_gemini()),
                asyncio.create_task(gemini_to_browser())
            ]

            done, pending = await asyncio.wait(
                tasks,
                return_when=asyncio.FIRST_COMPLETED
            )

            # Surface errors from completed tasks
            for task in done:
                task.result()

    except WebSocketDisconnect:

        print("Browser disconnected")

    except Exception as e:

        print(f"Voice connection error: {e}")

        try:
            await ws.send_text(
                json.dumps({
                    "type": "error",
                    "message": str(e)
                })
            )
        except Exception:
            pass

    finally:

        # Stop remaining background tasks
        for task in tasks:
            if not task.done():
                task.cancel()

        if tasks:
            await asyncio.gather(
                *tasks,
                return_exceptions=True
            )

        print("Voice session closed")
