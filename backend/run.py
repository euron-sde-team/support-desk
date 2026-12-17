"""Run the HelpDesk API server.

Usage: .venv/bin/python run.py
"""

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:create_app", factory=True, host="127.0.0.1", port=8002, reload=True)