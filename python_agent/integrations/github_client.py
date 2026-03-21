from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import requests


@dataclass
class GitHubClient:
    token: str
    owner: str
    repo: str

    @property
    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

    @property
    def _base(self) -> str:
        return f"https://api.github.com/repos/{self.owner}/{self.repo}"

    def create_issue(self, title: str, body: str) -> dict[str, Any]:
        response = requests.post(
            f"{self._base}/issues",
            headers=self._headers,
            json={"title": title, "body": body},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()

    def create_pr(self, title: str, body: str, head: str, base: str) -> dict[str, Any]:
        response = requests.post(
            f"{self._base}/pulls",
            headers=self._headers,
            json={"title": title, "body": body, "head": head, "base": base},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()

    def get_issue(self, number: int) -> dict[str, Any]:
        response = requests.get(f"{self._base}/issues/{number}", headers=self._headers, timeout=30)
        response.raise_for_status()
        return response.json()

    def get_pr(self, number: int) -> dict[str, Any]:
        response = requests.get(f"{self._base}/pulls/{number}", headers=self._headers, timeout=30)
        response.raise_for_status()
        return response.json()

    def update_issue(self, number: int, title: str, body: str) -> dict[str, Any]:
        response = requests.patch(
            f"{self._base}/issues/{number}",
            headers=self._headers,
            json={"title": title, "body": body},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()

    def update_pr(self, number: int, title: str, body: str) -> dict[str, Any]:
        response = requests.patch(
            f"{self._base}/pulls/{number}",
            headers=self._headers,
            json={"title": title, "body": body},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()
