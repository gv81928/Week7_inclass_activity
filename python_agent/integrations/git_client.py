from __future__ import annotations

import subprocess


class GitClient:
    def __init__(self, repo_path: str = ".") -> None:
        self.repo_path = repo_path

    def _run(self, args: list[str]) -> str:
        completed = subprocess.run(
            ["git", *args],
            cwd=self.repo_path,
            check=True,
            capture_output=True,
            text=True,
        )
        return completed.stdout.strip()

    def diff(self, from_ref: str | None = None, to_ref: str | None = None) -> str:
        if from_ref and to_ref:
            return self._run(["diff", f"{from_ref}..{to_ref}"])
        if from_ref:
            return self._run(["diff", from_ref])
        return self._run(["diff"])

    def changed_files(self, from_ref: str | None = None, to_ref: str | None = None) -> list[str]:
        if from_ref and to_ref:
            output = self._run(["diff", "--name-only", f"{from_ref}..{to_ref}"])
        elif from_ref:
            output = self._run(["diff", "--name-only", from_ref])
        else:
            output = self._run(["diff", "--name-only"])
        return [line for line in output.splitlines() if line.strip()]

    def read_file_head(self, path: str, max_lines: int = 120) -> str:
        try:
            output = self._run(["show", f"HEAD:{path}"])
            lines = output.splitlines()
            return "\n".join(lines[:max_lines])
        except subprocess.CalledProcessError:
            with open(f"{self.repo_path}/{path}", "r", encoding="utf-8") as file:
                lines = file.read().splitlines()
                return "\n".join(lines[:max_lines])

    def current_branch(self) -> str:
        return self._run(["rev-parse", "--abbrev-ref", "HEAD"]).strip()
