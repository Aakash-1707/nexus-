"""
Base tool interface for the Nexus agent.
All tools must implement the execute() method.
"""
from abc import ABC, abstractmethod
from typing import Any


class BaseTool(ABC):
    """Base class for all agent tools."""
    
    name: str = "base_tool"
    description: str = "Base tool"
    
    @abstractmethod
    async def execute(self, **kwargs) -> dict:
        """
        Execute the tool with given parameters.
        Returns a dict with at minimum:
          - success: bool
          - result: str (human-readable result)
          - data: Any (structured data for further processing)
        """
        pass
    
    def get_function_declaration(self) -> dict:
        """
        Returns the function declaration for Gemini's function calling.
        Override this in each tool to define parameters.
        """
        return {
            "name": self.name,
            "description": self.description,
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
