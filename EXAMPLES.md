# Examples and Real-World Scenarios

This file contains detailed examples showing how to use each task of the GitHub Repository Agent.

## Example 1: Review and Create a Feature PR

**Scenario:** You've been working on a new authentication system. Before submitting a PR, you want the agent to review your changes and help you create a well-structured PR.

### Step 1: Review Your Changes

```bash
$ npm run dev review --from main

🔍 Starting change review...

📋 EXECUTION PLAN:
✓ review-changes: Extract diff and changed files
✓ review-changes: Analyze change category and risk
✓ review-changes: Identify issues and improvements
✓ review-changes: Make decision (issue/PR/no-action)
✓ review-changes: Build evidence and reflection

🔧 TOOLS EXECUTED:
  • git-diff: Diff length: 5234 characters
  • git-changed-files: 4 files changed
  • extract-evidence: 7 evidence snippets extracted

💭 REFLECTION:
Confidence: 82%
Strengths: Successfully extracted and analyzed diff, Identified 4 affected files
Blind spots: LLM category classification is heuristic, Risk assessment based on simple rules
Next checks: Validate decision with user before creating GitHub artifacts

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
REVIEW RESULT
Category: feature
Risk: low
Decision: create_pr
Summary: feature change detected (low risk). 4 files affected.

Issues Found:
  ✗ Missing unit tests for new auth module
  ✗ No error handling for token expiration
  ✗ Database migration not documented

Suggested Improvements:
  ✓ Add comprehensive unit test coverage
  ✓ Document token refresh flow
  ✓ Include database migration guide
  ✓ Add type safety to token validation

Evidence:
  📄 src/auth/jwt.ts
     +++ export async function validateToken(token: string): Promise<boolean>
  📄 src/database/schema.ts
     +++ ALTER TABLE users ADD COLUMN refresh_token VARCHAR(255);
  📄 src/types.ts
     +++ interface AuthToken { accessToken: string; expiresAt: number; }

Justification: Risk level low + category feature → decision: create_pr.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✓ Review complete. Result sent to draft agent.
```

**What happened:**

- Agent extracted diff and identified 4 files changed
- Categorized as "feature" (new functionality)
- Risk assessed as "low" (changes are isolated)
- Decision: Create a PR (best format for feature)
- Identified 3 issues (tests, error handling, docs)
- Suggested 4 improvements

### Step 2: Draft the PR

```bash
$ npm run dev draft "Create a PR for the new JWT authentication module with token refresh support"

✍️  Starting draft creation...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PR DRAFT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Title: Add JWT authentication with token refresh support

Summary:
Implements a complete JWT-based authentication system with automatic
token refresh capabilities. Includes new auth service, database migrations,
and comprehensive error handling.

Files Affected:
  • src/auth/jwt.ts
  • src/auth/service.ts
  • src/database/schema.ts
  • src/types.ts

Behavior Change:
The application now supports JWT token-based authentication instead of
session-based. Tokens automatically refresh before expiration, maintaining
seamless user experience.

Test Plan:
  • [ ] Test valid JWT token validation
  • [ ] Test expired token refresh
  • [ ] Test invalid token rejection
  • [ ] Test concurrent token refresh requests
  • [ ] Test database migration
  • [ ] Test error handling for invalid tokens

Risk Level: low

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Do you want to create this? (yes/no)
> yes

✓ PR created: https://github.com/yourorg/yourapp/pull/156

```

**What you see:**

- Complete PR draft with all required sections
- Files that will be affected
- Detailed behavior description
- Comprehensive test plan
- Risk assessment
- Link to created PR

---

## Example 2: Identify and Fix a Bug Report

**Scenario:** A user filed a bug report, but it's vague and lacks crucial details. Use the improve task to enhance it.

### Original Issue

```
Title: "App crashes on login"
Body: "I keep getting errors when I try to log in. This is really frustrating.
       Please fix this ASAP."
```

### Step 1: Run Improve

```bash
$ npm run dev improve issue 42

🎯 Starting improvement analysis for issue #42...

🔧 TOOLS EXECUTED:
  • github-get-issue: Issue #42: App crashes on login

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITIQUE & IMPROVEMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CRITIQUE FINDINGS:

Missing Information:
  ✗ Steps to reproduce the issue
  ✗ Error message or logs
  ✗ Operating system and browser version
  ✗ Expected behavior vs actual behavior
  ✗ When the issue started occurring

Vague Language:
  ✗ "I keep getting errors" - what errors specifically?
  ✗ "App crashes" - entire app or just login page?
  ✗ "really frustrating" - emotional language, not technical
  ✗ "Please fix this ASAP" - urgency but no context

Acceptance Criteria Gaps:
  ✗ No clear success criteria
  ✗ No validation steps defined
  ✗ No test cases written

─ IMPROVED VERSION ─

Title: Login page throws UnauthorizedError after credential submission

Problem Description:
The login form displays an UnauthorizedError exception when valid
credentials are submitted. The page then becomes unresponsive. This
issue started occurring in version 2.1.0 on Windows with Chrome 120+.

Evidence:
  • Error message: "UnauthorizedError: Invalid token claims"
  • Occurs 100% of the time on login attempt
  • Reproducible on Chrome 120, Edge 120
  • Works correctly on Firefox 121
  • Database connection logs show successful query

Acceptance Criteria:
  • [ ] Identify the cause of UnauthorizedError in token validation
  • [ ] Verify fix works on Chrome 120+ and Safari 17+
  • [ ] Write unit tests for edge case in token claims validation
  • [ ] Add detailed error logging for debugging
  • [ ] Update error message to be user-friendly
  • [ ] Create regression test for this specific scenario

Risk Level: high

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Apply this improvement to issue #42? (yes/no)
> yes

✓ issue updated: https://github.com/yourorg/yourapp/issues/42

```

**What changed:**

- Clear, reproducible steps
- Specific error message: "UnauthorizedError: Invalid token claims"
- Browser/OS information: Chrome 120, Windows
- Expected vs actual behavior clarified
- Problem scoped: login form, not entire app
- Detailed acceptance criteria for developers
- Risk escalated to "high" (blocking feature)

---

## Example 3: Create Issue from Code Review Findings

**Scenario:** While reviewing code, you found a security issue. Create an issue for the team to track it.

```bash
$ npm run dev draft "Create an issue for SQL injection vulnerability in user search query"

✍️  Starting draft creation...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ISSUE DRAFT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Title: SQL injection vulnerability in user search endpoint

Problem Description:
The user search endpoint directly concatenates user input into SQL
queries without parameterization. This allows attackers to inject
arbitrary SQL code and potentially access, modify, or delete data.

Evidence:
  • Unchecked user input concatenated into SELECT query
  • No prepared statements or parameterized queries used
  • Affects: GET /api/users/search endpoint
  • CVSS Score: Critical (9.8)

Acceptance Criteria:
  • [ ] Refactor search query to use parameterized queries
  • [ ] Add input validation for search terms
  • [ ] Add rate limiting to search endpoint
  • [ ] Write security tests for SQL injection attempts
  • [ ] Update documentation with secure practices
  • [ ] Schedule security audit for other endpoints

Risk Level: high

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Do you want to create this? (yes/no)
> yes

✓ Issue created: https://github.com/yourorg/yourapp/issues/147
```

---

## Example 4: Batch Review and Triage

**Scenario:** You have multiple PRs waiting. Review and categorize them all in one go.

```bash
$ npm run dev review --from develop --to main

# Output shows all changes between develop and main
# Decision: large-scale refactor → create_issue recommending phased approach

$ npm run dev draft "Create an issue to coordinate the database refactoring across 3 PRs"

# Issue created to track coordination
```

---

## Example 5: CI/CD Integration (Auto-Approve Mode)

**Scenario:** Integrate the agent into your CI pipeline to automatically review PRs (but don't create without human review).

```bash
#!/bin/bash
# ci/review.sh

npm run dev review --from origin/main --to HEAD

# Exit with error if risk is high
# so CI fails and blocks merge until reviewed
```

Or for automated draft creation (with approval OFF):

```bash
#!/bin/bash
# ci/suggest.sh

# Create issues for all findings (skip approval for CI)
npm run dev draft "Automated findings from CI static analysis" --auto-approve
```

---

## Example 6: Interactive Improvement Session

**Scenario:** Walk through improving multiple documentation issues.

```bash
$ npm run dev improve issue 50

# Shows: Missing API documentation
# You approve improvement

# Now improve another:

$ npm run dev improve issue 51

# Shows: Vague performance requirements
# You approve improvement

# Continue down the list...
```

---

## Advanced: Tool Execution Audit

The agent logs every tool it uses. Here's what a full audit looks like:

```
🔧 TOOLS EXECUTED:
  • git-diff: Diff length: 2345 characters
  • git-changed-files: 3 files changed
  • extract-evidence: 5 evidence snippets extracted
  • llm-analyze: Category=feature, Risk=medium
  • github-get-issue: Fetched issue #42 (5 KB)
  • llm-critique: 4 issues, 2 vague sections
  • llm-improve: Generated improved structure
```

Each tool event includes:

- Tool name
- Input parameters
- Output summary (not raw output to save space)
- Timestamp

This audit trail helps you understand exactly what the agent did and can be saved for compliance/documentation.

---

## Advanced: Reflection Inspection

See what the agent is confident about:

```
💭 REFLECTION:
Confidence: 87%
Strengths:
  • Successfully extracted and analyzed diff
  • Identified 3 affected files
  • Risk assessment consistent with change scope
Blind spots:
  • LLM category classification is heuristic
  • Risk assessment based on simple rules
  • No semantic code understanding
Next checks:
  • Validate decision with user before creating GitHub artifacts
  • Consider code complexity beyond file count
  • Check test coverage of changed files
```

Use this to understand:

- When to trust the agent (high confidence)
- When to double-check (blind spots)
- What validation is needed (next checks)

---

## Tips for Best Results

1. **Review before drafting:** Run review first to get agent's analysis, then informed draft
2. **Check evidence:** Look at the diff snippets in review output
3. **Compare before/after:** The improve task makes old vs new very clear
4. **Use in batches:** Run multiple reviews/improves at once with `--auto-approve`
5. **Save outputs:** Pipe to file for later reference:
   ```bash
   npm run dev review > review_$(date +%s).txt
   ```

---

See [QUICKSTART.md](QUICKSTART.md) and [AGENT_DOCUMENTATION.md](AGENT_DOCUMENTATION.md) for more details.
