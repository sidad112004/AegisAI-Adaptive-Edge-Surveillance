import os
import uuid
import pandas as pd
from fastapi import APIRouter
from fastapi.responses import JSONResponse

from core.state import active_streams

router = APIRouter()

@router.get("/dashboard_stats")
async def get_dashboard_stats():
    """Returns aggregated system statistics for the React Dashboard."""
    stats = {
        "totalAlerts": 0,
        "liveCameras": len(active_streams) if len(active_streams) > 0 else 0,
        "threatAccuracy": 0.0,
        "pendingReviews": 0,
        "recentThreats": []
    }
    
    # 1. Pending Reviews Count
    review_dir = "dataset/Review_Clips"
    if os.path.exists(review_dir):
        stats["pendingReviews"] = len([f for f in os.listdir(review_dir) if f.endswith(".webm")])
        
    # 2. Logs Analysis
    log_file = "suspicious_log.csv"
    if os.path.exists(log_file):
        try:
            df = pd.read_csv(log_file)
            df = df.fillna("")
            
            stats["totalAlerts"] = len(df)
            
            # Threat Accuracy (Mean of Confidence where > 0)
            if "Confidence" in df.columns and len(df) > 0:
                mean_conf = df["Confidence"].mean()
                stats["threatAccuracy"] = round(float(mean_conf), 1) if pd.notna(mean_conf) else 0.0
                
            # Recent Threats (Last 3 entries, reversed)
            recent_df = df.tail(3).iloc[::-1]
            for idx, row in recent_df.iterrows():
                stats["recentThreats"].append({
                    "id": str(uuid.uuid4())[:8],
                    "type": str(row.get("Activity", "Unknown")),
                    "time": str(row.get("Timestamp", "N/A")),
                    "conf": f"{round(row.get('Confidence', 0))}%" if pd.notna(row.get('Confidence')) else "N/A"
                })
        except Exception as e:
            print(f"Error parsing dashboard stats: {e}")

    return JSONResponse(content={"stats": stats})
