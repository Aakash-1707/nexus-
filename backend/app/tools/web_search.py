"""
Web Search tool using Google Custom Search API.
This is the agent's primary way to gather information from the internet.
"""
import os
import httpx
from .base import BaseTool


class WebSearchTool(BaseTool):
    name = "web_search"
    description = "Search the web for current information on any topic. Returns top results with titles, snippets, and URLs."
    
    def __init__(self):
        self.api_key = (os.getenv("GOOGLE_SEARCH_API_KEY") or "").strip()
        self.engine_id = (os.getenv("GOOGLE_SEARCH_ENGINE_ID") or "").strip()
        self.base_url = "https://www.googleapis.com/customsearch/v1"
    
    async def execute(self, query: str, num_results: int = 5) -> dict:
        """Search the web and return results."""
        
        # If no API key, return mock data for development
        if not self.api_key or not self.engine_id:
            return self._mock_search(query)
        
        if not self.api_key.startswith("AIza"):
            return {
                "success": False,
                "result": (
                    "Invalid GOOGLE_SEARCH_API_KEY: Google API keys usually start with 'AIza'. "
                    "Check for typos (e.g. 'Alza' vs 'AIza') and copy the key again from Cloud Console."
                ),
                "data": {"error": "bad_api_key_prefix"},
            }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    self.base_url,
                    params={
                        "key": self.api_key,
                        "cx": self.engine_id,
                        "q": query,
                        "num": min(num_results, 10),
                    },
                    timeout=10.0,
                )
                if response.status_code != 200:
                    try:
                        body = response.json()
                        msg = body.get("error", {}).get("message") or response.text
                    except Exception:
                        msg = response.text or response.reason_phrase
                    hint = ""
                    if response.status_code == 403:
                        hint = (
                            " Common fixes: (1) Enable 'Custom Search API' for the same GCP project as this key. "
                            "(2) In Credentials → your API key → Application restrictions: use 'None' for a local "
                            "backend, or add your server IP — 'HTTP referrers' blocks server-side calls. "
                            "(3) Ensure GOOGLE_SEARCH_ENGINE_ID (cx) belongs to Programmable Search Engine tied to that project."
                        )
                    return {
                        "success": False,
                        "result": f"Custom Search API error {response.status_code}: {msg}.{hint}",
                        "data": {"status": response.status_code, "query": query},
                    }
                data = response.json()
            
            results = []
            for item in data.get("items", []):
                results.append({
                    "title": item.get("title", ""),
                    "snippet": item.get("snippet", ""),
                    "url": item.get("link", ""),
                })
            
            summary = f"Found {len(results)} results for '{query}'. "
            if results:
                summary += "Key findings: " + "; ".join(
                    r["snippet"][:100] for r in results[:3]
                )
            
            return {
                "success": True,
                "result": summary,
                "data": {"query": query, "results": results},
            }
        
        except Exception as e:
            return {
                "success": False,
                "result": f"Search failed: {str(e)}",
                "data": {"error": str(e)},
            }
    
    def _mock_search(self, query: str) -> dict:
        """Mock search for development without API keys."""
        return {
            "success": True,
            "result": f"[DEV MODE] Searched for '{query}'. Found 5 relevant results with key information about the topic. In production, this would return real Google Search results.",
            "data": {
                "query": query,
                "results": [
                    {"title": f"Result 1 for {query}", "snippet": "Relevant information found...", "url": "https://example.com/1"},
                    {"title": f"Result 2 for {query}", "snippet": "Additional data discovered...", "url": "https://example.com/2"},
                    {"title": f"Result 3 for {query}", "snippet": "Key statistics and analysis...", "url": "https://example.com/3"},
                ],
                "dev_mode": True,
            },
        }
    
    def get_function_declaration(self) -> dict:
        return {
            "name": self.name,
            "description": self.description,
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The search query to find information about"
                    },
                    "num_results": {
                        "type": "integer",
                        "description": "Number of results to return (1-10)",
                        "default": 5
                    }
                },
                "required": ["query"]
            }
        }
