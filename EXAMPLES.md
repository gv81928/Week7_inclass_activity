# Command Examples

## Review current branch changes

```bash
python -m python_agent review
```

## Review commit range

```bash
python -m python_agent review --from-ref HEAD~5 --to-ref HEAD
```

## Draft from explicit instruction

```bash
python -m python_agent draft "Create an issue for missing retries in webhook delivery"
```

## Draft from review output

```bash
python -m python_agent review --save .repo-agent/review1.json
python -m python_agent draft --from-review .repo-agent/review1.json
```

## Create an issue after preview and approval

```bash
python -m python_agent draft "Create an issue for missing input validation in login API" --create
```

## Create a PR after preview and approval

```bash
python -m python_agent draft "Create a PR to refactor duplicated pricing logic" --create --head feature/pricing-refactor --base main
```

## Improve issue then apply

```bash
python -m python_agent improve issue 42 --create
```

## Improve PR then apply

```bash
python -m python_agent improve pr 7 --create
```
