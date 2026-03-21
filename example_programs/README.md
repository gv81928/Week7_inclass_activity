# Example Programs for Agent Testing

This folder contains small Python scripts designed to produce realistic review findings.

## Files

- `login_api.py`: weak input validation and hardcoded secret/token
- `order_pricing.py`: duplicated business logic that should be refactored
- `file_loader.py`: broad exception handling that hides errors
- `run_examples.py`: executes all examples

## Run

```bash
cd example_programs
python run_examples.py
```

## Use with the agent

From the repository root:

```bash
python -m python_agent review
```

Then optionally draft an issue/PR from the review output:

```bash
python -m python_agent draft --from-review .repo-agent/last_review.json
```
