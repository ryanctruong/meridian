class ResearchExecutionError(Exception):
    """A safe, user-facing research failure (never a raw provider exception)."""


class ResearchLeaseLost(Exception):
    pass
