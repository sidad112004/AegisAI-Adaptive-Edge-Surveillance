import os
import pandas as pd
from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter()

@router.get("/email_logs")
async def get_email_logs():
    """Returns the email dispatch history."""
    log_file = "email_log.csv"
    if not os.path.exists(log_file):
        return JSONResponse(content={"logs": []})
        
    try:
        df = pd.read_csv(log_file)
        # Handle nan values by filling them with empty string
        df = df.fillna("")
        # Return newest first
        logs = df.to_dict(orient="records")[::-1]
        return JSONResponse(content={"logs": logs})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

@router.get("/suspicious_logs")
async def get_suspicious_logs():
    """Returns the history of suspicious anomalies."""
    log_file = "suspicious_log.csv"
    if not os.path.exists(log_file):
        return JSONResponse(content={"logs": []})
        
    try:
        df = pd.read_csv(log_file)
        # Handle nan values
        df = df.fillna("")
        # Return newest first
        logs = df.to_dict(orient="records")[::-1]
        return JSONResponse(content={"logs": logs})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})
