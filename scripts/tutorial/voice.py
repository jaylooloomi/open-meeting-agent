"""Synthesize the tutorial narration with edge-tts (Microsoft online TTS; only the public script is sent).
Usage: python scripts/tutorial/voice.py <output-dir>"""
import asyncio, json, sys
from pathlib import Path
import edge_tts

script = json.loads((Path(__file__).parent / 'script.json').read_text(encoding='utf-8'))
out = Path(sys.argv[1])

async def one(gate, lang, scene, index, text):
    target = out / lang / f"{scene}-{index}.mp3"
    target.parent.mkdir(parents=True, exist_ok=True)
    async with gate:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(text, script['voices'][lang], rate='-3%').save(str(target))
                return
            except Exception:
                if attempt == 2: raise
                await asyncio.sleep(2)

async def main():
    gate = asyncio.Semaphore(4)
    await asyncio.gather(*(one(gate, lang, s['id'], i, text)
        for lang in script['voices'] for s in script['scenes'] for i, text in enumerate(s[lang]['voice'])))
asyncio.run(main())
