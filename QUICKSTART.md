# Quick Start Guide

## 5-Minute Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure GitHub (Optional)

```bash
# Copy example config
cp .env.example .env

# Edit .env with your GitHub token and repo info
# GITHUB_TOKEN=ghp_xxxx
# GITHUB_OWNER=yourname
# GITHUB_REPO=yourrepo
```

### 3. Try the Agent

**Without GitHub integration (testing):**

```bash
# Review your changes
npm run dev review

# Draft an issue
npm run dev draft "Fix missing error handling in API"
```

**With GitHub integration:**

```bash
# Set env vars first
export GITHUB_TOKEN=ghp_xxxx
export GITHUB_OWNER=yourname
export GITHUB_REPO=yourrepo

# Then run commands
npm run dev review
npm run dev draft "Add validation to user signup"
npm run dev improve issue 1
```

## What Each Command Does

### Review (Task 1)

Analyzes your git changes and decides: create issue, create PR, or no action needed.

```bash
npm run dev review [--from COMMIT] [--to COMMIT]
```

Shows:

- Change category (feature, bugfix, refactor, docs)
- Risk level (low, medium, high)
- Issues found
- Improvements suggested
- Decision with evidence

### Draft (Task 2)

Creates a structured draft issue or PR from your instructions.

```bash
npm run dev draft "Your instruction here"
```

Shows:

- Complete draft (title, body, criteria)
- Asks for approval
- Creates on GitHub if approved

### Improve (Task 3)

Analyzes an existing issue/PR and suggests improvements.

```bash
npm run dev improve issue 42
npm run dev improve pr 7
```

Shows:

- Critique (what's missing, vague, unclear)
- Improved version
- Asks for approval
- Updates on GitHub if approved

## Making It Real

### Using the Built Binary

```bash
npm run build
npm start review
npm start draft "Fix timeout issue"
npm start improve issue 1
```

### Adding to Your Path

```bash
npm install -g /path/to/Week7_inclass_activity-1
repo-agent review
repo-agent draft "Create an issue"
repo-agent improve pr 3
```

## Understanding the Output

### Review Output Example

```
🔍 Starting change review...

📋 EXECUTION PLAN:
✓ review-changes: Extract diff and changed files
✓ review-changes: Analyze change category and risk
✓ review-changes: Identify issues and improvements
✓ review-changes: Make decision (issue/PR/no-action)
✓ review-changes: Build evidence and reflection

🔧 TOOLS EXECUTED:
  • git-diff: Diff length: 2500 characters
  • git-changed-files: 3 files changed
  • extract-evidence: 5 evidence snippets extracted

💭 REFLECTION:
Confidence: 85%
Strengths: Successfully extracted and analyzed diff, Identified 3 affected files
Blind spots: LLM category classification is heuristic, Risk assessment based on simple rules
Next checks: Validate decision with user before creating GitHub artifacts, Consider code complexity

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
REVIEW RESULT
Category: feature
Risk: low
Decision: create_pr
Summary: feature change detected (low risk). 3 files affected.

Improvements:
  ✓ Add comprehensive error handling
  ✓ Include unit tests
  ✓ Document new API endpoints

Evidence:
  📄 src/api.ts
     +++ export async function createUser(data: UserInput
  📄 src/types.ts
     +++ interface UserInput {
  📄 src/handlers.ts
     +++ async handleUserCreate(req, res

Justification: Risk level low + category feature → decision: create_pr.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✓ Review complete.
```

### Draft Output Example

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ISSUE DRAFT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Title: Add input validation to login form

Problem Description:
The login form accepts empty email and password fields without validation,
leading to confusing API errors and poor user experience.

Evidence:
  • Missing client-side validation checks
  • No email format verification
  • Allows submission with whitespace-only inputs

Acceptance Criteria:
  • [ ] Email field validates format before submission
  • [ ] Password field requires minimum 8 characters
  • [ ] Show clear validation errors to user
  • [ ] All tests pass with new validation

Risk Level: low

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Do you want to create this? (yes/no)
> yes

✓ Issue created: https://github.com/yourname/yourrepo/issues/123
```

### Improve Output Example

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITIQUE & IMPROVEMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CRITIQUE FINDINGS:

Missing Information:
  ✗ Steps to reproduce the bug
  ✗ Expected vs actual behavior
  ✗ Browser and OS versions

Vague Language:
  ✗ "doesn't work" - what exactly fails?
  ✗ "sometimes" - what conditions trigger it?
  ✗ "need to fix" - too generic

Acceptance Criteria Gaps:
  ✗ No test cases defined
  ✗ No success criteria

─ IMPROVED VERSION ─

Title: Login page submit button occasionally fails to send credentials

Problem Description:
Users report that clicking the submit button on the login form sometimes
fails to send their credentials to the server. This occurs intermittently
and prevents users from logging in.

Evidence:
  • Network request is not initiated
  • Console shows no JavaScript errors
  • Issue affects Chrome 120+, Safari 17+
  • Reproducible when form is filled quickly

Acceptance Criteria:
  • [ ] Identify root cause of submit failure
  • [ ] Test with rapid form input
  • [ ] Verify fix on Chrome, Safari, Firefox latest
  • [ ] Add unit tests for form submission
  • [ ] Update error handling to provide feedback

Risk Level: high

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Apply this improvement to issue #42? (yes/no)
> yes

✓ issue updated: https://github.com/yourname/yourrepo/issues/42
```

## Common Tasks

### Review Code in a Branch

```bash
# Review all commits in feature branch vs main
npm run dev review --from main --to feature-name

# Review latest commit
npm run dev review --from HEAD~1 --to HEAD
```

### Draft from Review Results

```bash
# First, run review to analyze changes
npm run dev review

# Then draft the suggested action
npm run dev draft "Based on the review, create a PR for the refactoring"
```

### Improve Low-Quality Issue

```bash
# Find an issue on GitHub (e.g., #5)
npm run dev improve issue 5

# Review the critique and suggested improvements
# Approve to update

# Check GitHub to see the improved version
```

## Tips & Tricks

1. **Test without approval:** Use `--auto-approve` flag to skip prompts

   ```bash
   npm run dev draft "Test draft" --auto-approve
   ```

2. **Review without GitHub:** Review works fine without credentials

   ```bash
   npm run dev review  # No GITHUB_TOKEN needed
   ```

3. **Use Heuristic Mode:** Default mode requires no API keys

   ```bash
   # Just use it, no LLM_API_KEY needed
   npm run dev review
   ```

4. **Compare before/after:** The improve command shows both versions side-by-side

5. **Save drafts manually:** Copy-paste draft text before approving if you want to edit

## Troubleshooting

### "No changes detected"

- Ensure you have uncommitted changes or specify commit range
- Check git status, make some changes, then run review

### "GitHub API error"

- Verify GITHUB_TOKEN is valid and has repo access
- Check GITHUB_OWNER and GITHUB_REPO are correct
- Try running without GitHub config to test locally

### "LLM timeout"

- Heuristic mode has no timeouts (uses local logic)
- If using OpenAI, check internet connection and API limits

## Next Steps

1. ✅ Run `npm install`
2. ✅ Try `npm run dev review` (no config needed)
3. ✅ Create `.env` with GitHub info if you want create/update
4. ✅ Run `npm run dev draft "Your instruction"`
5. ✅ Try improving an issue with `npm run dev improve issue N`

See [AGENT_DOCUMENTATION.md](AGENT_DOCUMENTATION.md) for full details and architecture.
