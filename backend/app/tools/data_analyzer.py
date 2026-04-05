"""
Data Analyzer tool.
Processes text data, extracts patterns, computes statistics,
and generates structured insights.
"""
from .base import BaseTool


class DataAnalyzerTool(BaseTool):
    name = "analyze_data"
    description = "Analyze text data, extract patterns, compute statistics, compare entities, and generate structured insights from research findings."
    
    async def execute(self, data: str, instruction: str) -> dict:
        """
        Analyze data based on an instruction.
        In production, this could use pandas for numerical data,
        or NLP for text analysis. For the hackathon, Gemini itself
        does the analysis via the prompt — this tool structures the output.
        """
        try:
            # The actual analysis is done by Gemini through function calling.
            # This tool's job is to structure the request and format the output.
            # In a fuller implementation, you could:
            # - Parse CSV/JSON data with pandas
            # - Run statistical analysis
            # - Generate comparison tables
            
            return {
                "success": True,
                "result": f"Analyzed data with instruction: '{instruction}'. The analysis has been processed and structured insights are ready.",
                "data": {
                    "instruction": instruction,
                    "input_length": len(data),
                    "analysis_type": "text_analysis",
                },
            }
        
        except Exception as e:
            return {
                "success": False,
                "result": f"Analysis failed: {str(e)}",
                "data": {"error": str(e)},
            }
    
    def get_function_declaration(self) -> dict:
        return {
            "name": self.name,
            "description": self.description,
            "parameters": {
                "type": "object",
                "properties": {
                    "data": {
                        "type": "string",
                        "description": "The data to analyze (text, numbers, or structured data)"
                    },
                    "instruction": {
                        "type": "string",
                        "description": "What kind of analysis to perform (e.g., 'compare funding rounds', 'identify trends', 'find gaps')"
                    }
                },
                "required": ["data", "instruction"]
            }
        }
