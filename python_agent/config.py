from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass
class Config:
    github_token: str | None
    github_owner: str | None
    github_repo: str | None
    github_base_branch: str
    ollama_base_url: str
    ollama_model: str


def load_config() -> Config:
    return Config(
        github_token=os.getenv("GITHUB_TOKEN"),
        github_owner=os.getenv("GITHUB_OWNER"),
        github_repo=os.getenv("GITHUB_REPO"),
        github_base_branch=os.getenv("GITHUB_BASE_BRANCH", "main"),
        ollama_base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
        ollama_model=os.getenv("OLLAMA_MODEL", "llama3:latest"),
    )
