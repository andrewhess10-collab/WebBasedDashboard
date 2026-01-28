# GLWebApp Agent Scaffold

This folder contains a lightweight agent you can add to your GLWebApp repo to generate 
incremental code changes with unit tests using OpenAI models.

## Quick Start

1. (Recommended) Create/activate a virtual environment:
   ```powershell
   Set-Location "C:\path\to\GLWebApp"
   python -m venv .venv
   .\.venv\Scripts\Activate
   python -m pip install --upgrade pip
   ```

2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

3. Set your API key:
   ```powershell
   $env:OPENAI_API_KEY = "sk-...your-key..."
   ```

4. Create or edit tasks in `agent/tasks.yaml`.

5. Run the agent:
   ```powershell
   python agent/dev_agent.py
   ```

6. Review outputs:
   - Files changed in-place per the model's suggested diffs
   - Pytest results in your console
   - A review bundle in `agent/review_<TASKID>.json`

### Mock Mode (no API calls)
If you want to test the plumbing without calling the API:
```powershell
$env:AGENT_MOCK = "1"
python agent/dev_agent.py
```
This will generate a trivial change and test without using the network.
