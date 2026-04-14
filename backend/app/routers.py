from fastapi import APIRouter, UploadFile, File, HTTPException
from app.models import (
    QueryRequest, QueryResponse, FileUploadResponse,
    UserFeedback, FeedbackCheckRequest, FeedbackCheckResponse,
    FeedbackStats, QueryLog, LogStats
)
from app.services import process_excel, generate_code, execute_code
from app.database import db_manager
from app.simple_logger import logger
import os
import time
import uuid
from datetime import datetime

# 用户反馈相关的路由
feedback_router = APIRouter()

@feedback_router.post("/feedback")
async def submit_feedback(feedback: UserFeedback):
    """提交用户反馈（点赞/点踩）"""
    try:
        # 记录到数据库（保持原有功能）
        feedback_id = db_manager.save_user_feedback(feedback)
        
        # 同时记录到本地日志文件
        logger.log_feedback(
            query=feedback.query,
            feedback_type=feedback.feedback_type,
            response_time=feedback.response_time,
            result=feedback.result,
            token_usage=feedback.token_usage
        )
        
        return {
            "success": True,
            "feedback_id": feedback_id,
            "message": "反馈提交成功"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"反馈提交失败: {str(e)}")

@feedback_router.post("/feedback/check", response_model=FeedbackCheckResponse)
async def check_feedback(request: FeedbackCheckRequest):
    """检查是否已有反馈记录"""
    try:
        result = db_manager.check_existing_feedback(request.query, request.timestamp)
        return FeedbackCheckResponse(
            has_feedback=result['has_feedback'],
            feedback_type=result.get('feedback_type')
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"检查反馈失败: {str(e)}")

@feedback_router.get("/feedback/stats", response_model=FeedbackStats)
async def get_feedback_stats():
    """获取反馈统计信息"""
    try:
        stats = db_manager.get_feedback_stats()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取反馈统计失败: {str(e)}")

@feedback_router.get("/feedback/recent")
async def get_recent_feedbacks(limit: int = 50):
    """获取最近的反馈记录"""
    try:
        feedbacks = db_manager.get_recent_feedbacks(limit)
        return {
            "success": True,
            "data": feedbacks,
            "count": len(feedbacks)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取反馈记录失败: {str(e)}")

# 日志相关的路由
logs_router = APIRouter()

@logs_router.get("/logs/stats", response_model=LogStats)
async def get_log_stats(days: int = 30):
    """获取日志统计信息"""
    try:
        stats = db_manager.get_log_stats(days)
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取日志统计失败: {str(e)}")

@logs_router.get("/logs/recent")
async def get_recent_logs(limit: int = 50):
    """获取最近的查询日志"""
    try:
        logs = db_manager.get_recent_logs(limit)
        return {
            "success": True,
            "data": logs,
            "count": len(logs)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取日志记录失败: {str(e)}")

# 文件上传相关的路由
upload_router = APIRouter()

@upload_router.post("/upload", response_model=FileUploadResponse)
async def upload_file(file: UploadFile = File(...)):
    if not file.filename.endswith(('.xlsx', '.xls', '.csv')):
        raise HTTPException(status_code=400, detail="只支持Excel或CSV文件")
    
    file_path = f"uploads/{file.filename}"
    
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
    
    try:
        columns, row_count, preview = process_excel(file_path)
        return FileUploadResponse(
            filename=file.filename,
            file_path=file_path,
            columns=columns,
            row_count=row_count,
            preview=preview
        )
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"文件处理失败: {str(e)}")

# 查询相关的路由
query_router = APIRouter()

@query_router.post("/query", response_model=QueryResponse)
async def query_data(request: QueryRequest):
    start_time = time.time()
    session_id = str(uuid.uuid4())
    print(f"开始查询: {request.query}")
    
    try:
        code, code_type = generate_code(request.query, request.file_path)
        code_gen_time = time.time() - start_time
        print(f"代码生成完成，耗时: {code_gen_time:.2f}秒")
        
        result, columns = execute_code(code, code_type, request.file_path)
        total_time = time.time() - start_time
        print(f"查询执行完成，总耗时: {total_time:.2f}秒，结果行数: {len(result)}")
        
        # 记录查询日志（简化版本）
        try:
            logger.log_query(
                query=request.query,
                response_time=total_time,
                result_count=len(result),
                success=True,
                file_path=request.file_path,
                token_usage=None  # 这里可以添加token计算
            )
        except Exception as log_error:
            print(f"保存查询日志失败: {log_error}")
        
        return QueryResponse(
            code=code,
            code_type=code_type,
            result=result,
            columns=columns,
            chart_data={"data": result, "columns": columns}
        )
    except Exception as e:
        total_time = time.time() - start_time
        print(f"查询失败: {str(e)}，耗时: {total_time:.2f}秒")
        
        # 记录错误日志（简化版本）
        try:
            logger.log_query(
                query=request.query,
                response_time=total_time,
                result_count=0,
                success=False,
                file_path=request.file_path,
                error_message=str(e)
            )
        except Exception as log_error:
            print(f"保存错误日志失败: {log_error}")
        
        raise HTTPException(status_code=500, detail=f"查询失败: {str(e)}")