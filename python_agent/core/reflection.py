from __future__ import annotations

from python_agent.models import ReflectionNote


def reflect(
    confidence: float,
    strengths: list[str],
    blind_spots: list[str],
    next_checks: list[str],
) -> ReflectionNote:
    return ReflectionNote(
        confidence=confidence,
        strengths=strengths,
        blind_spots=blind_spots,
        next_checks=next_checks,
    )
