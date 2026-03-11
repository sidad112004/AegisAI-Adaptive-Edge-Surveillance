import os
import smtplib
from email.message import EmailMessage
import logging
import re
import pandas as pd
from datetime import datetime

# Configure logging for email service
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
# Avoid adding multiple handlers if already configured
if not logger.handlers:
    ch = logging.StreamHandler()
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    ch.setFormatter(formatter)
    logger.addHandler(ch)

def log_email_dispatch(activity_type, confidence, timestamp, recipient, video_name, status, error_msg=""):
    """
    Appends an email dispatch record to email_log.csv
    """
    log_file = "email_log.csv"
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    df = pd.DataFrame([{
        "DispatchTime": now_str,
        "Activity": activity_type,
        "Confidence": confidence,
        "EventTimestamp": timestamp,
        "Recipient": recipient,
        "VideoName": video_name,
        "Status": status,
        "Error": error_msg
    }])
    
    if not os.path.exists(log_file):
        df.to_csv(log_file, index=False)
    else:
        df.to_csv(log_file, mode="a", header=False, index=False)


def send_alert_email(activity_type, confidence, timestamp, clip_path, video_name):
    """
    Sends an email alert with the attached video clip.
    This function should be called non-blocking so it doesn't slow down the main video processing loop.
    """
    sender_email = os.environ.get("EMAIL_ADDRESS")
    sender_password = os.environ.get("EMAIL_PASSWORD")
    
    if not sender_email or not sender_password:
        logger.error("Email credentials not found in environment variables. Email NOT sent.")
        return False
        
    if sender_email == "your_email@gmail.com" or sender_password == "your_app_password":
         logger.warning("Placeholder email credentials detected. Please update .env with real credentials.")
         return False

    # Extract clean activity name for Subject (e.g. Robbery, Break-In)
    # The current code might just pass "SUSPICIOUS", so we handle both.
    formatted_activity = activity_type.title() if activity_type else "Suspicious Activity"

    msg = EmailMessage()
    msg['Subject'] = f"🚨 Suspicious Activity Detected – {formatted_activity}"
    msg['From'] = sender_email
    # Send to self for alerting purposes, or could be a designated receiver list
    msg['To'] = sender_email 
    
    # Format Body
    body_content = f"""Suspicious Activity Alert

Activity Type: {formatted_activity}
Timestamp: {timestamp}
Confidence: {confidence:.2f}%

This is an automated alert from the AI Surveillance System.
Source Video: {video_name}

Please review the attached 5-second video clip.
"""
    msg.set_content(body_content)

    # Attach the video clip
    if os.path.exists(clip_path):
        try:
            with open(clip_path, 'rb') as f:
                clip_data = f.read()
            
            # Simple mimetype guess
            filename = os.path.basename(clip_path)
            maintype = 'video'
            subtype = 'webm' if filename.endswith('.webm') else 'mp4'
            
            msg.add_attachment(clip_data, maintype=maintype, subtype=subtype, filename=filename)
        except Exception as e:
            logger.error(f"Failed to read clip {clip_path} for attachment: {e}")
            # We continue to send the email even if attachment fails
    else:
        logger.warning(f"Clip not found at {clip_path}. Sending email without attachment.")
        body_content += f"\n\n[WARNING: Could not attach clip. File not found at '{clip_path}']"
        msg.set_content(body_content)

    # Send the email using SMTP_SSL
    try:
        logger.info(f"Attempting to send '{formatted_activity}' alert email to {sender_email}...")
        # Use port 465 for SMTP_SSL
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(sender_email, sender_password)
            server.send_message(msg)
        logger.info("Alert email sent successfully!")
        
        # Log success
        log_email_dispatch(formatted_activity, confidence, timestamp, sender_email, video_name, "Success")
        return True
    except smtplib.SMTPAuthenticationError as auth_err:
        err_msg = "Authentication failed. Please check EMAIL_ADDRESS and EMAIL_PASSWORD (use App Passwords for Gmail)."
        logger.error(err_msg)
        log_email_dispatch(formatted_activity, confidence, timestamp, sender_email, video_name, "Failed", str(auth_err))
        return False
    except Exception as e:
        logger.error(f"Failed to send alert email: {e}")
        log_email_dispatch(formatted_activity, confidence, timestamp, sender_email, video_name, "Failed", str(e))
        return False
