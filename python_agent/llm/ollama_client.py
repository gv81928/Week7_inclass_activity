from __future__ import annotations

import json

import requests


class OllamaClient:
    def __init__(self, base_url: str, model: str = "llama3:latest") -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model

    def complete(self, prompt: str, system: str | None = None) -> str:
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "options": {"temperature": 0.2},
        }
        if system:
            payload["system"] = system

        response = requests.post(f"{self.base_url}/api/generate", json=payload, timeout=90)
        response.raise_for_status()
        data = response.json()
        return str(data.get("response", "")).strip()

    def complete_json(self, prompt: str, system: str | None = None) -> dict:
        raw = self.complete(prompt, system=system)
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            start = raw.find("{")
            end = raw.rfind("}")
            if start >= 0 and end > start:
                return json.loads(raw[start : end + 1])
            raise
