"""
Chart Generation tool — improved.
Returns structured chart data ready for frontend rendering.
Supports bar, line, pie, donut, scatter.
"""
import json
from .base import BaseTool


class ChartGenTool(BaseTool):
    name = "generate_chart"
    description = (
        "Generate a data visualization from structured data. "
        "Returns a chart config for the frontend to render. "
        "Use chart_type='bar' for comparisons, 'line' for trends over time, "
        "'pie' or 'donut' for share/distribution, 'scatter' for correlations."
    )

    async def execute(
        self,
        data: str,
        chart_type: str = "bar",
        title: str = "Chart",
        x_label: str = "",
        y_label: str = "",
        color_scheme: str = "cyan",  # cyan | purple | green | multi
    ) -> dict:
        try:
            parsed = json.loads(data) if isinstance(data, str) else data

            # Normalise to a canonical shape the frontend can consume
            canonical = self._normalise(parsed, chart_type)
            canonical["chart_type"] = chart_type
            canonical["title"] = title
            canonical["x_label"] = x_label
            canonical["y_label"] = y_label
            canonical["color_scheme"] = color_scheme

            return {
                "success": True,
                "result": f"Generated {chart_type} chart: '{title}' ({len(canonical.get('labels', []))} data points)",
                "data": canonical,
            }

        except Exception as e:
            return {
                "success": False,
                "result": f"Chart generation failed: {str(e)}",
                "data": {"error": str(e)},
            }

    # ------------------------------------------------------------------
    def _normalise(self, raw: dict, chart_type: str) -> dict:
        """
        Accept several common shapes from Gemini and normalise to:
        {
            labels: [...],
            values: [...],
            display_values: [...],   # formatted strings
            series: [...]            # for multi-series line charts
        }
        """
        out = {}

        # Already in canonical shape
        if "labels" in raw and "values" in raw:
            out["labels"] = raw["labels"]
            out["values"] = raw["values"]
            out["display_values"] = raw.get(
                "display_values",
                [self._fmt(v) for v in raw["values"]],
            )

        # {name: value} dict
        elif isinstance(raw, dict) and all(isinstance(v, (int, float)) for v in raw.values()):
            out["labels"] = list(raw.keys())
            out["values"] = list(raw.values())
            out["display_values"] = [self._fmt(v) for v in out["values"]]

        # [{label, value}, ...] list
        elif isinstance(raw, list) and raw and "value" in raw[0]:
            key = "label" if "label" in raw[0] else "name"
            out["labels"] = [r[key] for r in raw]
            out["values"] = [r["value"] for r in raw]
            out["display_values"] = [
                r.get("display_value", self._fmt(r["value"])) for r in raw
            ]

        # Percentage table (pie / donut) — [{name, percent}, ...]
        elif isinstance(raw, list) and raw and "percent" in raw[0]:
            key = "label" if "label" in raw[0] else "name"
            out["labels"] = [r[key] for r in raw]
            out["values"] = [r["percent"] for r in raw]
            out["display_values"] = [f"{r['percent']}%" for r in raw]

        # Time-series [{date, value}, ...]
        elif isinstance(raw, list) and raw and "date" in raw[0]:
            out["labels"] = [r["date"] for r in raw]
            out["values"] = [r["value"] for r in raw]
            out["display_values"] = [self._fmt(r["value"]) for r in raw]

        else:
            out["labels"] = []
            out["values"] = []
            out["display_values"] = []
            out["raw"] = raw  # pass through for debugging

        return out

    @staticmethod
    def _fmt(v) -> str:
        if isinstance(v, float):
            return f"{v:.2f}"
        if isinstance(v, int):
            if v >= 1_000_000_000:
                return f"${v / 1_000_000_000:.1f}B"
            if v >= 1_000_000:
                return f"${v / 1_000_000:.0f}M"
            if v >= 1_000:
                return f"{v / 1_000:.1f}K"
        return str(v)

    def get_function_declaration(self) -> dict:
        return {
            "name": self.name,
            "description": self.description,
            "parameters": {
                "type": "object",
                "properties": {
                    "data": {
                        "type": "string",
                        "description": (
                            "JSON string of data. Accepted shapes: "
                            "(1) '{\"labels\":[...],\"values\":[...]}', "
                            "(2) '{\"Company A\": 100, \"Company B\": 200}', "
                            "(3) '[{\"label\":\"A\",\"value\":10}, ...]', "
                            "(4) '[{\"name\":\"X\",\"percent\":60}, ...]', "
                            "(5) '[{\"date\":\"Jan\",\"value\":5}, ...]'"
                        ),
                    },
                    "chart_type": {
                        "type": "string",
                        "enum": ["bar", "line", "pie", "donut", "scatter"],
                        "description": "bar=comparisons, line=trends, pie/donut=shares, scatter=correlations",
                    },
                    "title": {"type": "string", "description": "Chart title"},
                    "x_label": {"type": "string", "description": "X-axis label (optional)"},
                    "y_label": {"type": "string", "description": "Y-axis label (optional)"},
                    "color_scheme": {
                        "type": "string",
                        "enum": ["cyan", "purple", "green", "multi"],
                        "description": "Color palette to use",
                    },
                },
                "required": ["data", "chart_type", "title"],
            },
        }
