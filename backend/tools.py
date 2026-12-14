
# tools.py - Study Buddy Agent Tools

import datetime
import ast
import operator
from ingest import collection

# ----------------------------------
# SYSTEM PROMPT
# ----------------------------------

SYSTEM_PROMPT = """
You are Study Buddy, a friendly AI study assistant.

You have access to these tools:

1. search_notes:
   Search the student's uploaded PDF notes.
   Use this for questions related to study materials.

2. calculate:
   Perform mathematical calculations.

3. today:
   Get today's date and day.

4. add_task:
   Save a student's task with its due date.

Instructions:
- Answer in simple and understandable language.
- Use tools whenever necessary.
- Mention the PDF filename and page number when available.
- Never invent information from study notes.
- If information is unavailable, clearly say so.
"""

# ----------------------------------
# 1. SEARCH NOTES
# ----------------------------------

def search_notes(query: str) -> str:
    """Search PDF notes and return relevant results."""

    try:
        results = collection.query(
            query_texts=[query],
            n_results=3
        )

        documents = results.get("documents", [[]])[0] or []
        metadatas = results.get("metadatas", [[]])[0] or []

        if not documents:
            return "Nothing found in the uploaded notes."

        found = []

        for text, info in zip(documents, metadatas):

            if not text:
                continue

            # Handle missing metadata safely
            info = info or {}

            source = info.get("source", "Unknown PDF")
            page = info.get("page", "Unknown")

            found.append(
                f"[File: {source} | Page: {page}]\n{text}"
            )

        return "\n\n".join(found) if found else (
            "No relevant content found in the notes."
        )

    except Exception as e:
        return f"Error searching notes: {str(e)}"


# ----------------------------------
# 2. CALCULATOR
# ----------------------------------

def calculate(expression: str) -> str:
    """Perform safe mathematical calculations."""

    allowed_operators = {
        ast.Add: operator.add,
        ast.Sub: operator.sub,
        ast.Mult: operator.mul,
        ast.Div: operator.truediv,
        ast.Pow: operator.pow,
        ast.USub: operator.neg,
        ast.UAdd: operator.pos,
        ast.Mod: operator.mod,
    }

    def evaluate(node):

        if isinstance(node, ast.Expression):
            return evaluate(node.body)

        if isinstance(node, ast.Constant):
            if type(node.value) in (int, float):
                return node.value

        if isinstance(node, ast.BinOp):
            op = allowed_operators.get(type(node.op))

            if op is None:
                raise ValueError("Unsupported operator")

            left = evaluate(node.left)
            right = evaluate(node.right)

            if isinstance(node.op, ast.Pow) and abs(right) > 10:
                raise ValueError("Exponent too large")

            return op(left, right)

        if isinstance(node, ast.UnaryOp):
            op = allowed_operators.get(type(node.op))

            if op is None:
                raise ValueError("Unsupported operator")

            return op(evaluate(node.operand))

        raise ValueError("Invalid mathematical expression")

    try:
        tree = ast.parse(expression, mode="eval")
        result = evaluate(tree)

        if not isinstance(result, (int, float)):
            return "Invalid calculation."

        return str(round(result, 4))

    except Exception:
        return "I could not calculate that expression. Please check your maths."


# ----------------------------------
# 3. TODAY
# ----------------------------------

def today() -> str:
    """Return today's date and weekday."""

    return datetime.date.today().strftime(
        "%A, %d %B %Y"
    )


# ----------------------------------
# 4. ADD TASK
# ----------------------------------

def add_task(task: str, due: str) -> str:
    """Save a study task with its due date."""

    try:
        with open("tasks.txt", "a", encoding="utf-8") as f:
            f.write(f"- {task} (due: {due})\n")

        return f"Successfully saved: {task} (Due: {due})"

    except Exception as e:
        return f"Could not save task: {str(e)}"
