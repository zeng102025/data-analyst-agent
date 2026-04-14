from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

class QueryRequest(BaseModel):
    query: str
    file_path: Optional[str] = None

class QueryResponse(BaseModel):
    code: str
    code_type: str  # "sql" or "python"
    result: List[Dict[str, Any]]
    columns: List[str]
    chart_data: Optional[Dict[str, Any]] = None

class FileUploadResponse(BaseModel):
    filename: str
    file_path: str
    columns: List[str]
    row_count: int
    preview: List[Dict[str, Any]]

class UserFeedback(BaseModel):
    query: str
    result: List[Dict[str, Any]]
    feedback_type: str  # "like" or "dislike"
    response_time: float
    token_usage: Optional[int] = None
    timestamp: str
    user_agent: Optional[str] = None
    ip_address: Optional[str] = None
    session_id: Optional[str] = None

class FeedbackCheckRequest(BaseModel):
    query: str
    timestamp: str

class FeedbackCheckResponse(BaseModel):
    has_feedback: bool
    feedback_type: Optional[str] = None

class FeedbackStats(BaseModel):
    total_likes: int
    total_dislikes: int
    like_rate: float
    total_queries: int

class QueryLog(BaseModel):
    query: str
    file_path: Optional[str] = None
    response_time: float
    token_usage: Optional[int] = None
    result_count: int
    columns: List[str]
    timestamp: str
    user_agent: Optional[str] = None
    ip_address: Optional[str] = None
    session_id: Optional[str] = None
    success: bool = True
    error_message: Optional[str] = None

class LogStats(BaseModel):
    total_queries: int
    avg_response_time: float
    total_tokens: int
    success_rate: float
    daily_stats: List[Dict[str, Any]]