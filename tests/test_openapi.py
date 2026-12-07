from scripts.export_openapi import OUTPUT, openapi_json


def test_frontend_schema_is_current() -> None:
    """web/src/api/schema.d.ts is generated from this file."""
    assert OUTPUT.read_text() == openapi_json(), (
        "API schema changed: run `PYTHONPATH=. uv run python scripts/export_openapi.py`, "
        "then `npm run gen:api` in web/"
    )
