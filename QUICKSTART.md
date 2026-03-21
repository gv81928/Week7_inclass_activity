# Quick Start (Python + Ollama)

## 1) Start Ollama and pull model

```bash
ollama pull llama3:latest
ollama serve
```

## 2) Setup Python environment

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

## 3) Configure GitHub (optional for create/update)

Edit `.env`:

```bash
GITHUB_TOKEN=ghp_xxx
GITHUB_OWNER=your-user
GITHUB_REPO=your-repo
```

## 4) Run commands

Review changes:

```bash
python -m python_agent review
```

Draft an issue/PR:

```bash
python -m python_agent draft "Create an issue for missing input validation"
```

Create on GitHub after approval:

```bash
python -m python_agent draft "Create a PR to refactor pricing logic" --create
```

Improve existing issue/PR:

```bash
python -m python_agent improve issue 12
python -m python_agent improve pr 34
```

Apply improvement after approval:

```bash
python -m python_agent improve issue 12 --create
```
